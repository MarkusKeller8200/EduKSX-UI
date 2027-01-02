#!/usr/bin/env node
/**
 * «Verwendet in» (#134, KONZEPT-BAUSTEINE §6.2): sucht in den Modul-Repos alle Dateien, die Bausteine aus
 * `@eduksx/ui` importieren, und schreibt je Baustein die Liste der Seiten nach `site/src/verwendung.json`.
 * Daraus und aus dem CHANGELOG leitet die App ab, wo eine Übernahme nötig ist (#420, site/src/uebernahmen.ts). Dafür
 * hält `site/src/modul-stand.json` je Modul die verwendete Paketversion fest und, bei später dazugekommenen Bausteinen,
 * seit welcher Version das Modul sie verwendet: Ältere Änderungen betreffen es dort nicht.
 *
 * Lucide-Bediensymbole (#195, DS35, KONZEPT-MARKE §6.2): erfasst zusätzlich je Modul, welche Symbole aus
 * `@eduksx/ui/lucide` (Weg «ui») oder noch direkt aus `lucide-react` (Weg «direkt», umzustellen) importiert werden,
 * und schreibt sie nach `site/src/lucide-verwendung.json`. Module melden nichts von Hand.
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
    'module-symbol': 'stil',
    'public-hero': 'stil',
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
    'mail-guides': 'core-mail',
    'system-status': 'core-system',
    banner: 'banner',
    loading: 'ladezustaende',
    popover: 'popover',
    'hover-card': 'vorschaukarte',
    toast: 'meldungen',
    menu: 'menue',
    sheet: 'seitenpanel',
    tabs: 'reiter',
    pagination: 'seitenweise',
    'more-pages': 'seitenweise',
    'wide-content': 'tabelle',
    'operator-details': 'betreiberin',
    'passkey-list': 'passkeys',
    'list-import': 'listenimport',
    'page-section': 'seitenabschnitt',
    'text-comparison': 'textvergleich',
    freshness: 'erneute-bestaetigung',
    'backup-list': 'core-sicherungen',
    'mail-log': 'core-mail-protokoll',
    'runtime-info': 'core-laufzeit',
    'job-queue': 'core-auftraege',
    'retention-preview': 'core-loeschvorschau',
    'trash-list': 'core-papierkorb',
    'archive-offers': 'core-archiv',
    'role-requests': 'core-rollenantraege',
    'service-accounts': 'core-servicekonten',
    'security-log': 'core-sicherheitsprotokoll',
    'disclosure-requests': 'core-auskunft',
    'module-settings': 'core-einstellungen',
    'account-management': 'core-konten',
    stepper: 'schrittanzeige',
    toggle: 'umschalter',
    'split-view': 'geteilte-ansicht',
    'split-edit-view': 'geteilte-ansicht',
    worklist: 'abarbeiten',
    'router-links': 'links-ohne-neuladen',
    'entry-switch': 'eintrag-wechseln',
    'step-up-dialog': 'erneute-bestaetigung',
    'header-tools': 'kopfzeilen-werkzeuge',
    'environment-variables': 'umgebungsvariablen',
    'database-schema': 'datenbankschema',
    'page-access': 'zugriff-je-seite',
    'choice-buttons': 'umschalter',
    'help-sheet': 'seitenpanel',
    'status-badge': 'badges',
    'button-group': 'knopfgruppe',
    'button-row': 'button',
    'text-button': 'button',
    'edit-sheet': 'seitenpanel',
    'picture-header': 'karten',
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
    'data-table-parts': 'tabellen',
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
    'ai-chat': 'ki-unterhaltung',
    'ai-privacy': 'ki-datenschutz',
    'ai-trace': 'ki-nachvollziehbarkeit',
    'api-endpoint': 'muster-entwickler',
    'approval-flow': 'freigabeweg',
    auth: 'anmeldung',
    'one-time-code': 'einmalcode',
    'two-factor': 'zweiter-faktor',
    'filter-chips': 'aktive-filter',
    'selection-bar': 'auswahlleiste',
    'export-menu': 'export-menue',
    'record-tabs': 'datensatz-reiter',
    'protected-value': 'geschuetzter-wert',
    'alphabet-bar': 'alphabet-leiste',
    'error-page': 'fehlerseiten',
    'qr-code': 'zweiter-faktor',
    calendar: 'kalender',
    'check-results': 'pruefergebnis',
    'column-mapping': 'muster-import-export',
    'contrast-toggle': 'farbschema',
    'developer-mode': 'entwicklermodus',
    'device-preview': 'geraetevorschau',
    'delete-button': 'loeschen',
    'event-editor': 'termine',
    'file-browser': 'ablage',
    'fit-label': 'kurzbezeichnung',
    'form-page': 'muster-formular',
    legal: 'recht',
    markdown: 'markdown',
    'new-version': 'neue-version',
    'planner-timeline': 'zeitstrahl',
    print: 'druck',
    'responsibility-matrix': 'funktionendiagramm',
    'rights-overview': 'rechteuebersicht',
    'role-assignments': 'rollenvergabe',
    memberships: 'zugehoerigkeiten',
    'access-requests': 'antraege',
    'access-review': 'ueberpruefung',
    invitations: 'einladungen',
    'invitation-list': 'einladungen',
    'membership-comparison': 'listenvergleich',
    'role-mapping': 'rollenzuordnung',
    'side-nav': 'menue',
    sitemap: 'sitemap',
    'sync-status': 'abgleich',
    'target-actual': 'soll-ist',
    'task-inbox': 'aufgabeneingang',
    timetable: 'stundenplan',
    wizard: 'muster-assistent',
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

/** Namen, die Lucide neben dem Symbol selbst exportiert (Hilfsmittel, keine Symbole). */
const LUCIDE_KEIN_SYMBOL = new Set(['Icon', 'LucideIcon', 'LucideProps', 'IconNode', 'createLucideIcon', 'icons', 'LucideProvider', 'DynamicIcon']);

/** Lucide-Symbolnamen vereinheitlichen: `SunIcon` und `LucideSun` sind dasselbe Symbol wie `Sun`. */
export function lucideName(n) {
    if (LUCIDE_KEIN_SYMBOL.has(n)) return null;
    return n.replace(/^Lucide(?=[A-Z0-9])/, '').replace(/(?<=.)Icon$/, '');
}

/**
 * Lucide-Symbole, die eine Datei importiert (ohne `import type`).
 * @returns {{ ui: string[], direkt: string[] }} ui = über `@eduksx/ui/lucide`, direkt = aus `lucide-react`
 */
export function lucideFinden(code) {
    const ui = new Set();
    const direkt = new Set();
    for (const m of code.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s*from\s*['"](@eduksx\/ui\/lucide|lucide-react)['"]/g)) {
        if (m[1]) continue;
        const ziel = m[3] === 'lucide-react' ? direkt : ui;
        for (const teil of m[2].split(',')) {
            const t = teil.trim();
            if (!t || t.startsWith('type ')) continue;
            const n = lucideName(t.split(/\s+as\s+/)[0].trim());
            if (n) ziel.add(n);
        }
    }
    return { ui: [...ui].sort(), direkt: [...direkt].sort() };
}

/**
 * @param module  [{ modul: 'Glossary', ordner: '/pfad/zum/repo' }]
 * @returns { [modul]: { [symbol]: [{ seite, weg: 'ui' | 'direkt' }] } } – Module, Symbole und Seiten sortiert
 */
export function lucideErmitteln(module) {
    const ergebnis = {};
    for (const { modul, ordner } of module) {
        const symbole = {};
        for (const datei of dateien(ordner)) {
            const { ui, direkt } = lucideFinden(readFileSync(datei, 'utf8'));
            const seite = relative(ordner, datei).split(sep).join('/');
            for (const n of ui) (symbole[n] ??= []).push({ seite, weg: 'ui' });
            for (const n of direkt) (symbole[n] ??= []).push({ seite, weg: 'direkt' });
        }
        for (const n of Object.keys(symbole)) symbole[n].sort((a, b) => a.seite.localeCompare(b.seite) || a.weg.localeCompare(b.weg));
        ergebnis[modul] = Object.fromEntries(Object.keys(symbole).sort().map((n) => [n, symbole[n]]));
    }
    return Object.fromEntries(Object.keys(ergebnis).sort().map((m) => [m, ergebnis[m]]));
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

/** Paketversion von `@eduksx/ui` im Modul: aus dem Lockfile, sonst aus package.json (ohne `^`), sonst null. */
export function paketversion(ordner) {
    const lesen = (name) => {
        const pfad = join(ordner, name);
        return existsSync(pfad) ? JSON.parse(readFileSync(pfad, 'utf8')) : {};
    };
    const gesperrt = lesen('package-lock.json').packages?.['node_modules/@eduksx/ui']?.version;
    const pkg = lesen('package.json');
    const angabe = gesperrt ?? pkg.dependencies?.['@eduksx/ui'] ?? pkg.devDependencies?.['@eduksx/ui'] ?? '';
    return /\d+\.\d+\.\d+/.exec(angabe)?.[0] ?? null;
}

/**
 * Stand je Modul (#420). `seit` nennt nur Bausteine, die seit dem letzten Lauf dazugekommen sind; fehlt ein Eintrag, gilt
 * jede Änderung. Verwendet das Modul einen Baustein nicht mehr, entfällt sein Eintrag.
 * @param versionen { [modul]: string | null }
 */
export function modulStand(versionen, verwendung, vorherVerwendung = {}, vorherStand = {}) {
    const nutzt = (liste, modul) => (liste ?? []).some((v) => v.modul === modul);
    return Object.fromEntries(
        Object.keys(versionen)
            .sort()
            .map((modul) => {
                const version = versionen[modul];
                const seit = {};
                for (const id of Object.keys(verwendung).filter((k) => nutzt(verwendung[k], modul)).sort()) {
                    const wert = nutzt(vorherVerwendung[id], modul) ? vorherStand[modul]?.seit?.[id] : version;
                    if (wert) seit[id] = wert;
                }
                return [modul, { version, seit }];
            }),
    );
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
    const vorher = (name) => {
        const pfad = join(REPO, 'site', 'src', name);
        return existsSync(pfad) ? JSON.parse(readFileSync(pfad, 'utf8')) : {};
    };
    const staende = modulStand(Object.fromEntries(module.map((m) => [m.modul, paketversion(m.ordner)])), ergebnis, vorher('verwendung.json'), vorher('modul-stand.json'));
    writeFileSync(join(REPO, 'site', 'src', 'modul-stand.json'), `${JSON.stringify(staende, null, 2)}\n`);
    for (const [modul, s] of Object.entries(staende)) console.log(`${modul}: @eduksx/ui ${s.version ?? 'nicht gefunden'} → site/src/modul-stand.json`);
    writeFileSync(join(REPO, 'site', 'src', 'verwendung.json'), `${JSON.stringify(ergebnis, null, 2)}\n`);
    const anzahl = Object.values(ergebnis).reduce((n, l) => n + l.length, 0);
    console.log(`Verwendet in: ${anzahl} Seiten in ${module.length} Modulen, ${Object.keys(ergebnis).length} Bausteine → site/src/verwendung.json`);
    const lucide = lucideErmitteln(module);
    writeFileSync(join(REPO, 'site', 'src', 'lucide-verwendung.json'), `${JSON.stringify(lucide, null, 2)}\n`);
    for (const [modul, symbole] of Object.entries(lucide)) {
        const direkt = Object.values(symbole).flat().filter((f) => f.weg === 'direkt').length;
        console.log(`Lucide ${modul}: ${Object.keys(symbole).length} Symbole${direkt ? `, ${direkt} Importe noch direkt aus lucide-react` : ''} → site/src/lucide-verwendung.json`);
    }
}
