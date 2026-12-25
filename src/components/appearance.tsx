import { useCallback, useEffect, useId, useState } from 'react';
import { BUILTIN_THEMES, TOKENS } from '../generated/tokens';
import { cn } from '../lib/cn';
import { Button, IconButton } from './button';
import { Dialog } from './dialog';
import { Checkbox } from './field';
import { PaletteSymbol } from './symbols';
import { VIEW_ALIGNS, VIEW_ALIGN_LABELS, useViewAlign, useViewAlignInHeader, type ViewAlign } from './view-width-toggle';

/**
 * Erscheinungsbild (DS20–DS22, KONZEPT-OBERFLAECHE §2): Theme, Dichte, Animationen und Transparenz. Seltene
 * Einstellungen im Fenster «Erscheinungsbild»; Farbschema, Ansicht und Kontrast bleiben in der Kopfzeile. Alles nur im
 * Browser (`localStorage`, feste Werte, kein Cookie, ohne Personenbezug), gleicher Speicher in allen Modulen. Fehlt ein
 * Schlüssel, gilt die Vorgabe der Organisation bzw. des Moduls.
 */
export type Density = 'kompakt' | 'normal' | 'komfortabel';
export const DENSITIES: Density[] = ['kompakt', 'normal', 'komfortabel'];
export const DENSITY_LABELS: Record<Density, string> = { kompakt: 'Kompakt', normal: 'Normal', komfortabel: 'Komfortabel' };

export const THEME_STORAGE_KEY = 'eduksx:theme';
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
};

export const APPEARANCE_DEFAULTS: Appearance = { theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false };

export type ThemeOption = { key: string; name: string; /** Hauptfarbe hell für das Farbmuster */ swatch?: string };

const PRIMARY = TOKENS.find((t) => t.name === 'primary')?.light ?? 'var(--primary)';
/** Mitgelieferte Themes (DS11): Standard plus je Wortmarkenfarbe. */
export const APPEARANCE_THEMES: ThemeOption[] = [
    { key: 'eduksx', name: 'EduKSX - Orange', swatch: PRIMARY },
    ...BUILTIN_THEMES.map((t) => ({ key: t.key, name: t.name, swatch: (t.light as Record<string, string>).primary ?? PRIMARY })),
];

const THEME_KEY = /^[a-z0-9-]{1,40}$/;

function get(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Liest die gespeicherte Wahl; ungültige Werte und nicht freigegebene Themes fallen auf die Vorgabe zurück. */
export function readAppearance(defaults: Appearance = APPEARANCE_DEFAULTS, themes: ThemeOption[] = APPEARANCE_THEMES): Appearance {
    if (typeof window === 'undefined') return defaults;
    const t = get(THEME_STORAGE_KEY);
    const d = get(DENSITY_STORAGE_KEY);
    const m = get(MOTION_STORAGE_KEY);
    const tr = get(TRANSPARENCY_STORAGE_KEY);
    return {
        theme: t && THEME_KEY.test(t) && themes.some((x) => x.key === t) ? t : defaults.theme,
        density: d && (DENSITIES as string[]).includes(d) ? (d as Density) : defaults.density,
        reduceMotion: m === null ? defaults.reduceMotion : m === 'aus',
        reduceTransparency: tr === null ? defaults.reduceTransparency : tr === 'aus',
    };
}

/** Setzt die Attribute am Wurzelelement (`data-theme`, `data-dichte`, `data-bewegung`, `data-transparenz`). */
export function applyAppearance(a: Appearance, root: HTMLElement = document.documentElement) {
    const attr = (name: string, value: string | null) => (value === null ? root.removeAttribute(name) : root.setAttribute(name, value));
    attr('data-theme', a.theme === 'eduksx' ? null : a.theme);
    attr('data-dichte', a.density === 'normal' ? null : a.density);
    attr('data-bewegung', a.reduceMotion ? 'aus' : null);
    attr('data-transparenz', a.reduceTransparency ? 'aus' : null);
}

function store(a: Appearance) {
    try {
        const ls = window.localStorage;
        ls.setItem(THEME_STORAGE_KEY, a.theme);
        ls.setItem(DENSITY_STORAGE_KEY, a.density);
        ls.setItem(MOTION_STORAGE_KEY, a.reduceMotion ? 'aus' : 'an');
        ls.setItem(TRANSPARENCY_STORAGE_KEY, a.reduceTransparency ? 'aus' : 'an');
    } catch {
        /* privater Modus: gilt bis zum Neuladen */
    }
}

function clear() {
    try {
        for (const k of [THEME_STORAGE_KEY, DENSITY_STORAGE_KEY, MOTION_STORAGE_KEY, TRANSPARENCY_STORAGE_KEY]) window.localStorage.removeItem(k);
    } catch {
        /* nichts gespeichert */
    }
}

const KEYS = new Set([THEME_STORAGE_KEY, DENSITY_STORAGE_KEY, MOTION_STORAGE_KEY, TRANSPARENCY_STORAGE_KEY]);

/**
 * Erscheinungsbild lesen, speichern und anwenden. `defaults` = Vorgabe der Organisation bzw. des Moduls, `themes` =
 * freigegebene Themes. Gibt [Wert, ändern, auf Vorgabe zurücksetzen] zurück. Folgt Änderungen in anderen Tabs und
 * an anderen Stellen derselben Seite.
 */
export function useAppearance(
    defaults: Appearance = APPEARANCE_DEFAULTS,
    themes: ThemeOption[] = APPEARANCE_THEMES,
): [Appearance, (change: Partial<Appearance>) => void, () => void] {
    const [value, setValue] = useState<Appearance>(() => readAppearance(defaults, themes));
    const key = JSON.stringify(defaults) + themes.map((t) => t.key).join(',');

    useEffect(() => {
        const reread = () => setValue(readAppearance(defaults, themes));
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
            const next = { ...readAppearance(defaults, themes), ...change };
            store(next);
            setValue(next);
            window.dispatchEvent(new Event(APPEARANCE_EVENT));
        },
        [key],
    );
    const reset = useCallback(() => {
        clear();
        setValue(defaults);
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
    /** Kurzer Text zur Vorgabe, z. B. «Vorgabe der Schule: EduKSX - Orange, Normal». */
    defaultsLabel?: string;
    /** Ausrichtung der Seite (#212, `useViewAlign`); ohne Wert entfällt der Abschnitt. */
    align?: ViewAlign;
    onAlignChange?: (align: ViewAlign) => void;
    /** Ausrichtung zusätzlich in der Kopfzeile zeigen (#212); ohne `onAlignInHeaderChange` entfällt der Schalter. */
    alignInHeader?: boolean;
    onAlignInHeaderChange?: (on: boolean) => void;
};

const OPTION = 'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground has-checked:border-ring has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring';

/**
 * Fenster «Erscheinungsbild» (DS20): Theme (= Akzent), Dichte, Ausrichtung der Seite (#212), Animationen reduzieren,
 * Transparenz deaktivieren und «Auf Vorgabe zurücksetzen». Wirkt sofort. Native Optionsfelder und Kontrollkästchen, per Tastatur bedienbar.
 */
export function AppearanceDialog({ open, onOpenChange, value, onChange, onReset, themes = APPEARANCE_THEMES, defaultsLabel, align, onAlignChange, alignInHeader = false, onAlignInHeaderChange }: AppearanceDialogProps) {
    const name = useId();
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Erscheinungsbild"
            description="Wirkt sofort und gilt in diesem Browser für alle EduKSX-Module."
            footer={
                <>
                    <Button variant="outline" onClick={onReset}>
                        Auf Vorgabe zurücksetzen
                    </Button>
                    <Button onClick={() => onOpenChange(false)}>Fertig</Button>
                </>
            }
        >
            <div data-edx="erscheinungsbild" className="grid gap-5">
                {defaultsLabel && <p className="text-sm text-muted-foreground">{defaultsLabel}</p>}
                {themes.length > 1 && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">Theme</legend>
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
                        <p className="text-xs text-muted-foreground">Die Wortmarke bleibt in jedem Theme in den EduKSX-Farben.</p>
                    </fieldset>
                )}
                <fieldset className="grid gap-2">
                    <legend className="mb-2 text-sm font-semibold text-foreground">Informationsdichte</legend>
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
                    <p className="text-xs text-muted-foreground">Kompakt wirkt nur mit Maus oder Trackpad, nicht auf Touch-Geräten.</p>
                </fieldset>
                {align && onAlignChange && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-2 text-sm font-semibold text-foreground">Ausrichtung der Seite</legend>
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
                            Wirkt, wenn die Seite schmaler als das Fenster ist (nicht bei «Voll»). Automatisch: links mit Seitenleiste, sonst zentriert.
                        </p>
                        {onAlignInHeaderChange && (
                            <Checkbox
                                label="Ausrichtung in der Kopfzeile zeigen"
                                hint="Drei Knöpfe neben der Breite, zum schnellen Umschalten."
                                checked={alignInHeader}
                                onChange={(e) => onAlignInHeaderChange(e.currentTarget.checked)}
                            />
                        )}
                    </fieldset>
                )}
                <fieldset className={cn('grid gap-3')}>
                    <legend className="mb-2 text-sm font-semibold text-foreground">Barrierefreiheit</legend>
                    <Checkbox
                        label="Animationen reduzieren"
                        hint="Keine Übergänge und Bewegungen, zusätzlich zur Einstellung des Betriebssystems."
                        checked={value.reduceMotion}
                        onChange={(e) => onChange({ reduceMotion: e.currentTarget.checked })}
                    />
                    <Checkbox
                        label="Transparenz deaktivieren"
                        hint="Deckende Flächen statt durchscheinender, z. B. hinter Dialogen."
                        checked={value.reduceTransparency}
                        onChange={(e) => onChange({ reduceTransparency: e.currentTarget.checked })}
                    />
                    <p className="text-xs text-muted-foreground">Erhöhter Kontrast: Schalter in der Kopfzeile.</p>
                </fieldset>
            </div>
        </Dialog>
    );
}

export type AppearanceButtonProps = {
    defaults?: Appearance;
    themes?: ThemeOption[];
    defaultsLabel?: string;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

/** Knopf «Erscheinungsbild» (Palette) für die Kopfzeile, öffnet das Fenster und speichert die Wahl selbst. */
export function AppearanceButton({ defaults = APPEARANCE_DEFAULTS, themes = APPEARANCE_THEMES, defaultsLabel, tooltipSide = 'bottom', className }: AppearanceButtonProps) {
    const [open, setOpen] = useState(false);
    const [value, set, reset] = useAppearance(defaults, themes);
    const [align, setAlign] = useViewAlign();
    const [alignInHeader, setAlignInHeader] = useViewAlignInHeader();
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
                label="Erscheinungsbild"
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
                defaultsLabel={defaultsLabel}
                align={align}
                onAlignChange={setAlign}
                alignInHeader={alignInHeader}
                onAlignInHeaderChange={setAlignInHeader}
            />
        </>
    );
}
