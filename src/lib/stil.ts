import { useSyncExternalStore } from 'react';

/**
 * Stil (DS20, #287): Formensprache neben dem Theme – Formen, Schatten, Titelschrift, Seitenfläche und Bildsprache.
 * Werte in `tokens/stile.json`, Attribut `data-stil` am Wurzelelement oder an einem Bereich.
 */
export type Stil = 'klassisch' | 'campus' | 'buehne' | 'clay' | 'glas';
export const STILE: Stil[] = ['klassisch', 'campus', 'buehne', 'clay', 'glas'];

/** Wählbare Modul-Symbole: `stil` = wie der Stil, sonst genau ein Set je Stil (Klar, Campus 2D, Bühne flach, Clay). */
export type ModuleSymbols = 'stil' | 'klar' | 'campus-2d' | 'buehne-flach' | 'clay';
export const MODULE_SYMBOLS: ModuleSymbols[] = ['stil', 'klar', 'campus-2d', 'buehne-flach', 'clay'];

/**
 * Aufgelöstes Set, ohne «wie Stil». `campus-3d` und `buehne-podest` sind nicht wählbar, sondern fest für Internet- und
 * Produktseiten (`<ModuleSymbol set="…" />`).
 */
export type ModuleSymbolSet = Exclude<ModuleSymbols, 'stil'> | 'campus-3d' | 'buehne-podest';

/** Gespeicherte Wahl lesen: das frühere «Campus 3D» wird zu Campus 2D, Unbekanntes zu `undefined`. */
export function parseModuleSymbols(wert: string | null | undefined): ModuleSymbols | undefined {
    if (wert === 'campus-3d') return 'campus-2d';
    return (MODULE_SYMBOLS as (string | null | undefined)[]).includes(wert) ? (wert as ModuleSymbols) : undefined;
}

const SET_JE_STIL: Record<Stil, ModuleSymbolSet> = { klassisch: 'klar', campus: 'campus-2d', buehne: 'buehne-flach', clay: 'clay', glas: 'campus-2d' };

/**
 * «Wie Stil» auflösen: Campus und Glas zeigen Campus 2D, Bühne die flachen Bühne-Symbole, Clay die Clay-Symbole, Klassisch Klar. Im Kontrastmodus zeigt «Wie Stil» immer Klar (Kontrast vor
 * Stil); eine ausdrückliche Wahl der Person bleibt.
 */
export function resolveModuleSymbols(symbols: ModuleSymbols, stil: Stil, contrast = false): ModuleSymbolSet {
    if (symbols !== 'stil') return symbols;
    if (contrast) return 'klar';
    return SET_JE_STIL[stil];
}

const ATTRIBUTE = ['data-stil', 'data-symbole', 'data-kontrast'];
const hoerer = new Set<() => void>();
let beobachter: MutationObserver | null = null;

function abonnieren(neu: () => void) {
    hoerer.add(neu);
    if (!beobachter && typeof MutationObserver !== 'undefined') {
        beobachter = new MutationObserver(() => hoerer.forEach((h) => h()));
        beobachter.observe(document.documentElement, { attributes: true, attributeFilter: ATTRIBUTE });
    }
    return () => {
        hoerer.delete(neu);
        if (hoerer.size === 0) {
            beobachter?.disconnect();
            beobachter = null;
        }
    };
}

function attribut<T extends string>(name: string, erlaubt: readonly T[], vorgabe: T): T {
    const wert = document.documentElement.getAttribute(name);
    return wert && (erlaubt as readonly string[]).includes(wert) ? (wert as T) : vorgabe;
}

/** Stil der Seite, wie er am Wurzelelement steht (gesetzt durch `useAppearance` bzw. `colorSchemeInitScript`). */
export function useStil(): Stil {
    return useSyncExternalStore(abonnieren, () => attribut('data-stil', STILE, 'klassisch'), () => 'klassisch');
}

/** Set der Modul-Symbole der Seite, «Wie Stil» schon aufgelöst. */
export function useModuleSymbols(): ModuleSymbolSet {
    return useSyncExternalStore(
        abonnieren,
        () =>
            resolveModuleSymbols(
                parseModuleSymbols(document.documentElement.getAttribute('data-symbole')) ?? 'stil',
                attribut('data-stil', STILE, 'klassisch'),
                document.documentElement.getAttribute('data-kontrast') === 'an',
            ),
        () => 'klar',
    );
}
