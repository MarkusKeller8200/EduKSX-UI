import { Children, isValidElement, useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { CheckSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Fortschritt» (Daten anzeigen, KONZEPT-BAUSTEINE 2.41): Fortschrittsbalken für Import, Versand oder Abgabe.
 * Bestimmt mit Prozent (Wert steht als Text daneben) oder unbestimmt (`value` weglassen, Dauer unbekannt; ohne
 * aria-valuenow). Kennzahl mit Balken: «38 von 50 Lizenzen» – Zahl als Text, Balken nur zusätzlich; ab `warnAt`
 * Warnfarbe, ab 100 % Fehlerfarbe (immer mit Text: «voll», darüber «1 zu viel»). Ringe im Cockpit bleiben `ProgressRing`.
 * Erledigtes: `CountProgress` «180 von 240», voll ist grün und nie rot (#454); mehrere Zeilen in `CountProgressList`.
 */

export function percentOf(value: number, max: number): number {
    if (max <= 0) return 0;
    return Math.round((Math.min(Math.max(value, 0), max) / max) * 100);
}

export type ProgressProps = {
    label: ReactNode;
    /** weglassen = unbestimmt */
    value?: number | null;
    max?: number;
    showValue?: boolean;
    /** Text unter dem Balken, z. B. «Noch etwa 2 Minuten» */
    hint?: ReactNode;
    tone?: 'default' | 'success' | 'warning' | 'destructive';
    className?: string;
};

const TONE = { default: 'bg-primary-mark', success: 'bg-success', warning: 'bg-warning', destructive: 'bg-destructive' } as const;

export function Progress({ label, value, max = 100, showValue = true, hint, tone = 'default', className }: ProgressProps) {
    useUiLanguage();
    const known = typeof value === 'number';
    const pct = known ? percentOf(value, max) : 0;
    return (
        <div data-edx="fortschritt" data-slot="progress" className={cn('grid gap-1.5', className)}>
            <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-foreground">{label}</span>
                {showValue && known && <span className="text-muted-foreground tabular-nums">{pct} %</span>}
            </div>
            <div
                role="progressbar"
                aria-label={typeof label === 'string' ? label : undefined}
                aria-valuemin={0}
                aria-valuemax={known ? max : undefined}
                aria-valuenow={known ? value : undefined}
                aria-valuetext={known ? `${pct} %` : tr('läuft')}
                className="relative h-2 overflow-hidden rounded-full bg-muted"
            >
                {known ? (
                    <div className={cn('h-full rounded-full transition-[width] motion-reduce:transition-none', TONE[tone])} style={{ width: `${pct}%` }} />
                ) : (
                    <div className={cn('absolute inset-y-0 w-1/3 rounded-full motion-safe:animate-[eduksx-indeterminate_1.4s_ease-in-out_infinite] motion-reduce:w-full motion-reduce:opacity-50', TONE[tone])} />
                )}
            </div>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}

export function MeterBar({ label, value, max, unit = '', warnAt = 0.9, className }: { label: ReactNode; value: number; max: number; unit?: string; warnAt?: number; className?: string }) {
    useUiLanguage();
    const ratio = max > 0 ? value / max : value > 0 ? 1 : 0;
    const zuViel = value > max ? value - max : 0;
    const tone = ratio >= 1 ? 'destructive' : ratio >= warnAt ? 'warning' : 'default';
    const fmt = (n: number) => n.toLocaleString('de-CH');
    return (
        <div data-edx="fortschritt" data-slot="meter-bar" className={cn('grid content-between gap-1.5', className)}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                <span className="text-foreground">{label}</span>
                <span className="tabular-nums text-muted-foreground">
                    <span className="whitespace-nowrap">
                        <span className="font-semibold text-foreground">{fmt(value)}</span> {tr('von')} {fmt(max)}
                        {unit && ` ${unit}`}
                    </span>
                    {tone === 'destructive' && <span className="text-destructive-foreground"> ({zuViel > 0 ? tr('{0} zu viel', fmt(zuViel)) : tr('voll')})</span>}
                </span>
            </div>
            <div role="meter" aria-label={typeof label === 'string' ? label : undefined} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-valuetext={zuViel > 0 ? tr('{0} von {1}{2}, {3} zu viel', fmt(value), fmt(max), unit ? ` ${unit}` : '', fmt(zuViel)) : undefined} className="h-2 overflow-hidden rounded-full bg-muted">
                <div className={cn('h-full rounded-full', TONE[tone])} style={{ width: `${percentOf(value, max)}%` }} />
            </div>
        </div>
    );
}

export type CountProgressProps = {
    label: ReactNode;
    /** Erledigte, z. B. 180 */
    value: number;
    /** Alle, z. B. 240 */
    max: number;
    /** Zusatz nach der Zahl, z. B. «Gespräche» */
    unit?: string;
    /** Prozent zusätzlich zeigen; gerundet nie 100 %, solange etwas offen ist */
    showPercent?: boolean;
    /** Voll: grün (Vorgabe) oder unverändert */
    fullTone?: 'success' | 'default';
    className?: string;
};

function anteil(value: number, max: number): number {
    const p = percentOf(value, max);
    if (p === 100 && value < max) return 99;
    return p === 0 && value > 0 && max > 0 ? 1 : p;
}

/** Fortschritt mit Anzahl, bei dem voll gut ist (#454). Für Kontingente wie Lizenzen bleibt `MeterBar`. */
export function CountProgress({ label, value, max, unit = '', showPercent = false, fullTone = 'success', className }: CountProgressProps) {
    useUiLanguage();
    const id = useId();
    const voll = max > 0 && value >= max;
    const pct = anteil(value, max);
    const fmt = (n: number) => n.toLocaleString('de-CH');
    return (
        <div data-edx="fortschritt" data-slot="count-progress" data-full={voll || undefined} className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-sm', className)}>
            <span id={id} className="min-w-0 text-foreground">
                {label}
            </span>
            <span aria-hidden="true" data-edx="fortschritt" data-slot="count-progress-value" className="flex items-center justify-end gap-1 whitespace-nowrap tabular-nums text-muted-foreground">
                {voll && fullTone === 'success' && <CheckSymbol className="size-4 text-success" />}
                <span>
                    <span className="font-semibold text-foreground">{fmt(value)}</span> {tr('von')} {fmt(max)}
                    {unit && ` ${unit}`}
                    {showPercent && ` · ${pct} %`}
                </span>
            </span>
            <div
                role="progressbar"
                aria-labelledby={id}
                aria-valuemin={0}
                aria-valuemax={Math.max(max, 0)}
                aria-valuenow={Math.min(Math.max(value, 0), Math.max(max, 0))}
                aria-valuetext={`${tr('{0} von {1}', fmt(value), fmt(max))}${unit ? ` ${unit}` : ''}`}
                data-edx="fortschritt"
                data-slot="count-progress-bar"
                className="col-span-2 h-2 overflow-hidden rounded-full bg-muted"
            >
                <div className={cn('h-full rounded-full transition-[width] motion-reduce:transition-none', voll && fullTone === 'success' ? TONE.success : TONE.default)} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

/** Mehrere `CountProgress` untereinander: Bezeichnung, Zahl und Balken in gleichen Spalten, auf dem Handy der Balken darunter. */
export function CountProgressList({ label, children, className }: { /** Name der Liste für Bildschirmleser */ label: string; children: ReactNode; className?: string }) {
    return (
        <ul
            data-edx="fortschritt"
            data-slot="count-progress-list"
            aria-label={label}
            className={cn(
                'grid gap-y-3 sm:grid-cols-[fit-content(45%)_auto_minmax(6rem,1fr)] sm:gap-x-4',
                'sm:[&>li]:col-span-3 sm:[&>li]:grid sm:[&>li]:grid-cols-subgrid',
                'sm:[&_[data-slot=count-progress]]:col-span-3 sm:[&_[data-slot=count-progress]]:grid-cols-subgrid sm:[&_[data-slot=count-progress-bar]]:col-span-1',
                className,
            )}
        >
            {Children.toArray(children).map((k, i) => (
                <li key={isValidElement(k) && k.key !== null ? k.key : i}>{k}</li>
            ))}
        </ul>
    );
}
