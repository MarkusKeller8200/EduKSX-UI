/**
 * Fehlermeldungen nach aussen (#89, CodeQL js/stack-trace-exposure): An die Oberfläche gehen nur eigene, feste
 * Hinweise; technische Fehler (Stack, Pfade, Meldungen von Node oder Playwright) bleiben im Fenster des Servers.
 */
export class Hinweis extends Error {}

/** Text für die Oberfläche: eigener Hinweis oder eine allgemeine Meldung; Details nur ins Protokoll. */
export function fuerOberflaeche(e, allgemein = 'Anfrage nicht möglich. Details im Fenster des GUI-Testers.') {
    if (e instanceof Hinweis) return e.message;
    console.error(e);
    return allgemein;
}

const LADEFEHLER = [
    [/ERR_CONNECTION_REFUSED/, 'Seite nicht erreichbar (Verbindung abgelehnt) – läuft der Server des Moduls?'],
    [/ERR_NAME_NOT_RESOLVED/, 'Host nicht gefunden.'],
    [/ERR_BLOCKED_BY_CLIENT/, 'Weiterleitung auf eine nicht erlaubte Adresse abgebrochen.'],
    [/ERR_CERT|SSL/, 'Zertifikat ungültig.'],
    [/Timeout|timeout/, 'Seite hat nicht rechtzeitig geladen (30 s).'],
    [/ERR_ABORTED/, 'Laden abgebrochen.'],
    [/ERR_UNSAFE_PORT/, 'Port vom Browser gesperrt (anderen Port wählen).'],
];

/** Feste Meldung für einen Ladefehler einer geprüften Seite (für Bericht und Oberfläche). */
export function ladefehler(e) {
    const text = String(e?.message ?? e);
    for (const [muster, meldung] of LADEFEHLER) if (muster.test(text)) return meldung;
    console.error(e);
    return 'Seite konnte nicht geprüft werden. Details im Fenster des GUI-Testers.';
}
