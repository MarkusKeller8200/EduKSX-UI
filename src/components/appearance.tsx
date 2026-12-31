import { useCallback, useEffect, useId, useState } from 'react';
import { BUILTIN_THEMES, STYLES, TOKENS } from '../generated/tokens';
import { cn } from '../lib/cn';
import { MODULE_SYMBOLS, STILE, parseModuleSymbols, resolveModuleSymbols, type ModuleSymbols, type ModuleSymbolSet, type Stil } from '../lib/stil';
import { Button, IconButton } from './button';
import { Dialog } from './dialog';
import { Checkbox } from './field';
import { ModuleSymbol } from './module-symbol';
import { PaletteSymbol } from './symbols';
import { VIEW_ALIGNS, VIEW_ALIGN_LABELS, useViewAlign, useViewAlignInHeader, type ViewAlign } from './view-width-toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/**
 * Erscheinungsbild (DS20–DS22, KONZEPT-OBERFLAECHE §2): Stil, Modul-Symbole, Theme, Dichte, Animationen und Transparenz. Seltene
 * Einstellungen im Fenster «Erscheinungsbild»; Farbschema, Ansicht und Kontrast bleiben in der Kopfzeile. Alles nur im
 * Browser (`localStorage`, feste Werte, kein Cookie, ohne Personenbezug), gleicher Speicher in allen Modulen. Fehlt ein
 * Schlüssel, gilt die Vorgabe der Organisation bzw. des Moduls.
 */
export type Density = 'kompakt' | 'normal' | 'komfortabel';
export const DENSITIES: Density[] = ['kompakt', 'normal', 'komfortabel'];
export const DENSITY_LABELS: Record<Density, string> = texts({ kompakt: 'Kompakt', normal: 'Normal', komfortabel: 'Komfortabel' });

export const THEME_STORAGE_KEY = 'eduksx:theme';
export const STYLE_STORAGE_KEY = 'eduksx:stil';
export const MODULE_SYMBOLS_STORAGE_KEY = 'eduksx:modul-symbole';
export const DENSITY_STORAGE_KEY = 'eduksx:dichte';
export const MOTION_STORAGE_KEY = 'eduksx:bewegung';
export const TRANSPARENCY_STORAGE_KEY = 'eduksx:transparenz';
/** Ereignis am `window` nach jeder Änderung, damit mehrere Stellen derselben Seite gleich bleiben. */
export const APPEARANCE_EVENT = 'eduksx:erscheinungsbild';

export type Appearance = {
    /** Schlüssel des Themes; `eduksx` = Standard «EduKSX - Orange» */
    theme: string;
    density: Density;
    reduceMotion: boolean;
    reduceTransparency: boolean;
    /** Formensprache (#287); ohne Angabe Klassisch */
    stil?: Stil;
    /** Set der Modul-Symbole (#287); ohne Angabe wie der Stil */
    moduleSymbols?: ModuleSymbols;
};

export const APPEARANCE_DEFAULTS: Appearance = { theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false, stil: 'klassisch', moduleSymbols: 'stil' };

export type ThemeOption = { key: string; name: string; /** Hauptfarbe hell für das Farbmuster */ swatch?: string };

const PRIMARY = TOKENS.find((t) => t.name === 'primary')?.light ?? 'var(--primary)';
/** Mitgelieferte Themes (DS11): Standard plus je Wortmarkenfarbe. */
export const APPEARANCE_THEMES: ThemeOption[] = [
    { key: 'eduksx', name: 'EduKSX - Orange', swatch: PRIMARY },
    ...BUILTIN_THEMES.map((t) => ({ key: t.key, name: t.name, swatch: (t.light as Record<string, string>).primary ?? PRIMARY })),
];

export type StilOption = { key: Stil; name: string; description: string };
/** Mitgelieferte Stile (DS20): Klassisch, Campus, Bühne, Clay, Glas. */
export const APPEARANCE_STYLES: StilOption[] = STYLES.map((s) => ({ key: s.key, name: s.name, description: s.description }));

export const MODULE_SYMBOLS_LABELS: Record<ModuleSymbols | ModuleSymbolSet, { name: string; description: string }> = texts({
    stil: { name: 'Wie Stil', description: 'Vorgabe des Stils' },
    klar: { name: 'Klar', description: 'heutige Symbole' },
    'campus-2d': { name: 'Campus 2D', description: 'flach mit Verlauf' },
    'buehne-flach': { name: 'Bühne', description: 'kräftige Flächen' },
    clay: { name: 'Clay', description: 'wie aus Knete' },
    // nicht wählbar, nur für Internet- und Produktseiten
    'campus-3d': { name: 'Campus 3D', description: 'plastisch' },
    'buehne-podest': { name: 'Bühne Podest', description: 'plastisch' },
});

const THEME_KEY = /^[a-z0-9-]{1,40}$/;

function get(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Liest die gespeicherte Wahl; ungültige Werte und nicht freigegebene Themes fallen auf die Vorgabe zurück. */
export function readAppearance(defaults: Appearance = APPEARANCE_DEFAULTS, themes: ThemeOption[] = APPEARANCE_THEMES, styles: StilOption[] = APPEARANCE_STYLES): Appearance {
    if (typeof window === 'undefined') return { ...APPEARANCE_DEFAULTS, ...defaults };
    const t = get(THEME_STORAGE_KEY);
    const d = get(DENSITY_STORAGE_KEY);
    const m = get(MOTION_STORAGE_KEY);
    const tr = get(TRANSPARENCY_STORAGE_KEY);
    const st = get(STYLE_STORAGE_KEY);
    const sy = get(MODULE_SYMBOLS_STORAGE_KEY);
    return {
        theme: t && THEME_KEY.test(t) && themes.some((x) => x.key === t) ? t : defaults.theme,
        density: d && (DENSITIES as string[]).includes(d) ? (d as Density) : defaults.density,
        reduceMotion: m === null ? defaults.reduceMotion : m === 'aus',
        reduceTransparency: tr === null ? defaults.reduceTransparency : tr === 'aus',
        stil: st && (STILE as string[]).includes(st) && styles.some((x) => x.key === st) ? (st as Stil) : (defaults.stil ?? 'klassisch'),
        moduleSymbols: parseModuleSymbols(sy) ?? parseModuleSymbols(defaults.moduleSymbols) ?? 'stil',
    };
}

/** Setzt die Attribute am Wurzelelement (`data-stil`, `data-symbole`, `data-theme`, `data-dichte`, `data-bewegung`, `data-transparenz`). */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement) {
    const attr = (name: string, value: string | null) => (value === null ? root.removeAttribute(name) : root.setAttribute(name, value));
    attr('data-theme', a.theme === 'eduksx' ? null : a.theme);
    attr('data-stil', !a.stil || a.stil === 'klassisch' ? null : a.stil);
    attr('data-symbole', !a.moduleSymbols || a.moduleSymbols === 'stil' ? null : a.moduleSymbols);
    attr('data-dichte', a.density === 'normal' ? null : a.density);
    attr('data-bewegung', a.reduceMotion ? 'aus' : null);
    attr('data-transparenz', a.reduceTransparency ? 'aus' : null);
}

const KEYS = new Set([THEME_STORAGE_KEY, STYLE_STORAGE_KEY, MODULE_SYMBOLS_STORAGE_KEY, DENSITY_STORAGE_KEY, MOTION_STORAGE_KEY, TRANSPARENCY_STORAGE_KEY]);

function store(a: Appearance) {
    try {
        const ls = window.localStorage;
        ls.setItem(THEME_STORAGE_KEY, a.theme);
        ls.setItem(DENSITY_STORAGE_KEY, a.density);
        if (a.stil) ls.setItem(STYLE_STORAGE_KEY, a.stil);
        if (a.moduleSymbols) ls.setItem(MODULE_SYMBOLS_STORAGE_KEY, a.moduleSymbols);
        ls.setItem(MOTION_STORAGE_KEY, a.reduceMotion ? 'aus' : 'an');
        ls.setItem(TRANSPARENCY_STORAGE_KEY, a.reduceTransparency ? 'aus' : 'an');
    } catch {
        /* privater Modus: gilt bis zum Neuladen */
    }
}

function clear() {
    try {
        for (const k of KEYS) window.localStorage.removeItem(k);
    } catch {
        /* nichts gespeichert */
    }
}

/**
 * Erscheinungsbild lesen, speichern und anwenden. `defaults` = Vorgabe der Organisation bzw. des Moduls, `themes` =
 * freigegebene Themes, `styles` = freigegebene Stile. Gibt [Wert, ändern, auf Vorgabe zurücksetzen] zurück. Folgt Änderungen in anderen Tabs und
 * an anderen Stellen derselben Seite.
 */
export function useAppearance(
    defaults: Appearance = APPEARANCE_DEFAULTS,
    themes: ThemeOption[] = APPEARANCE_THEMES,
    styles: StilOption[] = APPEARANCE_STYLES,
): [Appearance, (change: Partial<Appearance>) => void, () => void] {
    useUiLanguage();
    const [value, setValue] = useState<Appearance>(() => readAppearance(defaults, themes, styles));
    const key = JSON.stringify(defaults) + themes.map((t) => t.key).join(',') + styles.map((t) => t.key).join(',');

    useEffect(() => {
        const reread = () => setValue(readAppearance(defaults, themes, styles));
        const onStorage = (e: StorageEvent) => (e.key === null || KEYS.has(e.key)) && reread();
        reread();
        window.addEventListener('storage', onStorage);
        window.addEventListener(APPEARANCE_EVENT, reread);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(APPEARANCE_EVENT, reread);
        };
    }, [key]);

    useEffect(() => applyAppearance(value), [value]);

    const set = useCallback(
        (change: Partial<Appearance>) => {
            const next = { ...readAppearance(defaults, themes, styles), ...change };
            store(next);
            setValue(next);
            window.dispatchEvent(new Event(APPEARANCE_EVENT));
        },
        [key],
    );
    const reset = useCallback(() => {
        clear();
        setValue(readAppearance(defaults, themes, styles));
        window.dispatchEvent(new Event(APPEARANCE_EVENT));
    }, [key]);
    return [value, set, reset];
}

export type AppearanceDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    value: Appearance;
    onChange: (change: Partial<Appearance>) => void;
    /** «Auf Vorgabe zurücksetzen» */
    onReset: () => void;
    /** Freigegebene Themes (DS11: der Admin der Organisation gibt frei) */
    themes?: ThemeOption[];
    /** Freigegebene Stile (#287); mit nur einem entfallen die Abschnitte «Stil» und «Modul-Symbole» */
    styles?: StilOption[];
    /** Kurzer Text zur Vorgabe, z. B. «Vorgabe der Schule: EduKSX - Orange, Normal». */
    defaultsLabel?: string;
    /** Ausrichtung der Seite (#212, `useViewAlign`); ohne Wert entfällt der Abschnitt. */
    align?: ViewAlign;
    onAlignChange?: (align: ViewAlign) => void;
    /** Ausrichtung zusätzlich in der Kopfzeile zeigen (#212); ohne `onAlignInHeaderChange` entfällt der Schalter. */
    alignInHeader?: boolean;
    onAlignInHeaderChange?: (on: boolean) => void;
};

/** Kleines Muster eines Stils: Seitenfläche, Titelschrift, Karte und Knopf aus den Tokens des Stils. */
function StilMuster({ stil }: { stil: Stil }) {
    return (
        <span aria-hidden="true" data-stil={stil} className="flex h-20 w-full items-center gap-3 rounded-md border border-border px-3 text-foreground">
            <span className="font-title text-2xl font-bold">Aa</span>
            <span className="grid flex-1 gap-1.5 rounded-xl border border-border bg-card p-2 shadow-card">
                <span className="h-1.5 w-3/4 rounded-full bg-muted-foreground" />
                <span className="h-5 w-12 rounded-button bg-primary" />
            </span>
        </span>
    );
}

const OPTION = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground has-checked:border-ring has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring';

/**
 * Fenster «Erscheinungsbild» (DS20): Stil, Modul-Symbole (#287), Theme (= Akzent), Dichte, Ausrichtung der Seite (#212), Animationen reduzieren,
 * Transparenz deaktivieren und «Auf Vorgabe zurücksetzen». Wirkt sofort. Native Optionsfelder und Kontrollkästchen, per Tastatur bedienbar.
 */
export function AppearanceDialog({ open, onOpenChange, value, onChange, onReset, themes = APPEARANCE_THEMES, styles = APPEARANCE_STYLES, defaultsLabel, align, onAlignChange, alignInHeader = false, onAlignInHeaderChange }: AppearanceDialogProps) {
    useUiLanguage();
    const name = useId();
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={tr('Erscheinungsbild')}
            description={tr('Wirkt sofort und gilt in diesem Browser für alle EduKSX-Module.')}
            footer={
                <>
                    <Button variant="outline" onClick={onReset}>
                        {tr('Auf Vorgabe zurücksetzen')}
                    </Button>
                    <Button onClick={() => onOpenChange(false)}>{tr('Fertig')}</Button>
                </>
            }
        >
            <div data-edx="erscheinungsbild" className="grid gap-5">
                {defaultsLabel && <p className="text-sm text-muted-foreground">{defaultsLabel}</p>}
                {styles.length > 1 && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Stil')}</legend>
                        <div className={cn('grid gap-2', styles.length % 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
                            {styles.map((s) => (
                                <label key={s.key} className={cn(OPTION, 'flex-col items-stretch')}>
                                    <StilMuster stil={s.key} />
                                    <span className="flex items-start gap-2">
                                        <input
                                            type="radio"
                                            name={`${name}-stil`}
                                            value={s.key}
                                            aria-label={s.name}
                                            aria-describedby={`${name}-stil-${s.key}`}
                                            checked={(value.stil ?? 'klassisch') === s.key}
                                            onChange={() => onChange({ stil: s.key })}
                                            className="mt-0.5 size-4 shrink-0 accent-primary-mark focus-visible:outline-none"
                                        />
                                        <span>
                                            <span className="block font-medium">{s.name}</span>
                                            <span id={`${name}-stil-${s.key}`} className="block text-xs">
                                                {s.description}
                                            </span>
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{tr('Der Stil ändert Formen, Schatten und Titelschrift. Farben und Inhalt bleiben gleich.')}</p>
                    </fieldset>
                )}
                {styles.length > 1 && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Modul-Symbole')}</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {MODULE_SYMBOLS.map((m) => (
                                <label key={m} className={OPTION}>
                                    <input
                                        type="radio"
                                        name={`${name}-symbole`}
                                        value={m}
                                        aria-label={MODULE_SYMBOLS_LABELS[m].name}
                                        aria-describedby={`${name}-symbole-${m}`}
                                        checked={(value.moduleSymbols ?? 'stil') === m}
                                        onChange={() => onChange({ moduleSymbols: m })}
                                        className="size-4 shrink-0 accent-primary-mark focus-visible:outline-none"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium">{MODULE_SYMBOLS_LABELS[m].name}</span>
                                        <span id={`${name}-symbole-${m}`} className="block text-xs">
                                            {MODULE_SYMBOLS_LABELS[m].description}
                                        </span>
                                    </span>
                                    <span aria-hidden="true" className="flex gap-1">
                                        {(['glossary', 'codex'] as const).map((n) => (
                                            <ModuleSymbol key={n} name={n} size={28} set={resolveModuleSymbols(m, value.stil ?? 'klassisch')} />
                                        ))}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}
                {themes.length > 1 && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Theme')}</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {themes.map((t) => (
                                <label key={t.key} className={OPTION}>
                                    <input
                                        type="radio"
                                        name={`${name}-theme`}
                                        value={t.key}
                                        checked={value.theme === t.key}
                                        onChange={() => onChange({ theme: t.key })}
                                        className="size-4 accent-primary-mark focus-visible:outline-none"
                                    />
                                    <span aria-hidden="true" className="size-4 shrink-0 rounded-sm border border-border" style={{ background: t.swatch }} />
                                    <span>{t.name}</span>
                                </label>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{tr('Die Wortmarke bleibt in jedem Theme in den EduKSX-Farben.')}</p>
                    </fieldset>
                )}
                <fieldset className="grid gap-2">
                    <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Informationsdichte')}</legend>
                    <div className="grid gap-2 sm:grid-cols-3">
                        {DENSITIES.map((d) => (
                            <label key={d} className={OPTION}>
                                <input
                                    type="radio"
                                    name={`${name}-dichte`}
                                    value={d}
                                    checked={value.density === d}
                                    onChange={() => onChange({ density: d })}
                                    className="size-4 accent-primary-mark focus-visible:outline-none"
                                />
                                <span>{DENSITY_LABELS[d]}</span>
                            </label>
                        ))}
                    </div>
                    <p className="text-xs text-muted-foreground">{tr('Kompakt wirkt nur mit Maus oder Trackpad, nicht auf Touch-Geräten.')}</p>
                </fieldset>
                {align && onAlignChange && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Ausrichtung der Seite')}</legend>
                        <div className="grid gap-2 sm:grid-cols-3">
                            {VIEW_ALIGNS.map((a) => (
                                <label key={a} className={OPTION}>
                                    <input
                                        type="radio"
                                        name={`${name}-ausrichtung`}
                                        value={a}
                                        checked={align === a}
                                        onChange={() => onAlignChange(a)}
                                        className="size-4 accent-primary-mark focus-visible:outline-none"
                                    />
                                    <span>{VIEW_ALIGN_LABELS[a]}</span>
                                </label>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {tr('Wirkt, wenn die Seite schmaler als das Fenster ist (nicht bei «Voll»). Automatisch: links mit Seitenleiste, sonst zentriert.')}
                        </p>
                        {onAlignInHeaderChange && (
                            <Checkbox
                                label={tr('Ausrichtung in der Kopfzeile zeigen')}
                                hint={tr('Drei Knöpfe neben der Breite, zum schnellen Umschalten.')}
                                checked={alignInHeader}
                                onChange={(e) => onAlignInHeaderChange(e.currentTarget.checked)}
                            />
                        )}
                    </fieldset>
                )}
                <fieldset className={cn('grid gap-3')}>
                    <legend className="mb-2 text-sm font-semibold text-foreground">{tr('Barrierefreiheit')}</legend>
                    <Checkbox
                        label={tr('Animationen reduzieren')}
                        hint={tr('Keine Übergänge und Bewegungen, zusätzlich zur Einstellung des Betriebssystems.')}
                        checked={value.reduceMotion}
                        onChange={(e) => onChange({ reduceMotion: e.currentTarget.checked })}
                    />
                    <Checkbox
                        label={tr('Transparenz deaktivieren')}
                        hint={tr('Deckende Flächen statt durchscheinender, z. B. hinter Dialogen.')}
                        checked={value.reduceTransparency}
                        onChange={(e) => onChange({ reduceTransparency: e.currentTarget.checked })}
                    />
                    <p className="text-xs text-muted-foreground">{tr('Erhöhter Kontrast: Schalter in der Kopfzeile.')}</p>
                </fieldset>
            </div>
        </Dialog>
    );
}

/** Vorgaben des Moduls bzw. der Schule für den Knopf, auch für die Ausrichtung der Seite (#466). */
export type AppearanceDefaults = Appearance & {
    /** Ausrichtung ohne eigene Wahl; ohne Angabe «Automatisch» */
    align?: ViewAlign;
    /** Ausrichtung ohne eigene Wahl in der Kopfzeile zeigen; ohne Angabe nein */
    alignInHeader?: boolean;
};

export type AppearanceButtonProps = {
    defaults?: AppearanceDefaults;
    themes?: ThemeOption[];
    /** Freigegebene Stile (#287), z. B. nur Klassisch und Campus */
    styles?: StilOption[];
    defaultsLabel?: string;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/** Knopf «Erscheinungsbild» (Palette) für die Kopfzeile, öffnet das Fenster und speichert die Wahl selbst. */
export function AppearanceButton({ defaults = APPEARANCE_DEFAULTS, themes = APPEARANCE_THEMES, styles = APPEARANCE_STYLES, defaultsLabel, tooltipSide = 'bottom', className }: AppearanceButtonProps) {
    useUiLanguage();
    const [open, setOpen] = useState(false);
    const [value, set, reset] = useAppearance(defaults, themes, styles);
    const [align, setAlign] = useViewAlign(undefined, defaults.align);
    const [alignInHeader, setAlignInHeader] = useViewAlignInHeader(undefined, defaults.alignInHeader);
    // gemeinsamer Befehl «Erscheinungsbild …» aus der Suche (DS23)
    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener('eduksx:erscheinungsbild-oeffnen', show);
        return () => window.removeEventListener('eduksx:erscheinungsbild-oeffnen', show);
    }, []);
    return (
        <>
            <IconButton
                data-edx="erscheinungsbild"
                label={tr('Erscheinungsbild')}
                icon={<PaletteSymbol />}
                size="icon"
                variant="outline"
                aria-haspopup="dialog"
                tooltipSide={tooltipSide}
                className={className}
                onClick={() => setOpen(true)}
            />
            <AppearanceDialog
                open={open}
                onOpenChange={setOpen}
                value={value}
                onChange={set}
                onReset={() => {
                    reset();
                    setAlign(null);
                    setAlignInHeader(null);
                }}
                themes={themes}
                styles={styles}
                defaultsLabel={defaultsLabel}
                align={align}
                onAlignChange={setAlign}
                alignInHeader={alignInHeader}
                onAlignInHeaderChange={setAlignInHeader}
            />
        </>
    );
}
