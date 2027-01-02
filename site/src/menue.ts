import { AppWindow, Blocks, Compass, Layers, LayoutTemplate, MessageSquareWarning, Palette, Table2, TextCursorInput, Wrench, type LucideIcon } from 'lucide-react';
import { ENTRIES, type Entry } from './registry';

/*
 * Menüstruktur der Testseiten-App (Entscheid Markus 08.12.2026, #179): 11 Hauptmenüs, gleichartige Seiten zusammen,
 * höchstens drei Ebenen (KONZEPT-BAUSTEINE 2.17a). Gilt für die Seitenleiste, die Übersicht (Nummern in dieser
 * Reihenfolge, #372) und die Suche. `group` in registry.ts bleibt die technische Art der Seite (z. B. «Bausteine» für den Bildvergleich).
 * Jede Seite steht genau einmal hier (Test in tests/testseite.test.tsx).
 */

export type MenueUntergruppe = { titel: string; seiten: string[] };
/** `kurz`: Kurzwort für die eingeklappte Seitenleiste (#362) */
export type MenueGruppe = { id: string; titel: string; /** Symbol in Seitenleiste und Übersicht */ symbol: LucideIcon; /** Ein Satz zum Bereich (Übersicht) */ text: string; kurz?: string; seiten?: string[]; unter?: MenueUntergruppe[] };

export const MENUE: MenueGruppe[] = [
    {
        id: 'grundlagen',
        titel: 'Grundlagen',
        symbol: Layers,
        text: 'Regeln, die für jeden Baustein gelten: Farben, Schrift, Abstände, Ansichten und Zustände.',
        seiten: ['guideline'],
        unter: [
            { titel: 'Farben', seiten: ['farben', 'kontrast', 'themes'] },
            { titel: 'Form', seiten: ['typografie', 'abstaende', 'animation', 'ebenen'] },
            { titel: 'Ansichten', seiten: ['ansichten', 'zustaende', 'druck'] },
        ],
    },
    { id: 'marke', titel: 'Marke', symbol: Palette, text: 'Wie EduKSX und die Module heissen und aussehen.', seiten: ['wortmarken', 'icons', 'brand-wordmark', 'eduksx-icon', 'designlabor'] },
    {
        id: 'app-rahmen',
        titel: 'App-Rahmen',
        symbol: AppWindow,
        text: 'Was in jedem Modul gleich ist: Kopf, Fuss, Einstellungen und Einstieg.',
        kurz: 'Rahmen',
        unter: [
            { titel: 'Kopf und Fuss', seiten: ['app-header', 'kopfzeilen-werkzeuge', 'app-footer', 'betreiberin', 'module-switcher', 'neue-version'] },
            { titel: 'Einstellungen', seiten: ['farbschema', 'ansicht', 'erscheinungsbild', 'stil', 'sprache'] },
            { titel: 'Einstieg', seiten: ['suche', 'startseite', 'arbeitsflaeche', 'anmeldung', 'zweiter-faktor', 'passkeys', 'erneute-bestaetigung'] },
        ],
    },
    {
        id: 'navigation',
        titel: 'Navigation & Aufbau',
        symbol: Compass,
        text: 'Wie man sich in einem Modul bewegt und wie eine Seite aufgebaut ist.',
        kurz: 'Navigation',
        seiten: ['menue', 'sitemap', 'seitenpanel', 'reiter', 'datensatz-reiter', 'seitenweise', 'schrittanzeige', 'umschalter', 'kontextmenue', 'geteilte-ansicht', 'abarbeiten', 'eintrag-wechseln', 'alphabet-leiste', 'links-ohne-neuladen', 'zurueck-rueckfrage'],
    },
    {
        id: 'eingabe',
        titel: 'Eingabe',
        symbol: TextCursorInput,
        text: 'Wie Angaben erfasst, gewählt und Dateien übergeben werden.',
        unter: [
            { titel: 'Knöpfe', seiten: ['button', 'knopfgruppe', 'export-menue', 'loeschen'] },
            { titel: 'Felder', seiten: ['formularfelder', 'eingabegruppe', 'einmalcode', 'dropdown', 'optionsfelder', 'schalter', 'schieberegler'] },
            { titel: 'Auswahl', seiten: ['auswahl-suche', 'mehrfachauswahl', 'datumsauswahl'] },
            { titel: 'Weitere', seiten: ['datei-hochladen', 'listenimport', 'drag-drop', 'fragebogen'] },
        ],
    },
    {
        id: 'daten',
        titel: 'Daten anzeigen',
        symbol: Table2,
        text: 'Wie Listen, Kennzahlen und Verläufe dargestellt werden.',
        kurz: 'Daten',
        unter: [
            { titel: 'Tabellen und Listen', seiten: ['tabelle', 'tabellen', 'aktive-filter', 'auswahlleiste'] },
            { titel: 'Text und Einträge', seiten: ['text', 'textvergleich', 'eintrag', 'karten', 'seitenabschnitt', 'begriff', 'codeblock', 'markdown', 'kurzbezeichnung', 'geschuetzter-wert'] },
            { titel: 'Kennzahlen', seiten: ['badges', 'kleinzahl', 'fortschritt', 'diagramme'] },
            { titel: 'Verlauf und Gliederung', seiten: ['zeitleiste', 'history-list', 'akkordeon', 'scrollbereich'] },
        ],
    },
    { id: 'rueckmeldung', titel: 'Rückmeldung', symbol: MessageSquareWarning, text: 'Wie ein Modul antwortet: Meldungen, Rückfragen, Laden und Hinweise.', kurz: 'Meldungen', seiten: ['tooltip', 'popover', 'vorschaukarte', 'hinweisbox', 'banner', 'meldungen', 'dialog', 'ladezustaende', 'wartungsseite', 'fehlerseiten'] },
    {
        id: 'fach',
        titel: 'Fachbausteine',
        symbol: Blocks,
        text: 'Fertige Bausteine für ein Fachgebiet: Personen und Rechte, Planung, KI, Verwaltung und Ablage.',
        kurz: 'Fach',
        unter: [
            { titel: 'Personen & Rechte', seiten: ['rechteuebersicht', 'rollenvergabe', 'zugehoerigkeiten', 'einladungen', 'listenvergleich', 'rollenzuordnung', 'antraege', 'ueberpruefung'] },
            { titel: 'Planner', seiten: ['kalender', 'termine', 'zeitstrahl', 'stundenplan'] },
            { titel: 'KI', seiten: ['ki-unterhaltung', 'ki-nachvollziehbarkeit', 'ki-datenschutz'] },
            { titel: 'Verwaltung', seiten: ['recht', 'pruefergebnis', 'freigabeweg', 'aufgabeneingang', 'soll-ist', 'funktionendiagramm', 'zugriff-je-seite', 'umgebungsvariablen', 'datenbankschema'] },
            { titel: 'Ablage', seiten: ['ablage', 'abgleich'] },
            { titel: 'Core: Konten & Zugang', seiten: ['core-mail', 'core-mail-protokoll', 'core-anmeldung', 'core-konten', 'core-rechte', 'core-rollenantraege', 'core-servicekonten', 'core-einstellungen'] },
            { titel: 'Core: Betrieb & Daten', seiten: ['core-system', 'core-laufzeit', 'core-auftraege', 'core-sicherungen', 'core-protokoll', 'core-sicherheitsprotokoll', 'core-auskunft', 'core-loeschvorschau', 'core-papierkorb', 'core-archiv'] },
        ],
    },
    {
        id: 'seitenmuster',
        titel: 'Seitenmuster',
        symbol: LayoutTemplate,
        text: 'Ganze Seiten als Vorlage, aus den Bausteinen zusammengesetzt.',
        kurz: 'Muster',
        seiten: ['muster-liste', 'muster-detail', 'muster-liste-detail', 'muster-formular', 'muster-assistent', 'muster-einstellungen', 'muster-suchtreffer', 'muster-import-export', 'muster-entwickler', 'muster-versionen', 'muster-cockpit', 'muster-oeffentlich'],
    },
    { id: 'werkzeuge', titel: 'Werkzeuge & Prüfung', symbol: Wrench, text: 'Hilfen zum Prüfen, Freigeben und Entwickeln, nicht Teil eines Moduls.', kurz: 'Werkzeuge', seiten: ['freigaben', 'entwicklermodus', 'geraetevorschau', 'gui-tester', 'aenderungen', 'schriftgewichte'] },
];

/* Erst beim Aufruf: registry.ts lädt über die Seite «Freigaben & Status» diese Datei. */
let nachId: Map<string, Entry> | undefined;

/** Seiten einer Liste von ids (unbekannte werden übersprungen). */
export function seitenVon(ids: string[]): Entry[] {
    const map = (nachId ??= new Map(ENTRIES.map((e) => [e.id, e])));
    return ids.map((id) => map.get(id)).filter((e): e is Entry => Boolean(e));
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

/** Alle Seiten in Menü-Reihenfolge mit Nummer («3.5») und Ort: gleiche Nummern in Inhaltsverzeichnis und «Freigaben & Status» (#375). */
export function verzeichnis(): { entry: Entry; nummer: string; bereich: string; /** mit Nummernbereich, damit die Gruppen in Menü-Reihenfolge stehen: «3.1–3.4 Kopf und Fuss» */ untergruppe: string }[] {
    return MENUE.flatMap((g, gi) => {
        const seiten = alleSeiten(g);
        const nummer = (id: string) => `${gi + 1}.${seiten.findIndex((e) => e.id === id) + 1}`;
        const gruppen = [...(g.seiten ? [{ titel: g.titel, seiten: g.seiten }] : []), ...(g.unter ?? [])];
        return gruppen.flatMap((u) => {
            const [erste, letzte] = [nummer(u.seiten[0]!), nummer(u.seiten.at(-1)!)];
            const untergruppe = `${erste === letzte ? erste : `${erste}–${letzte}`} ${u.titel}`;
            return seitenVon(u.seiten).map((entry) => ({ entry, nummer: nummer(entry.id), bereich: `${gi + 1}. ${g.titel}`, untergruppe }));
        });
    });
}
