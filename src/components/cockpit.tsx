import { useId } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/**
 * Cockpit (DS24, KONZEPT-OBERFLAECHE §3.2): Kennzahlen als Ringe und Verlaufskurve mit Soll-Linie. Ohne festen
 * Dunkel-Stil – folgt Farbschema, Theme und Kontrast. Jeder Wert steht auch als Text da; die Grafik ist Zierde.
 */
export type ProgressRingProps = {
    value: number;
    max?: number;
    /** Beschriftung unter dem Ring, z. B. «Stellenplan» */
    label: string;
    /** Text im Ring; Vorgabe: Prozent */
    valueText?: string;
    /** Zusatz unter der Beschriftung, z. B. «82 von 100 Lektionen» */
    detail?: string;
    size?: number;
    className?: string;
};

export function ProgressRing({ value, max = 100, label, valueText, detail, size = 112, className }: ProgressRingProps) {
    const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
    const r = 42;
    const c = 2 * Math.PI * r;
    const text = valueText ?? `${Math.round(ratio * 100)} %`;
    return (
        <figure data-edx="startseite" data-slot="progress-ring" className={cn('inline-flex flex-col items-center gap-2 text-center', className)}>
            <div className="relative" style={{ width: size, height: size }}>
                <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="-rotate-90">
                    <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" className="stroke-muted" />
                    <circle
                        cx="50"
                        cy="50"
                        r={r}
                        fill="none"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={c}
                        strokeDashoffset={c * (1 - ratio)}
                        className="stroke-primary-mark transition-[stroke-dashoffset] duration-(--duration-slow)"
                    />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold tabular-nums">{text}</span>
            </div>
            <figcaption className="text-sm">
                <span className="font-medium">{label}</span>
                {detail && <span className="block text-xs text-muted-foreground">{detail}</span>}
            </figcaption>
        </figure>
    );
}

export type TrendLineProps = {
    /** Werte in zeitlicher Reihenfolge */
    values: number[];
    /** Soll-Linie, z. B. 8,4 Stunden je Tag */
    target?: number;
    label: string;
    /** Beschriftung der Punkte für die Textfassung, z. B. Wochentage */
    labels?: string[];
    unit?: string;
    className?: string;
};

/** Verlaufskurve mit Soll-Linie; darunter die Werte als Text (aufklappbar), damit nichts nur grafisch vorliegt. */
export function TrendLine({ values, target, label, labels, unit = '', className }: TrendLineProps) {
    useUiLanguage();
    const id = useId();
    const w = 300;
    const h = 100;
    const all = target === undefined ? values : [...values, target];
    const min = Math.min(0, ...all);
    const max = Math.max(...all, 1);
    const x = (i: number) => (values.length < 2 ? w / 2 : (i / (values.length - 1)) * w);
    const y = (v: number) => h - ((v - min) / (max - min || 1)) * (h - 10) - 5;
    const fmt = (v: number) => `${v.toLocaleString('de-CH')}${unit ? ` ${unit}` : ''}`;
    const last = values[values.length - 1];
    return (
        <figure data-edx="startseite" data-slot="trend-line" className={cn('grid gap-2', className)}>
            <figcaption id={id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{label}</span>
                <span className="text-muted-foreground">
                    {tr('zuletzt')} {last !== undefined ? fmt(last) : '–'}
                    {target !== undefined && tr(' · Soll {0}', fmt(target))}
                </span>
            </figcaption>
            <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" className="h-24 w-full">
                {target !== undefined && <line x1="0" x2={w} y1={y(target)} y2={y(target)} strokeWidth="1.5" strokeDasharray="6 4" className="stroke-muted-foreground" vectorEffect="non-scaling-stroke" />}
                <polyline
                    points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    className="stroke-primary-mark"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">{tr('Werte als Text')}</summary>
                <ul className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-4">
                    {values.map((v, i) => (
                        <li key={i}>
                            {labels?.[i] ?? i + 1}: {fmt(v)}
                        </li>
                    ))}
                </ul>
            </details>
        </figure>
    );
}
