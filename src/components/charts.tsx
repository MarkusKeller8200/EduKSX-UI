import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Diagramme» (Daten anzeigen, KONZEPT-BAUSTEINE 2.42): Balken-, Linien- und Ringdiagramme für Kennzahlen
 * (Lizenzen, Geräte, Tickets) in den Farben chart-1…5, ohne Bibliothek (B1). Regeln:
 * - Jedes Diagramm hat einen Titel und ist **immer auch als Tabelle** lesbar (Umschalter «Als Tabelle»); das
 *   Diagramm selbst ist für Bildschirmleser ausgeblendet bzw. verweist auf die Tabelle.
 * - Werte als Zahl daneben (Balken) bzw. in der Legende (Ring); nie nur Farbe. Höchstens fünf Reihen/Teile.
 * - Zahlen im Schweizer Format (Apostroph), Einheit nach der Zahl. Achse beginnt bei 0.
 * - Kleine Verläufe im Cockpit bleiben `TrendLine`, Fortschritt `ProgressRing`.
 */

export const CHART_COLORS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)', 'var(--color-chart-5)'] as const;

export function formatNumber(n: number, unit = ''): string {
    return `${n.toLocaleString('de-CH')}${unit ? ` ${unit}` : ''}`;
}

/** Anteile in ganzen Prozent, Summe genau 100 (grösster Rest). */
export function sharePercents(values: number[]): number[] {
    const total = values.reduce((s, v) => s + Math.max(0, v), 0);
    if (total === 0) return values.map(() => 0);
    const raw = values.map((v) => (Math.max(0, v) / total) * 100);
    const floor = raw.map(Math.floor);
    let rest = 100 - floor.reduce((s, v) => s + v, 0);
    const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
    for (const [, i] of order) {
        if (rest <= 0) break;
        floor[i]! += 1;
        rest -= 1;
    }
    return floor;
}

function ChartFrame({ title, table, children, className }: { title: ReactNode; table: ReactNode; children: ReactNode; className?: string }) {
    useUiLanguage();
    const [asTable, setAsTable] = useState(false);
    return (
        <figure data-edx="diagramme" data-slot="chart" className={cn('grid gap-3', className)}>
            <figcaption className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{title}</span>
                <Button variant="ghost" size="sm" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
                    {tr('Als Tabelle')}
                </Button>
            </figcaption>
            {asTable ? table : children}
            {!asTable && <p className="sr-only">{tr('Die Werte stehen auch als Tabelle bereit («Als Tabelle»).')}</p>}
        </figure>
    );
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
    useUiLanguage();
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-border text-left">
                        {head.map((h, i) => (
                            <th key={i} scope="col" className={cn('py-1.5 font-medium', i > 0 && 'pl-3 text-right')}>
                                {h || <span className="sr-only">{tr('Bezeichnung')}</span>}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, ri) => (
                        <tr key={ri} className="border-b border-border last:border-0">
                            {r.map((c, ci) =>
                                ci === 0 ? (
                                    <th key={ci} scope="row" className="py-1.5 text-left font-normal">
                                        {c}
                                    </th>
                                ) : (
                                    <td key={ci} className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">
                                        {c}
                                    </td>
                                ),
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Legend({ items }: { items: { label: string; color: string; line?: boolean }[] }) {
    return (
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground" aria-hidden="true">
            {items.map((it) => (
                <span key={it.label} className="flex items-center gap-1.5">
                    <span className={cn('rounded-sm', it.line ? 'h-0.5 w-4' : 'size-2.5')} style={{ backgroundColor: it.color }} />
                    {it.label}
                </span>
            ))}
        </div>
    );
}

export type BarDatum = { label: string; value: number; secondary?: number };

export type BarChartProps = {
    title: string;
    data: BarDatum[];
    unit?: string;
    valueLabel?: string;
    secondaryLabel?: string;
    /** Bezeichnung links neben dem Balken (Vorgabe, bricht um) oder darüber, z. B. bei langen Bezeichnungen */
    labelPosition?: 'left' | 'top';
    className?: string;
};

export function BarChart({ title, data, unit = '', valueLabel = tr('Wert'), secondaryLabel, labelPosition = 'left', className }: BarChartProps) {
    useUiLanguage();
    const oben = labelPosition === 'top';
    const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.secondary ?? 0)));
    const pair = secondaryLabel !== undefined;
    const head = pair ? ['', secondaryLabel!, valueLabel] : ['', valueLabel];
    const rows = data.map((d) => (pair ? [d.label, formatNumber(d.secondary ?? 0, unit), formatNumber(d.value, unit)] : [d.label, formatNumber(d.value, unit)]));
    return (
        <ChartFrame title={title} table={<DataTable head={head} rows={rows} />} className={className}>
            {pair && (
                <Legend
                    items={[
                        { label: secondaryLabel!, color: 'color-mix(in srgb, var(--color-chart-1) 35%, transparent)' },
                        { label: valueLabel, color: CHART_COLORS[0] },
                    ]}
                />
            )}
            {/* Ein Raster für alle Zeilen (Subgrid), damit gleiche Werte gleich lange Balken ergeben */}
            <ul className={cn('grid gap-x-2 gap-y-2', oben ? 'grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-[fit-content(8rem)_minmax(0,1fr)_auto]')} aria-hidden="true">
                {data.map((d) => (
                    <li key={d.label} className={cn('grid grid-cols-subgrid items-center gap-y-1 text-sm', oben ? 'col-span-2' : 'col-span-3')}>
                        <span className={cn('min-w-0 break-words hyphens-auto text-muted-foreground', oben && 'col-span-2')}>{d.label}</span>
                        <span className="relative h-4 rounded bg-muted">
                            {d.secondary !== undefined && (
                                <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${(d.secondary / max) * 100}%`, backgroundColor: 'color-mix(in srgb, var(--color-chart-1) 35%, transparent)' }} />
                            )}
                            <span className={cn('absolute left-0 rounded', d.secondary !== undefined ? 'inset-y-1' : 'inset-y-0')} style={{ width: `${(d.value / max) * 100}%`, backgroundColor: CHART_COLORS[0] }} />
                        </span>
                        <span className="min-w-12 text-right tabular-nums text-foreground">
                            {pair ? `${formatNumber(d.value)} / ${formatNumber(d.secondary ?? 0, unit)}` : formatNumber(d.value, unit)}
                        </span>
                    </li>
                ))}
            </ul>
        </ChartFrame>
    );
}

/** `null` oder fehlend: kein Wert (z. B. Monate, die noch kommen); die Linie hat dort eine Lücke, die Tabelle zeigt «–» */
export type LineSeries = { label: string; values: (number | null)[] };

const SCHRIFT = 11;
/** Geschätzte Breite eines Texts in px (Inter, 11 px), genügt für Achsen */
const textBreite = (s: string) => s.length * SCHRIFT * 0.62;

/** Zusammenhängende Abschnitte ohne Lücken als Listen von Positionen. */
export function lineSegments(values: (number | null | undefined)[]): number[][] {
    const out: number[][] = [];
    values.forEach((v, i) => {
        if (v === null || v === undefined) return;
        const letzter = out[out.length - 1];
        if (letzter && letzter[letzter.length - 1] === i - 1) letzter.push(i);
        else out.push([i]);
    });
    return out;
}

export function LineChart({ title, labels, series, unit = '', className }: { title: string; labels: string[]; series: LineSeries[]; unit?: string; className?: string }) {
    // Gezeichnet in der wirklichen Breite: die Schrift bleibt auf dem Handy gleich gross
    const rahmen = useRef<HTMLDivElement>(null);
    const [w, setW] = useState(600);
    useEffect(() => {
        const el = rahmen.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(([e]) => e && e.contentRect.width > 0 && setW(Math.round(e.contentRect.width)));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    const max = Math.max(1, ...series.flatMap((s) => s.values.filter((v) => v !== null)));
    const h = 200;
    const pad = 28;
    const achse = [0, 0.5, 1].map((f) => ({ f, text: formatNumber(Math.round(max * f)) }));
    const links = Math.max(pad, Math.ceil(Math.max(...achse.map((a) => textBreite(a.text)))) + 10);
    // Platz für eine Bezeichnung: passt nicht jede, steht nur jede zweite, dritte …
    const breiteste = Math.max(0, ...labels.map(textBreite)) + 8;
    const schritt = Math.max(1, Math.ceil((breiteste * Math.max(1, labels.length - 1)) / Math.max(1, w - links - pad)));
    const x = (i: number) => links + (i * (w - links - pad)) / Math.max(1, labels.length - 1);
    const y = (v: number) => h - pad - (v / max) * (h - 2 * pad);
    const rows = labels.map((l, i) => [l, ...series.map((s) => (s.values[i] === null || s.values[i] === undefined ? '–' : formatNumber(s.values[i], unit)))]);
    return (
        <ChartFrame title={title} table={<DataTable head={['', ...series.map((s) => s.label)]} rows={rows} />} className={className}>
            <Legend items={series.map((s, i) => ({ label: s.label, color: CHART_COLORS[i % 5]!, line: true }))} />
            <div ref={rahmen} className="min-w-0">
            <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" aria-hidden="true">
                {achse.map(({ f, text }) => (
                    <g key={f}>
                        <line x1={links} x2={w - pad} y1={y(max * f)} y2={y(max * f)} stroke="var(--color-border)" strokeDasharray="3 3" />
                        <text x={links - 6} y={y(max * f) + 4} textAnchor="end" fontSize={SCHRIFT} fill="var(--color-muted-foreground)">
                            {text}
                        </text>
                    </g>
                ))}
                {series.map((s, si) => (
                    <g key={s.label}>
                        {lineSegments(s.values).map((teil) => (
                            <polyline key={teil[0]} fill="none" stroke={CHART_COLORS[si % 5]} strokeWidth={2.5} strokeLinejoin="round" points={teil.map((i) => `${x(i)},${y(s.values[i]!)}`).join(' ')} />
                        ))}
                        {s.values.map((v, i) => v !== null && <circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={CHART_COLORS[si % 5]} />)}
                    </g>
                ))}
                {labels.map(
                    (l, i) =>
                        i % schritt === 0 && (
                            <text key={l} x={x(i)} y={h - 6} textAnchor="middle" fontSize={SCHRIFT} fill="var(--color-muted-foreground)">
                                {l}
                            </text>
                        ),
                )}
            </svg>
            </div>
        </ChartFrame>
    );
}

export function DonutChart({ title, data, unit = '', className }: { title: string; data: { label: string; value: number }[]; unit?: string; className?: string }) {
    useUiLanguage();
    const total = data.reduce((s, d) => s + d.value, 0);
    const pcts = sharePercents(data.map((d) => d.value));
    const r = 15.915;
    let offset = 25;
    return (
        <figure data-edx="diagramme" data-slot="chart" className={cn('grid gap-3', className)}>
            <figcaption className="text-sm font-semibold text-foreground">{title}</figcaption>
            <div className="flex flex-wrap items-center gap-6">
                <svg viewBox="0 0 42 42" className="size-36 shrink-0" aria-hidden="true">
                    <circle cx="21" cy="21" r={r} fill="none" stroke="var(--color-muted)" strokeWidth="6" />
                    {data.map((d, i) => {
                        const pct = total > 0 ? (d.value / total) * 100 : 0;
                        const el = <circle key={d.label} cx="21" cy="21" r={r} fill="none" stroke={CHART_COLORS[i % 5]} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={offset} />;
                        offset -= pct;
                        return el;
                    })}
                    <text x="21" y="22.5" textAnchor="middle" fontSize="5" fontWeight="600" fill="var(--color-foreground)">
                        {formatNumber(total)}
                    </text>
                </svg>
                {/* Legende = Tabelle (Wert und Anteil), daher kein Umschalter nötig */}
                <table className="text-sm">
                    <caption className="sr-only">{title}</caption>
                    <tbody>
                        {data.map((d, i) => (
                            <tr key={d.label}>
                                <td className="py-0.5 pr-2">
                                    <span className="inline-block size-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % 5] }} aria-hidden="true" />
                                </td>
                                <th scope="row" className="py-0.5 pr-4 text-left font-normal">
                                    {d.label}
                                </th>
                                <td className="py-0.5 pr-3 text-right tabular-nums">{formatNumber(d.value, unit)}</td>
                                <td className="py-0.5 text-right tabular-nums text-muted-foreground">{pcts[i]} %</td>
                            </tr>
                        ))}
                        <tr className="border-t border-border">
                            <td />
                            <th scope="row" className="py-0.5 pr-4 text-left font-medium">
                                {tr('Total')}
                            </th>
                            <td className="py-0.5 pr-3 text-right font-medium tabular-nums">{formatNumber(total, unit)}</td>
                            <td className="py-0.5 text-right tabular-nums text-muted-foreground">100 %</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </figure>
    );
}
