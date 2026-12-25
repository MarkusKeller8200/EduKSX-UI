import { useSyncExternalStore } from 'react';

/**
 * Stil (DS20, #287): Formensprache neben dem Theme – Formen, Schatten, Titelschrift, Seitenfläche und Bildsprache.
 * Werte in `tokens/stile.json`, Attribut `data-stil` am Wurzelelement oder an einem Bereich.
 */
export type Stil = 'klassisch' | 'campus' | 'buehne';
export const STILE: Stil[] = ['klassisch', 'campus', 'buehne'];

/** Modul-Symbole: `stil` = wie der Stil, `klar` = freigegebenes Set, dazu Campus 2D und Campus 3D. */
export type ModuleSymbols = 'stil' | 'klar' | 'campus-2d' | 'campus-3d';
export const MODULE_SYMBOLS: ModuleSymbols[] = ['stil', 'klar', 'campus-2d', 'campus-3d'];

/** Aufgelöstes Set, ohne «wie Stil». */
export type ModuleSymbolSet = Exclude<ModuleSymbols, 'stil'>;

/**
 * «Wie Stil» auflösen: Campus zeigt Campus 2D, sonst Klar. Im Kontrastmodus zeigt «Wie Stil» immer Klar (Kontrast vor
 * Stil); eine ausdrückliche Wahl der Person bleibt.
 */
export function resolveModuleSymbols(symbols: ModuleSymbols, stil: Stil, contrast = false): ModuleSymbolSet {
    if (symbols !== 'stil') return symbols;
    return stil === 'campus' && !contrast ? 'campus-2d' : 'klar';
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
                attribut('data-symbole', MODULE_SYMBOLS, 'stil'),
                attribut('data-stil', STILE, 'klassisch'),
                document.documentElement.getAttribute('data-kontrast') === 'an',
            ),
        () => 'klar',
    );
}
