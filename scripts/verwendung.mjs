#!/usr/bin/env node
/**
 * «Verwendet in» (#134, KONZEPT-BAUSTEINE §6.2): sucht in den Modul-Repos alle Dateien, die Bausteine aus
 * `@eduksx/ui` importieren, und schreibt je Baustein die Liste der Seiten nach `site/src/verwendung.json`.
 * Nach einer Freigabe wird daraus die Liste «zu überarbeiten» (gui-tester/lib/prototypen.mjs).
 *
 *   node scripts/verwendung.mjs Glossary=../EduKSX-Glossary Registry=../EduKSX-Registry
 *
 * Ohne Angaben gelten die Module aus `scripts/verwendung-module.json`, erwartet als Geschwister-Ordner des Repos.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Quelldatei in src/components → Baustein-Seite (id im Inhaltsverzeichnis der App). */
export const DATEI_ZU_BAUSTEIN = {
    'brand-wordmark': 'brand-wordmark',
    'eduksx-icon': 'eduksx-icon',
    'eduksx-icons.data': 'eduksx-icon',
    'eduksx-icon-bundles': 'eduksx-icon',
    'module-switcher': 'module-switcher',
    'app-header': 'app-header',
    'app-footer': 'app-footer',
    'history-list': 'history-list',
    button: 'button',
    tooltip: 'tooltip',
    field: 'formularfelder',
    table: 'tabelle',
    dialog: 'dialog',
    alert: 'hinweisbox',
    'stat-count': 'kleinzahl',
    'color-scheme-toggle': 'farbschema',
    'view-width-toggle': 'ansicht',
    appearance: 'erscheinungsbild',
    'command-palette': 'suche',
    tile: 'startseite',
    cockpit: 'startseite',
    workspace: 'arbeitsflaeche',
    'mail-connections': 'core-mail',
    banner: 'banner',
    loading: 'ladezustaende',
    popover: 'popover',
    'hover-card': 'vorschaukarte',
    toast: 'meldungen',
    menu: 'menue',
    sheet: 'seitenpanel',
    tabs: 'reiter',
    pagination: 'seitenweise',
    stepper: 'schrittanzeige',
    toggle: 'umschalter',
    'split-view': 'geteilte-ansicht',
    'button-group': 'knopfgruppe',
    'input-group': 'eingabegruppe',
    'radio-group': 'optionsfelder',
    switch: 'schalter',
    combobox: 'auswahl-suche',
    'date-picker': 'datumsauswahl',
    'file-upload': 'datei-hochladen',
    slider: 'schieberegler',
    sortable: 'drag-drop',
    questionnaire: 'fragebogen',
    'data-table': 'tabellen',
    typography: 'text',
    item: 'eintrag',
    card: 'karten',
    badge: 'badges',
    accordion: 'akkordeon',
    progress: 'fortschritt',
    charts: 'diagramme',
    timeline: 'zeitleiste',
    'scroll-area': 'scrollbereich',
    'code-block': 'codeblock',
    term: 'begriff',
};

/** Ausnahmen, wenn eine Datei Teile mehrerer Bausteine enthält. */
export const NAME_ZU_BAUSTEIN = {
    ContextMenu: 'kontextmenue',
    LONG_PRESS_MS: 'kontextmenue',
    MultiSelect: 'mehrfachauswahl',
};

/** Exportierte Namen aus src/index.ts → Baustein (nur Komponenten-Dateien, keine Typen). */
export function exporteLesen(indexTs) {
    const namen = {};
    for (const m of indexTs.matchAll(/export\s*\{([^}]*)\}\s*from\s*'\.\/components\/([\w.-]+)'/g)) {
        const id = DATEI_ZU_BAUSTEIN[m[2]];
        if (!id) continue;
        for (const n of m[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean)) namen[n] = NAME_ZU_BAUSTEIN[n] ?? id;
    }
    return namen;
}

/** Namen, die eine Datei aus `@eduksx/ui` importiert (ohne `import type`). */
export function importeFinden(code) {
    const namen = new Set();
    for (const m of code.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]@eduksx\/ui['"]/g)) {
        if (m[1]) continue;
        for (const teil of m[2].split(',')) {
            const t = teil.trim();
            if (!t || t.startsWith('type ')) continue;
            namen.add(t.split(/\s+as\s+/)[0].trim());
        }
    }
    return [...namen];
}

const UEBERSPRINGEN = new Set(['node_modules', 'vendor', '.git', 'dist', 'build', 'public', 'storage', 'coverage']);

function dateien(ordner) {
    const liste = [];
    for (const name of readdirSync(ordner)) {
        if (UEBERSPRINGEN.has(name) || name.startsWith('.')) continue;
        const pfad = join(ordner, name);
        const s = statSync(pfad);
        if (s.isDirectory()) liste.push(...dateien(pfad));
        else if (/\.(tsx?|jsx?|mjs)$/.test(name) && !/\.(test|spec)\./.test(name)) liste.push(pfad);
    }
    return liste;
}

/**
 * @param module  [{ modul: 'Glossary', ordner: '/pfad/zum/repo' }]
 * @returns { [baustein]: [{ modul, seite }] } – Seiten sortiert, Pfade mit «/» relativ zum Modul-Repo
 */
export function verwendungErmitteln(module, namen) {
    const ergebnis = {};
    for (const { modul, ordner } of module) {
        for (const datei of dateien(ordner)) {
            const ids = new Set(importeFinden(readFileSync(datei, 'utf8')).map((n) => namen[n]).filter(Boolean));
            const seite = relative(ordner, datei).split(sep).join('/');
            for (const id of ids) (ergebnis[id] ??= []).push({ modul, seite });
        }
    }
    for (const id of Object.keys(ergebnis)) ergebnis[id].sort((a, b) => `${a.modul}/${a.seite}`.localeCompare(`${b.modul}/${b.seite}`));
    return Object.fromEntries(Object.keys(ergebnis).sort().map((id) => [id, ergebnis[id]]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    const module = args.length
        ? args.map((a) => {
              const [modul, ordner] = a.split('=');
              return { modul, ordner: resolve(ordner) };
          })
        : JSON.parse(readFileSync(join(REPO, 'scripts', 'verwendung-module.json'), 'utf8')).map((m) => ({ modul: m.modul, ordner: resolve(REPO, '..', m.repo.split('/').pop()) }));
    const fehlt = module.filter((m) => !existsSync(m.ordner));
    if (fehlt.length) {
        console.error(`Modul-Ordner fehlen: ${fehlt.map((m) => `${m.modul} (${m.ordner})`).join(', ')}`);
        process.exit(1);
    }
    const namen = exporteLesen(readFileSync(join(REPO, 'src', 'index.ts'), 'utf8'));
    const ergebnis = verwendungErmitteln(module, namen);
    writeFileSync(join(REPO, 'site', 'src', 'verwendung.json'), `${JSON.stringify(ergebnis, null, 2)}\n`);
    const anzahl = Object.values(ergebnis).reduce((n, l) => n + l.length, 0);
    console.log(`Verwendet in: ${anzahl} Seiten in ${module.length} Modulen, ${Object.keys(ergebnis).length} Bausteine → site/src/verwendung.json`);
}
