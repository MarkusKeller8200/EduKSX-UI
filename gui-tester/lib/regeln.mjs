/**
 * Regelkatalog des GUI-Testers (#82). Jede Regel nennt ihre Quelle im Konzept. `auto`: wird in jeder Pflicht-Ansicht
 * im Browser geprüft; `hand`: wird von der prüfenden Person abgehakt. Neue Regel im Konzept → hier ergänzen
 * (Test `tests/gui-tester.test.ts` prüft Aufbau und eindeutige Kennungen).
 *
 * schwere: `fehler` (muss behoben werden) oder `warnung` (prüfen, kann begründet bleiben).
 * nur: auf welche Ansichten die Regel beschränkt ist (`desktop`, `mobil`); ohne Angabe überall.
 */

export const BEREICHE = {
    barrierefreiheit: 'Barrierefreiheit',
    schrift: 'Schrift',
    aufbau: 'Seitenaufbau und Bedienung',
    ansicht: 'Ansicht und Farbschema',
    texte: 'Texte und Schreibweisen',
    daten: 'Daten und Statistik',
    marke: 'Marke, Farben, Icons',
};

export const REGELN = [
    // Barrierefreiheit
    { id: 'axe-blockierend', bereich: 'barrierefreiheit', art: 'auto', schwere: 'fehler', titel: 'axe-core: keine Funde «serious» oder «critical»', quelle: 'KONZEPT-DESIGN DS7' },
    { id: 'axe-hinweise', bereich: 'barrierefreiheit', art: 'auto', schwere: 'warnung', titel: 'axe-core: übrige Funde («moderate», «minor») prüfen', quelle: 'KONZEPT-DESIGN DS7' },
    { id: 'sprache', bereich: 'barrierefreiheit', art: 'auto', schwere: 'fehler', titel: 'Seitensprache gesetzt: lang="de-CH"', quelle: 'GUIDELINE §6 (de-CH)' },
    { id: 'seitentitel', bereich: 'barrierefreiheit', art: 'auto', schwere: 'warnung', titel: 'Seite hat einen Titel (<title>)', quelle: 'WCAG 2.4.2' },
    { id: 'touch-ziele', bereich: 'barrierefreiheit', art: 'auto', schwere: 'fehler', titel: 'Bedienelemente mindestens 24 × 24 px', quelle: 'GUIDELINE §3, WCAG 2.5.8' },
    { id: 'reflow', bereich: 'barrierefreiheit', art: 'auto', schwere: 'fehler', titel: 'Bei 320 px Breite kein waagrechtes Scrollen der Seite', quelle: 'WCAG 1.4.10, KONZEPT-BAUSTEINE 2.4' },
    { id: 'tastatur', bereich: 'barrierefreiheit', art: 'hand', schwere: 'fehler', titel: 'Alles mit der Tastatur bedienbar, Fokus immer sichtbar, Esc schliesst Dialoge', quelle: 'GUIDELINE §1, KONZEPT-BAUSTEINE 2.5' },
    { id: 'nur-farbe', bereich: 'barrierefreiheit', art: 'hand', schwere: 'fehler', titel: 'Bedeutung nie nur über Farbe (Symbol oder Text dazu)', quelle: 'GUIDELINE §2' },

    // Schrift
    { id: 'schrift-inter', bereich: 'schrift', art: 'auto', schwere: 'fehler', titel: 'Grundschrift Inter (Code: JetBrains Mono), keine Systemschrift', quelle: 'KONZEPT-MARKE M6, KONZEPT-TOKENS §2' },
    { id: 'schrift-fremd', bereich: 'schrift', art: 'auto', schwere: 'fehler', titel: 'Schriften selbst gehostet, keine Abrufe bei fremden Servern', quelle: 'KONZEPT-MARKE M6' },
    { id: 'schrift-min', bereich: 'schrift', art: 'auto', schwere: 'fehler', titel: 'Kleinste Schrift 12 px', quelle: 'KONZEPT-TOKENS 2.1 (T1)' },

    // Seitenaufbau
    { id: 'kopfzeile', bereich: 'aufbau', art: 'auto', schwere: 'fehler', titel: 'Kopfzeile vorhanden (<header> bzw. role="banner")', quelle: 'GUIDELINE §4' },
    { id: 'hauptbereich', bereich: 'aufbau', art: 'auto', schwere: 'warnung', titel: 'Hauptinhalt in <main>', quelle: 'GUIDELINE §4, WCAG 1.3.1' },
    { id: 'knopf-reihenfolge', bereich: 'aufbau', art: 'hand', schwere: 'warnung', titel: 'Hauptaktion zuletzt (rechts), «Abbrechen» davor als outline; auf dem Handy untereinander', quelle: 'GUIDELINE §3' },
    { id: 'bausteine', bereich: 'aufbau', art: 'hand', schwere: 'fehler', titel: 'Nur Bausteine aus @eduksx/ui (Tabelle, Dialog, Rückfrage, Hinweisbox …), keine Eigenbauten', quelle: 'GUIDELINE §3, Regel 1 der Übergabe' },

    // Ansicht und Farbschema
    { id: 'farbschema-umschalter', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Umschalter Farbschema: Hell, Dunkel, Wie System', quelle: 'KONZEPT-DESIGN DS8' },
    { id: 'ansicht-umschalter', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Umschalter Ansicht mit vier Stufen (Mobil, Darstellungsoptimiert, Breit, Voll)', quelle: 'KONZEPT-TOKENS 4.3, DS9, DS15', nur: 'desktop' },
    { id: 'vollbild', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Knopf «Vollbild» auf dem Desktop', quelle: 'KONZEPT-DESIGN DS9', nur: 'desktop' },
    { id: 'seitenbreite', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Seitenbreite folgt der Ansicht (1152 / 1536 px / voll)', quelle: 'KONZEPT-TOKENS 4.3, DS15', nur: 'desktop' },
    { id: 'speicher', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Ansicht und Farbschema nur in localStorage (eduksx:ansicht, eduksx:farbschema), kein Cookie', quelle: 'KONZEPT-TOKENS 4.3/4.4, DS16, #72' },
    { id: 'dichte', bereich: 'ansicht', art: 'auto', schwere: 'warnung', titel: 'Dichte aus «Erscheinungsbild» wirkt (data-dichte am Wurzelelement)', quelle: 'KONZEPT-OBERFLAECHE §2.2, DS21' },
    { id: 'suche', bereich: 'ansicht', art: 'auto', schwere: 'warnung', titel: 'Suche und Befehle mit Ctrl/⌘ K', quelle: 'KONZEPT-OBERFLAECHE §3.1, DS23' },
    { id: 'aufblitzen', bereich: 'ansicht', art: 'auto', schwere: 'fehler', titel: 'Dunkel ohne Aufblitzen beim Laden', quelle: 'KONZEPT-TOKENS 4.4, DS16' },
    { id: 'lesebreite', bereich: 'ansicht', art: 'auto', schwere: 'warnung', titel: 'Fliesstext auf Lesebreite (höchstens etwa 75 Zeichen)', quelle: 'KONZEPT-TOKENS 4.3, GUIDELINE §4' },
    { id: 'externe', bereich: 'ansicht', art: 'hand', schwere: 'fehler', titel: 'Zugänge für Externe (Link ohne Konto) haben dieselben Umschalter', quelle: 'KONZEPT-TOKENS 4.3 Regel 6, DS16' },
    { id: 'pdf-hell', bereich: 'ansicht', art: 'hand', schwere: 'fehler', titel: 'PDFs und Ausdrucke immer hell', quelle: 'KONZEPT-TOKENS 4.4, DS16' },

    // Texte
    { id: 'kein-sz', bereich: 'texte', art: 'auto', schwere: 'fehler', titel: 'Kein «ß» (Schweizer Schreibweise «ss»)', quelle: 'GUIDELINE §6' },
    { id: 'schuljahr', bereich: 'texte', art: 'auto', schwere: 'fehler', titel: 'Schuljahr als «SJ 27/28» bzw. «Schuljahr 2027/28»', quelle: 'GUIDELINE §6.1, DS18' },
    { id: 'knopftexte', bereich: 'texte', art: 'auto', schwere: 'warnung', titel: 'Knöpfe mit Verb, nie «OK», «Ja» oder «Nein»', quelle: 'GUIDELINE §6' },
    { id: 'ton', bereich: 'texte', art: 'hand', schwere: 'warnung', titel: 'Sachlich, kurz, ohne interne Begriffe, Issue- oder Entscheidnummern', quelle: 'GUIDELINE §6' },
    { id: 'meldungen', bereich: 'texte', art: 'hand', schwere: 'warnung', titel: 'Fehlermeldung: was passiert ist und was zu tun ist, direkt beim Feld; Rückfrage mit Gegenstand und Folge', quelle: 'GUIDELINE §6' },

    // Daten
    { id: 'kleinzahl', bereich: 'daten', art: 'hand', schwere: 'fehler', titel: 'Personen-Statistiken: 1–4 als «< 5», «–» für Ausgeblendetes, Legende; keine Rohwerte im Netzwerk', quelle: 'KONZEPT-BAUSTEINE 2.8, DS17' },
    { id: 'datum-zahl', bereich: 'daten', art: 'hand', schwere: 'warnung', titel: 'Datum TT.MM.JJJJ, Zeit HH:MM:SS, Zahlen mit Apostroph (1’250)', quelle: 'GUIDELINE §6' },

    // Marke
    { id: 'tokens', bereich: 'marke', art: 'hand', schwere: 'fehler', titel: 'Farben nur über Tokens von @eduksx/ui, keine eigenen Farbwerte', quelle: 'KONZEPT-TOKENS, DS2' },
    { id: 'icons', bereich: 'marke', art: 'hand', schwere: 'fehler', titel: 'Icons nur aus EduKSX-UI (Modul-Icons) bzw. Lucide (Bedienung)', quelle: 'KONZEPT-MARKE §6, DS10, Regel 3 der Übergabe' },
    { id: 'wortmarke', bereich: 'marke', art: 'hand', schwere: 'fehler', titel: 'Wortmarke links oben, unverändert (oder Logo der Instanz)', quelle: 'KONZEPT-MARKE M3' },
];

/** Pflicht-Ansichten (DS9): Handy und Tablet hoch/quer, Desktop in den drei Desktop-Ansichten. */
export const ANSICHTEN = [
    { id: 'handy-hoch', titel: 'Handy hoch', breite: 390, hoehe: 844, mobil: true },
    { id: 'handy-quer', titel: 'Handy quer', breite: 844, hoehe: 390, mobil: true },
    { id: 'tablet-hoch', titel: 'Tablet hoch', breite: 820, hoehe: 1180, mobil: true },
    { id: 'tablet-quer', titel: 'Tablet quer', breite: 1180, hoehe: 820, mobil: true },
    { id: 'desktop-optimiert', titel: 'Desktop · Darstellungsoptimiert', breite: 1920, hoehe: 1080, ansicht: 'optimized' },
    { id: 'desktop-breit', titel: 'Desktop · Breit', breite: 1920, hoehe: 1080, ansicht: 'wide' },
    { id: 'desktop-voll', titel: 'Desktop · Voll', breite: 1920, hoehe: 1080, ansicht: 'full' },
];

/** Zusätzliche Läufe in der Dichte Kompakt und Komfortabel (DS21, #107), Desktop Darstellungsoptimiert, hell. */
export const DICHTEN = [
    { id: 'kompakt', titel: 'Dichte Kompakt' },
    { id: 'komfortabel', titel: 'Dichte Komfortabel' },
];

export const SCHEMATA = [
    { id: 'hell', titel: 'Hell', wert: 'light' },
    { id: 'dunkel', titel: 'Dunkel', wert: 'dark' },
];

/** Katalog ohne Funktionen, für die Oberfläche. */
export function katalog() {
    return { bereiche: BEREICHE, regeln: REGELN, ansichten: ANSICHTEN, schemata: SCHEMATA, dichten: DICHTEN };
}
