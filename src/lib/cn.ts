/** Klassen für `display` ohne Variante; mit Variante (`sm:flex`) gewinnen sie im CSS von selbst. */
const DISPLAY = /^(?:hidden|block|inline|inline-block|flex|inline-flex|grid|inline-grid|contents|table|flow-root)$/;
const HIDDEN = /(?:^|\s)hidden(?:\s|$)/;

/**
 * Klassen zusammenfügen; leere Werte entfallen. Steht `hidden` in einer späteren Angabe (meist `className`), entfällt die
 * Anzeigeart davor. Sonst entscheidet die Reihenfolge im CSS der Anwendung, und `inline-flex` schlägt `hidden` (#439).
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
    const teile = classes.filter(Boolean) as string[];
    let letzte = teile.length - 1;
    while (letzte > 0 && !HIDDEN.test(teile[letzte]!)) letzte -= 1;
    return teile
        .map((t, i) => (i < letzte ? t.split(/\s+/).filter((k) => !DISPLAY.test(k)).join(' ') : t))
        .filter(Boolean)
        .join(' ');
}

/**
 * Trennt Klassen, die ein- und ausblenden (`hidden`, `desk:flex`, `max-sm:hidden`), vom Rest. Für Bausteine mit einer Hülle:
 * Die Hülle muss verschwinden, sonst bleibt eine leere Lücke. Ohne `hidden` bleibt alles beim Rest.
 */
export function splitVisibility(className?: string): { visibility?: string; rest?: string } {
    const teile = className?.split(/\s+/).filter(Boolean) ?? [];
    const art = (k: string) => !k.includes('&') && DISPLAY.test(k.slice(k.lastIndexOf(':') + 1));
    if (!teile.some((k) => art(k) && k.endsWith('hidden'))) return { rest: className };
    return { visibility: teile.filter(art).join(' '), rest: teile.filter((k) => !art(k)).join(' ') || undefined };
}
