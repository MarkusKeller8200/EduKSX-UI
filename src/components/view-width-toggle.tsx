import { useCallback, useEffect, useState } from 'react';
import { cn } from '../lib/cn';
import { IconButton, TOGGLE_GROUP_CLASSES } from './button';
import { AlignCenterSymbol, AlignStartSymbol, ExpandSymbol, LaptopSymbol, SparklesSymbol, Maximize2Symbol, MoveHorizontalSymbol, ShrinkSymbol, SmartphoneSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/**
 * Seitenbreite der Ansicht (KONZEPT-TOKENS 4.3, #19, verbindlich für alle Module seit #70 / DS15):
 * Darstellungsoptimiert (Vorgabe), Breit, Voll – das Konzept von EduKSX-Glossary. «Mobil» ist seit #365 abgelöst: Es machte
 * die Seite nur schmal; die Handy-Fassung zeigt `DevicePreview`. Der Wert `mobile` bleibt für bestehende Aufrufe gültig. Glossary nennt «Darstellungsoptimiert»
 * intern `narrow`; gespeicherte Werte `narrow` werden als `optimized` gelesen.
 */
export type ViewWidth = 'mobile' | 'optimized' | 'wide' | 'full';

/** Angebotene Stufen, von schmal nach breit. */
export const VIEW_WIDTHS: ViewWidth[] = ['optimized', 'wide', 'full'];

export const VIEW_WIDTH_LABELS: Record<ViewWidth, string> = texts({
    mobile: 'Mobil',
    optimized: 'Darstellungsoptimiert',
    wide: 'Breit',
    full: 'Voll (ganze Breite)',
});

/**
 * Tailwind-Klasse der Seitenbreite je Ansicht. Wie breit eine Seite höchstens wird, regelt die Seitenart
 * (`viewWidthClass(view, kind)`, #215).
 */
export const VIEW_WIDTH_CLASSES: Record<ViewWidth, string> = {
    mobile: 'max-w-page-mobile',
    optimized: 'max-w-page-optimized',
    wide: 'max-w-page-wide',
    full: 'max-w-none',
};

/**
 * Seitenart (#215, DS15 ergänzt): legt die Höchststufe der Seitenbreite fest.
 * - `info`: Info- und Textseiten – Darstellungsoptimiert und Breit; bei «Voll» gilt Breit (lange Zeilen).
 * - `work`: Seiten mit Eingaben, Tabellen, Listen, auch Formulare und Detailseiten – alle Stufen inkl. Voll.
 * - `narrow`: schmale Seiten (Anmeldung, Konto) – immer Darstellungsoptimiert.
 */
export type PageKind = 'info' | 'work' | 'narrow';

export const PAGE_KINDS: PageKind[] = ['info', 'work', 'narrow'];

export const PAGE_KIND_LABELS: Record<PageKind, string> = texts({
    info: 'Info-Seite',
    work: 'Arbeitsseite',
    narrow: 'Schmale Seite',
});

/** Höchststufe der Seitenbreite je Seitenart. */
export const PAGE_KIND_MAX_WIDTH: Record<PageKind, ViewWidth> = {
    info: 'wide',
    work: 'full',
    narrow: 'optimized',
};

/** Gewählte Ansicht, begrenzt auf die Höchststufe (`min(gewählt, max)` in der Reihenfolge von `VIEW_WIDTHS`; das alte `mobile` bleibt schmal). */
export function limitViewWidth(view: ViewWidth, max: ViewWidth = 'full'): ViewWidth {
    return VIEW_WIDTHS.indexOf(view) <= VIEW_WIDTHS.indexOf(max) ? view : max;
}

function maxOf(limit: boolean | ViewWidth | PageKind | undefined): ViewWidth {
    if (limit === true) return 'optimized';
    if (!limit) return 'full';
    if (limit === 'info' || limit === 'work' || limit === 'narrow') return PAGE_KIND_MAX_WIDTH[limit];
    return limit;
}

/**
 * Breite des Seitenbereichs für eine Seite (#70, DS15; Seitenart #215). Zweites Argument:
 * - Seitenart `'info' | 'work' | 'narrow'` oder eine Höchststufe (`'optimized' | 'wide' | 'full'`);
 * - `true` = Kurzform für `'narrow'` (darstellungsoptimierte Seite, bisherige Schreibweise), `false`/leer = ohne Grenze.
 * Entspricht `pageWidthClass` in EduKSX-Glossary.
 */
export function viewWidthClass(view: ViewWidth, limit: boolean | ViewWidth | PageKind = false): string {
    return VIEW_WIDTH_CLASSES[limitViewWidth(view, maxOf(limit))];
}

export const VIEW_WIDTH_STORAGE_KEY = 'eduksx:ansicht';

function readStored(key: string): ViewWidth {
    try {
        const raw = window.localStorage.getItem(key);
        if (raw === 'narrow' || raw === 'mobile') return 'optimized';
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

export const VIEW_ALIGN_LABELS: Record<ViewAlign, string> = texts({
    auto: 'Automatisch',
    center: 'Zentriert',
    start: 'Links',
});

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

function readAlign(key: string, vorgabe: ViewAlign): ViewAlign {
    try {
        const raw = window.localStorage.getItem(key);
        return raw && (VIEW_ALIGNS as string[]).includes(raw) ? (raw as ViewAlign) : vorgabe;
    } catch {
        return vorgabe;
    }
}

/**
 * Gewählte Ausrichtung lesen und je Browser speichern (Vorgabe «Automatisch»). Folgt Änderungen an anderen Stellen
 * derselben Seite (z. B. Fenster «Erscheinungsbild») und in anderen Tabs. `null` löscht die Wahl (= Vorgabe).
 * `defaultAlign` = Vorgabe des Moduls bzw. der Schule (#466), überall gleich mitgeben (Seite, Kopfzeile, Erscheinungsbild).
 */
export function useViewAlign(storageKey: string = VIEW_ALIGN_STORAGE_KEY, defaultAlign: ViewAlign = 'auto'): [ViewAlign, (v: ViewAlign | null) => void] {
    const [align, setState] = useState<ViewAlign>(() => (typeof window === 'undefined' ? defaultAlign : readAlign(storageKey, defaultAlign)));
    useEffect(() => {
        const reread = () => setState(readAlign(storageKey, defaultAlign));
        reread();
        const onStorage = (e: StorageEvent) => (e.key === null || e.key === storageKey) && reread();
        window.addEventListener('storage', onStorage);
        window.addEventListener(VIEW_ALIGN_EVENT, reread);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(VIEW_ALIGN_EVENT, reread);
        };
    }, [storageKey, defaultAlign]);
    const set = useCallback(
        (v: ViewAlign | null) => {
            try {
                if (v === null) window.localStorage.removeItem(storageKey);
                else window.localStorage.setItem(storageKey, v);
            } catch {
                /* privater Modus: gilt bis zum Neuladen */
            }
            setState(v ?? defaultAlign);
            window.dispatchEvent(new Event(VIEW_ALIGN_EVENT));
        },
        [storageKey, defaultAlign],
    );
    return [align, set];
}

/**
 * Ausrichtung zusätzlich in der Kopfzeile zeigen (#212): Schalter der Person im Fenster «Erscheinungsbild»,
 * gespeichert als `eduksx:ausrichtung-kopfzeile` = `an` oder `aus`. Vorgabe aus: die Ausrichtung steht nur im Erscheinungsbild.
 */
export const VIEW_ALIGN_HEADER_STORAGE_KEY = 'eduksx:ausrichtung-kopfzeile';

function readAlignHeader(key: string, vorgabe: boolean): boolean {
    try {
        const raw = window.localStorage.getItem(key);
        return raw === 'an' || (raw !== 'aus' && vorgabe);
    } catch {
        return vorgabe;
    }
}

/** Ob die Person die Ausrichtung in der Kopfzeile sehen will; `null` löscht die Wahl (= Vorgabe `defaultOn`, #466). */
export function useViewAlignInHeader(storageKey: string = VIEW_ALIGN_HEADER_STORAGE_KEY, defaultOn = false): [boolean, (v: boolean | null) => void] {
    const [on, setState] = useState<boolean>(() => (typeof window === 'undefined' ? defaultOn : readAlignHeader(storageKey, defaultOn)));
    useEffect(() => {
        const reread = () => setState(readAlignHeader(storageKey, defaultOn));
        reread();
        const onStorage = (e: StorageEvent) => (e.key === null || e.key === storageKey) && reread();
        window.addEventListener('storage', onStorage);
        window.addEventListener(VIEW_ALIGN_EVENT, reread);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(VIEW_ALIGN_EVENT, reread);
        };
    }, [storageKey, defaultOn]);
    const set = useCallback(
        (v: boolean | null) => {
            try {
                if (v === null) window.localStorage.removeItem(storageKey);
                else window.localStorage.setItem(storageKey, v ? 'an' : 'aus');
            } catch {
                /* privater Modus */
            }
            setState(v ?? defaultOn);
            window.dispatchEvent(new Event(VIEW_ALIGN_EVENT));
        },
        [storageKey, defaultOn],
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
    /** Vorgabe des Moduls bzw. der Schule (#466), gleich wie `defaults` von `AppearanceButton` */
    defaultAlign?: ViewAlign;
    /** Vorgabe, ob die Knöpfe ohne eigene Wahl erscheinen (#466) */
    defaultInHeader?: boolean;
    label?: string;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/**
 * Umschalter der Ausrichtung für die Kopfzeile neben `ViewWidthToggle` (#212, DS37). Erscheint nur, wenn die Person im
 * Fenster «Erscheinungsbild» «Ausrichtung in der Kopfzeile zeigen» eingeschaltet hat; liest und speichert selbst
 * (`useViewAlign`), bleibt also mit dem Erscheinungsbild gleich.
 */
export function ViewAlignToggle({ sideNav = false, always = false, defaultAlign, defaultInHeader, label = tr('Ausrichtung'), tooltipSide = 'bottom', className }: ViewAlignToggleProps) {
    useUiLanguage();
    const [align, setAlign] = useViewAlign(undefined, defaultAlign);
    const [inHeader] = useViewAlignInHeader(undefined, defaultInHeader);
    if (!inHeader && !always) return null;
    return (
        <div data-edx="ansicht" role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
            {VIEW_ALIGNS.map((a) => {
                const Icon = ALIGN_ICONS[a];
                const active = a === align;
                const text = a === 'auto' ? `${VIEW_ALIGN_LABELS.auto} (${resolveViewAlign('auto', sideNav) === 'start' ? tr('links') : tr('zentriert')})` : VIEW_ALIGN_LABELS[a];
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
    /** Welche Ansichten angeboten werden, Vorgabe alle (`VIEW_WIDTHS`) */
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
export function ViewWidthToggle({ value, onChange, label = tr('Ansicht'), options = VIEW_WIDTHS, tooltipSide = 'bottom', className }: ViewWidthToggleProps) {
    useUiLanguage();
    return (
        <div data-edx="ansicht" role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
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
    useUiLanguage();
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
            data-edx="ansicht"
            label={active ? tr('Vollbild beenden') : tr('Vollbild')}
            icon={active ? <ShrinkSymbol /> : <ExpandSymbol />}
            size="icon"
            variant="outline"
            tooltipSide={tooltipSide}
            className={className}
            onClick={() => (active ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())}
        />
    );
}
