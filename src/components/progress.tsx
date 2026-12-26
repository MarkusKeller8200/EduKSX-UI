import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Fortschritt» (Daten anzeigen, KONZEPT-BAUSTEINE 2.41): Fortschrittsbalken für Import, Versand oder Abgabe.
 * Bestimmt mit Prozent (Wert steht als Text daneben) oder unbestimmt (`value` weglassen, Dauer unbekannt; ohne
 * aria-valuenow). Kennzahl mit Balken: «38 von 50 Lizenzen» – Zahl als Text, Balken nur zusätzlich; ab `warnAt`
 * Warnfarbe, ab 100 % Fehlerfarbe (immer mit Text: «voll», darüber «1 zu viel»). Ringe im Cockpit bleiben `ProgressRing`.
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
