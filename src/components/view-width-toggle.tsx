import { useCallback, useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { IconButton, TOGGLE_GROUP_CLASSES } from './button';
import { AlignCenterSymbol, AlignStartSymbol, ExpandSymbol, LaptopSymbol, SparklesSymbol, Maximize2Symbol, MoveHorizontalSymbol, ShrinkSymbol, SmartphoneSymbol } from './symbols';

/**
 * Seitenbreite der Ansicht (KONZEPT-TOKENS 4.3, #19, verbindlich für alle Module seit #70 / DS15): Mobil,
 * Darstellungsoptimiert (Vorgabe), Breit, Voll – das Konzept von EduKSX-Glossary. Glossary nennt «Darstellungsoptimiert»
 * intern `narrow`; gespeicherte Werte `narrow` werden als `optimized` gelesen.
 */
export type ViewWidth = 'mobile' | 'optimized' | 'wide' | 'full';

export const VIEW_WIDTHS: ViewWidth[] = ['mobile', 'optimized', 'wide', 'full'];

export const VIEW_WIDTH_LABELS: Record<ViewWidth, string> = {
    mobile: 'Mobil',
    optimized: 'Darstellungsoptimiert',
    wide: 'Breit',
    full: 'Voll (ganze Breite)',
};

/**
 * Tailwind-Klasse der Seitenbreite je Ansicht. Darstellungsoptimierte Seiten (Detailseite, Konto, Anmeldung,
 * Formulare) nutzen immer `optimized`, auch wenn die Person «Breit» oder «Voll» gewählt hat.
 */
export const VIEW_WIDTH_CLASSES: Record<ViewWidth, string> = {
    mobile: 'max-w-page-mobile',
    optimized: 'max-w-page-optimized',
    wide: 'max-w-page-wide',
    full: 'max-w-none',
};

/**
 * Breite des Seitenbereichs für eine Seite (#70, DS15): Darstellungsoptimierte Seiten (Detailseite, Konto, Anmeldung,
 * Formulare) bleiben bei «Breit» und «Voll» auf der optimierten Breite und zentriert; nur «Mobil» macht sie schmaler.
 * Listen und Tabellen nutzen die gewählte Breite. Entspricht `pageWidthClass` in EduKSX-Glossary.
 */
export function viewWidthClass(view: ViewWidth, optimizedPage = false): string {
    if (optimizedPage && view !== 'mobile') return VIEW_WIDTH_CLASSES.optimized;
    return VIEW_WIDTH_CLASSES[view];
}

export const VIEW_WIDTH_STORAGE_KEY = 'eduksx:ansicht';

function readStored(key: string): ViewWidth {
    try {
        const raw = window.localStorage.getItem(key);
        if (raw === 'narrow') return 'optimized';
        return raw && (VIEW_WIDTHS as string[]).includes(raw) ? (raw as ViewWidth) : 'optimized';
    } catch {
        return 'optimized';
    }
}

/** Gewählte Ansicht lesen und je Browser speichern (Vorgabe «Darstellungsoptimiert»). */
export function useViewWidth(storageKey: string = VIEW_WIDTH_STORAGE_KEY): [ViewWidth, (v: ViewWidth) => void] {
    const [view, setState] = useState<ViewWidth>(() => (typeof window === 'undefined' ? 'optimized' : readStored(storageKey)));
    const set = useCallback(
        (v: ViewWidth) => {
            try {
                window.localStorage.setItem(storageKey, v);
            } catch {
                /* privater Modus: gilt bis zum Neuladen */
            }
            setState(v);
        },
        [storageKey],
    );
    return [view, set];
}

/**
 * Ausrichtung des Seitenbereichs (#212, DS37): wo die Seite steht, wenn sie schmaler als das Fenster ist (bei «Voll»
 * ohne Wirkung). «Automatisch» (Vorgabe) = links, wenn das Modul eine Navigation links hat (Seitenleiste), sonst
 * zentriert. Gespeichert nur im Browser (`eduksx:ausrichtung`), gleicher Speicher in allen Modulen.
 */
export type ViewAlign = 'auto' | 'center' | 'start';

export const VIEW_ALIGNS: ViewAlign[] = ['auto', 'center', 'start'];

export const VIEW_ALIGN_LABELS: Record<ViewAlign, string> = {
    auto: 'Automatisch',
    center: 'Zentriert',
    start: 'Links',
};

export const VIEW_ALIGN_STORAGE_KEY = 'eduksx:ausrichtung';
/** Ereignis am `window` nach jeder Änderung, damit Erscheinungsbild und Seite gleich bleiben. */
export const VIEW_ALIGN_EVENT = 'eduksx:ausrichtung';

/** Tatsächliche Ausrichtung: «Automatisch» wird links mit Navigation links (`sideNav`), sonst zentriert. */
export function resolveViewAlign(align: ViewAlign, sideNav = false): 'center' | 'start' {
    if (align === 'auto') return sideNav ? 'start' : 'center';
    return align;
}

/**
 * Tailwind-Klassen für den Rand des Seitenbereichs, zusammen mit `viewWidthClass` zu setzen (statt `mx-auto`):
 * `cn('w-full', viewWidthClass(view), viewAlignClass(align, sideNav))`.
 */
export function viewAlignClass(align: ViewAlign, sideNav = false): string {
    return resolveViewAlign(align, sideNav) === 'start' ? 'ms-0 me-auto' : 'mx-auto';
}

function readAlign(key: string): ViewAlign {
    try {
        const raw = window.localStorage.getItem(key);
        return raw && (VIEW_ALIGNS as string[]).includes(raw) ? (raw as ViewAlign) : 'auto';
    } catch {
        return 'auto';
    }
}

/**
 * Gewählte Ausrichtung lesen und je Browser speichern (Vorgabe «Automatisch»). Folgt Änderungen an anderen Stellen
 * derselben Seite (z. B. Fenster «Erscheinungsbild») und in anderen Tabs. `null` löscht die Wahl (= Vorgabe).
 */
export function useViewAlign(storageKey: string = VIEW_ALIGN_STORAGE_KEY): [ViewAlign, (v: ViewAlign | null) => void] {
    const [align, setState] = useState<ViewAlign>(() => (typeof window === 'undefined' ? 'auto' : readAlign(storageKey)));
    useEffect(() => {
        const reread = () => setState(readAlign(storageKey));
        const onStorage = (e: StorageEvent) => (e.key === null || e.key === storageKey) && reread();
        window.addEventListener('storage', onStorage);
        window.addEventListener(VIEW_ALIGN_EVENT, reread);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(VIEW_ALIGN_EVENT, reread);
        };
    }, [storageKey]);
    const set = useCallback(
        (v: ViewAlign | null) => {
            try {
                if (v === null) window.localStorage.removeItem(storageKey);
                else window.localStorage.setItem(storageKey, v);
            } catch {
                /* privater Modus: gilt bis zum Neuladen */
            }
            setState(v ?? 'auto');
            window.dispatchEvent(new Event(VIEW_ALIGN_EVENT));
        },
        [storageKey],
    );
    return [align, set];
}

/**
 * Ausrichtung zusätzlich in der Kopfzeile zeigen (#212): Schalter der Person im Fenster «Erscheinungsbild»,
 * gespeichert als `eduksx:ausrichtung-kopfzeile` = `an`. Vorgabe aus: die Ausrichtung steht nur im Erscheinungsbild.
 */
export const VIEW_ALIGN_HEADER_STORAGE_KEY = 'eduksx:ausrichtung-kopfzeile';

function readAlignHeader(key: string): boolean {
    try {
        return window.localStorage.getItem(key) === 'an';
    } catch {
        return false;
    }
}

/** Ob die Person die Ausrichtung in der Kopfzeile sehen will; `null` löscht die Wahl (= aus). */
export function useViewAlignInHeader(storageKey: string = VIEW_ALIGN_HEADER_STORAGE_KEY): [boolean, (v: boolean | null) => void] {
    const [on, setState] = useState<boolean>(() => (typeof window === 'undefined' ? false : readAlignHeader(storageKey)));
    useEffect(() => {
        const reread = () => setState(readAlignHeader(storageKey));
        const onStorage = (e: StorageEvent) => (e.key === null || e.key === storageKey) && reread();
        window.addEventListener('storage', onStorage);
        window.addEventListener(VIEW_ALIGN_EVENT, reread);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(VIEW_ALIGN_EVENT, reread);
        };
    }, [storageKey]);
    const set = useCallback(
        (v: boolean | null) => {
            try {
                if (v) window.localStorage.setItem(storageKey, 'an');
                else window.localStorage.removeItem(storageKey);
            } catch {
                /* privater Modus */
            }
            setState(Boolean(v));
            window.dispatchEvent(new Event(VIEW_ALIGN_EVENT));
        },
        [storageKey],
    );
    return [on, set];
}

const ALIGN_ICONS: Record<ViewAlign, typeof LaptopSymbol> = {
    auto: SparklesSymbol,
    center: AlignCenterSymbol,
    start: AlignStartSymbol,
};

export type ViewAlignToggleProps = {
    /** Hat das Modul eine Navigation links? Nur für den Tooltip von «Automatisch». */
    sideNav?: boolean;
    /** Immer zeigen, auch wenn die Person die Kopfzeilen-Anzeige nicht eingeschaltet hat (z. B. Testseite) */
    always?: boolean;
    label?: string;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/**
 * Umschalter der Ausrichtung für die Kopfzeile neben `ViewWidthToggle` (#212, DS37). Erscheint nur, wenn die Person im
 * Fenster «Erscheinungsbild» «Ausrichtung in der Kopfzeile zeigen» eingeschaltet hat; liest und speichert selbst
 * (`useViewAlign`), bleibt also mit dem Erscheinungsbild gleich.
 */
export function ViewAlignToggle({ sideNav = false, always = false, label = 'Ausrichtung', tooltipSide = 'bottom', className }: ViewAlignToggleProps) {
    const [align, setAlign] = useViewAlign();
    const [inHeader] = useViewAlignInHeader();
    if (!inHeader && !always) return null;
    return (
        <div role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
            {VIEW_ALIGNS.map((a) => {
                const Icon = ALIGN_ICONS[a];
                const active = a === align;
                const text = a === 'auto' ? `${VIEW_ALIGN_LABELS.auto} (${resolveViewAlign('auto', sideNav) === 'start' ? 'links' : 'zentriert'})` : VIEW_ALIGN_LABELS[a];
                return (
                    <IconButton
                        key={a}
                        label={text}
                        icon={<Icon />}
                        pressed={active}
                        size="icon-xs"
                        variant={active ? 'default' : 'ghost'}
                        tooltipSide={tooltipSide}
                        onClick={() => setAlign(a)}
                    />
                );
            })}
        </div>
    );
}

export type ViewWidthToggleProps = {
    value: ViewWidth;
    onChange: (view: ViewWidth) => void;
    label?: string;
    /** Welche Ansichten angeboten werden; «Mobil» lässt sich weglassen, wenn das Modul keine eigene Mobilansicht hat */
    options?: ViewWidth[];
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

const ICONS: Record<ViewWidth, typeof LaptopSymbol> = {
    mobile: SmartphoneSymbol,
    optimized: LaptopSymbol,
    wide: MoveHorizontalSymbol,
    full: Maximize2Symbol,
};

/**
 * Umschalter der Ansicht (#19, Vorbild Glossary `view-width-tabs`, DEC-023): Symbol-Knöpfe mit `aria-pressed`,
 * `aria-label` und Tooltip. Eigene Symbole, nicht verwechselbar mit «Wie System» beim Farbschema.
 */
export function ViewWidthToggle({ value, onChange, label = 'Ansicht', options = VIEW_WIDTHS, tooltipSide = 'bottom', className }: ViewWidthToggleProps) {
    return (
        <div role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
            {options.map((v) => {
                const Icon = ICONS[v];
                const active = v === value;
                return (
                    <IconButton
                        key={v}
                        label={VIEW_WIDTH_LABELS[v]}
                        icon={<Icon />}
                        pressed={active}
                        size="icon-xs"
                        variant={active ? 'default' : 'ghost'}
                        tooltipSide={tooltipSide}
                        onClick={() => onChange(v)}
                    />
                );
            })}
        </div>
    );
}

export type FullscreenButtonProps = { tooltipSide?: 'top' | 'bottom'; className?: string };

/**
 * Vollbild ein und aus (#19, Pflicht auf dem Desktop). Escape beendet das Vollbild (Browser). Kann der Browser kein
 * Vollbild (z. B. iPhone), erscheint der Knopf nicht.
 */
export function FullscreenButton({ tooltipSide = 'bottom', className }: FullscreenButtonProps) {
    const [active, setActive] = useState(false);
    const [supported, setSupported] = useState(false);
    useEffect(() => {
        setSupported(typeof document !== 'undefined' && typeof document.documentElement.requestFullscreen === 'function');
        const on = () => setActive(document.fullscreenElement != null);
        document.addEventListener('fullscreenchange', on);
        return () => document.removeEventListener('fullscreenchange', on);
    }, []);
    if (!supported) return null;
    return (
        <IconButton
            label={active ? 'Vollbild beenden' : 'Vollbild'}
            icon={active ? <ShrinkSymbol /> : <ExpandSymbol />}
            size="icon"
            variant="outline"
            tooltipSide={tooltipSide}
            className={className}
            onClick={() => (active ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())}
        />
    );
}
