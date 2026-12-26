/*
 * Seiten des Bildvergleichs (#144, #349), aus dem Inhaltsverzeichnis der Testseite (site/src/registry.ts): alle Bausteine,
 * die Fachbausteine (Core, Planner, KI, Verwaltung) und die Seitenmuster. Grundlagen, Marke, Werkzeuge und Prüfseiten
 * gehören nicht dazu.
 */
export const VERGLEICH_GRUPPEN = ['Bausteine', 'Core', 'Planner', 'KI', 'Verwaltung', 'Seitenmuster'];

/** Kennungen der Seiten in der Reihenfolge des Verzeichnisses */
export function vergleichSeiten(registry) {
    return [...registry.matchAll(/\{ id: '([a-z0-9-]+)', title: '[^']*',(?: code: '[^']*',)? group: '([^']+)'/g)].filter((m) => VERGLEICH_GRUPPEN.includes(m[2])).map((m) => m[1]);
}
