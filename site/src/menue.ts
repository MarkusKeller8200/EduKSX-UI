import { ENTRIES, type Entry } from './registry';

/*
 * Menüstruktur der Testseiten-App (Entscheid Markus 08.12.2026, #179): 11 Hauptmenüs, gleichartige Seiten zusammen,
 * höchstens drei Ebenen (KONZEPT-BAUSTEINE 2.17a). Gilt für die Liste links, die Seitenleiste, die Übersicht und die
 * Suche. `group` in registry.ts bleibt die technische Art der Seite (z. B. «Bausteine» für den Bildvergleich).
 * Jede Seite steht genau einmal hier (Test in tests/testseite.test.tsx).
 */

export type MenueUntergruppe = { titel: string; seiten: string[] };
/** `kurz`: Kurzwort für die eingeklappte Seitenleiste (#362) */
export type MenueGruppe = { id: string; titel: string; kurz?: string; seiten?: string[]; unter?: MenueUntergruppe[] };

export const MENUE: MenueGruppe[] = [
    {
        id: 'grundlagen',
        titel: 'Grundlagen',
        seiten: ['guideline'],
        unter: [
            { titel: 'Farben', seiten: ['farben', 'kontrast', 'themes'] },
            { titel: 'Form', seiten: ['typografie', 'abstaende', 'animation', 'ebenen'] },
            { titel: 'Ansichten', seiten: ['ansichten', 'zustaende', 'druck'] },
        ],
    },
    { id: 'marke', titel: 'Marke', seiten: ['wortmarken', 'icons', 'brand-wordmark', 'eduksx-icon', 'designlabor'] },
    {
        id: 'app-rahmen',
        titel: 'App-Rahmen',
        kurz: 'Rahmen',
        unter: [
            { titel: 'Kopf und Fuss', seiten: ['app-header', 'app-footer', 'module-switcher', 'neue-version'] },
            { titel: 'Einstellungen', seiten: ['farbschema', 'ansicht', 'erscheinungsbild', 'stil'] },
            { titel: 'Einstieg', seiten: ['suche', 'startseite', 'arbeitsflaeche', 'anmeldung', 'rechteuebersicht', 'rollenvergabe', 'zugehoerigkeiten', 'einladungen', 'listenvergleich', 'rollenzuordnung', 'antraege', 'ueberpruefung'] },
        ],
    },
    {
        id: 'navigation',
        titel: 'Navigation & Aufbau',
        kurz: 'Navigation',
        seiten: ['menue', 'sitemap', 'seitenpanel', 'reiter', 'seitenweise', 'schrittanzeige', 'umschalter', 'kontextmenue', 'geteilte-ansicht'],
    },
    {
        id: 'eingabe',
        titel: 'Eingabe',
        unter: [
            { titel: 'Knöpfe', seiten: ['button', 'knopfgruppe', 'loeschen'] },
            { titel: 'Felder', seiten: ['formularfelder', 'eingabegruppe', 'dropdown', 'optionsfelder', 'schalter', 'schieberegler'] },
            { titel: 'Auswahl', seiten: ['auswahl-suche', 'mehrfachauswahl', 'datumsauswahl'] },
            { titel: 'Weitere', seiten: ['datei-hochladen', 'drag-drop', 'fragebogen'] },
        ],
    },
    {
        id: 'daten',
        titel: 'Daten anzeigen',
        kurz: 'Daten',
        unter: [
            { titel: 'Tabellen', seiten: ['tabelle', 'tabellen'] },
            { titel: 'Text und Einträge', seiten: ['text', 'eintrag', 'karten', 'begriff', 'codeblock', 'markdown', 'kurzbezeichnung'] },
            { titel: 'Kennzahlen', seiten: ['badges', 'kleinzahl', 'fortschritt', 'diagramme'] },
            { titel: 'Verlauf und Gliederung', seiten: ['zeitleiste', 'history-list', 'akkordeon', 'scrollbereich'] },
        ],
    },
    { id: 'rueckmeldung', titel: 'Rückmeldung', kurz: 'Meldungen', seiten: ['tooltip', 'popover', 'vorschaukarte', 'hinweisbox', 'banner', 'meldungen', 'dialog', 'ladezustaende', 'wartungsseite'] },
    {
        id: 'fach',
        titel: 'Fachbausteine',
        kurz: 'Fach',
        unter: [
            { titel: 'Planner', seiten: ['kalender', 'termine', 'zeitstrahl', 'stundenplan'] },
            { titel: 'KI', seiten: ['ki-unterhaltung', 'ki-nachvollziehbarkeit', 'ki-datenschutz'] },
            { titel: 'Verwaltung', seiten: ['recht', 'pruefergebnis', 'freigabeweg', 'aufgabeneingang', 'soll-ist', 'funktionendiagramm'] },
            { titel: 'Ablage', seiten: ['ablage', 'abgleich'] },
            { titel: 'Core', seiten: ['core-mail'] },
        ],
    },
    {
        id: 'seitenmuster',
        titel: 'Seitenmuster',
        kurz: 'Muster',
        seiten: ['muster-liste', 'muster-detail', 'muster-liste-detail', 'muster-formular', 'muster-assistent', 'muster-einstellungen', 'muster-suchtreffer', 'muster-import-export', 'muster-entwickler'],
    },
    { id: 'werkzeuge', titel: 'Werkzeuge & Prüfung', kurz: 'Werkzeuge', seiten: ['entwicklermodus', 'geraetevorschau', 'gui-tester', 'aenderungen', 'schriftgewichte'] },
];

const NACH_ID = new Map(ENTRIES.map((e) => [e.id, e]));

/** Seiten einer Liste von ids (unbekannte werden übersprungen). */
export function seitenVon(ids: string[]): Entry[] {
    return ids.map((id) => NACH_ID.get(id)).filter((e): e is Entry => Boolean(e));
}

/** Alle Seiten eines Hauptmenüs in Menü-Reihenfolge. */
export function alleSeiten(g: MenueGruppe): Entry[] {
    return seitenVon([...(g.seiten ?? []), ...(g.unter ?? []).flatMap((u) => u.seiten)]);
}

/** Hauptmenü und Untergruppe einer Seite (für Pfad und Seitenkopf). */
export function ortVon(id: string): { haupt?: string; unter?: string } {
    for (const g of MENUE) {
        if (g.seiten?.includes(id)) return { haupt: g.titel };
        const u = g.unter?.find((x) => x.seiten.includes(id));
        if (u) return { haupt: g.titel, unter: u.titel };
    }
    return {};
}
