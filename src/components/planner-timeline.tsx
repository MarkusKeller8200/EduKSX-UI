import { useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { MONTHS_DE, WEEKDAYS_SHORT_DE, addDays, dateParts, daysBetween, eachDay, formatDayLong, formatDayShort, isWeekend, isoWeek, todayIso, weekday, type IsoDate } from '../lib/calendar';
import { VALUE_COLOR_CLASSES, type ValueColor } from './badge';
import { Checkbox } from './field';
import { DiamondSymbol, WarningSymbol } from './symbols';
import { ToggleGroup } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Zeitstrahl, Meilensteine, Ressourcen» (Planner, KONZEPT-BAUSTEINE 2.55, #152; Regeln KONZEPT-OBERFLAECHE
 * §3.3, DS24). `PlannerTimeline`: Bahnen (je Modul, Fach oder Thema), Tage als Spalten, Jetzt-Linie, Wochenende
 * schraffiert, Zoom Woche / 2 Wochen / Monat, Filter je Bahn; Aufgaben als Balken mit Fortschritt, Meilensteine als
 * Raute, Abhängigkeiten als Linie und als Text («nach …»), verletzte Abhängigkeit als Warnung mit Text. Schmal (unter
 * `md`) eine senkrechte Liste nach Datum. `ResourcePlan`: Auslastung je Raum, Gerät oder Person und Tag gegen die
 * Kapazität, Überbuchung als Text «überbucht».
 */

export type TimelineLane = { id: string; label: string; color?: ValueColor };

export type TimelineItem = {
    id: string;
    lane: string;
    title: string;
    start: IsoDate;
    /** letzter Tag; Meilensteine haben nur `start` */
    end?: IsoDate;
    kind?: 'aufgabe' | 'meilenstein';
    /** 0–100 */
    progress?: number;
    /** Kennungen der Vorgänger: beginnt erst nach deren Ende */
    dependsOn?: string[];
};

export type TimelineZoom = 'woche' | '2wochen' | 'monat';
export const TIMELINE_ZOOM_DAYS: Record<TimelineZoom, number> = { woche: 7, '2wochen': 14, monat: 28 };

/** Abhängigkeiten, die verletzt sind (Nachfolger beginnt vor dem Ende des Vorgängers). */
export function brokenDependencies(items: TimelineItem[]): { item: TimelineItem; before: TimelineItem }[] {
    const nach = new Map(items.map((i) => [i.id, i]));
    const out: { item: TimelineItem; before: TimelineItem }[] = [];
    for (const it of items)
        for (const v of it.dependsOn ?? []) {
            const b = nach.get(v);
            if (b && it.start <= (b.end ?? b.start) && !(b.kind === 'meilenstein' && it.start >= b.start)) out.push({ item: it, before: b });
        }
    return out;
}

export type PlannerTimelineProps = {
    lanes: TimelineLane[];
    items: TimelineItem[];
    /** erster sichtbarer Tag (Vorgabe: Montag dieser Woche) */
    from: IsoDate;
    onFromChange?: (d: IsoDate) => void;
    zoom: TimelineZoom;
    onZoomChange: (z: TimelineZoom) => void;
    onItemSelect?: (i: TimelineItem) => void;
    /** Bahnen mit Filter (Vorgabe: alle sichtbar) */
    filterable?: boolean;
    today?: IsoDate;
    caption: ReactNode;
    className?: string;
};

const ZEILE = 34; // px je Aufgabe

export function PlannerTimeline({ lanes, items, from, zoom, onZoomChange, onItemSelect, filterable = true, today = todayIso(), caption, className }: PlannerTimelineProps) {
    useUiLanguage();
    const [versteckt, setVersteckt] = useState<string[]>([]);
    const tage = eachDay(from, addDays(from, TIMELINE_ZOOM_DAYS[zoom] - 1));
    const bis = tage[tage.length - 1];
    const n = tage.length;
    const sichtbar = lanes.filter((l) => !versteckt.includes(l.id));
    const imBereich = (i: TimelineItem) => i.start <= bis && (i.end ?? i.start) >= from;
    const kaputt = brokenDependencies(items);
    const istKaputt = (id: string) => kaputt.some((k) => k.item.id === id);
    const nachId = new Map(items.map((i) => [i.id, i]));

    // Lage der Balken: x in %, y in px
    const zeilen: { lane: TimelineLane; items: TimelineItem[] }[] = sichtbar.map((l) => ({ lane: l, items: items.filter((i) => i.lane === l.id && imBereich(i)) }));
    const lage = new Map<string, { x0: number; x1: number; y: number }>();
    let y = 0;
    for (const z of zeilen) {
        z.items.forEach((i, k) => {
            const a = Math.max(0, daysBetween(from, i.start));
            const e = Math.min(n, daysBetween(from, i.end ?? i.start) + 1);
            lage.set(i.id, { x0: (a / n) * 100, x1: (e / n) * 100, y: y + k * ZEILE + ZEILE / 2 });
        });
        y += Math.max(1, z.items.length) * ZEILE;
    }
    const hoehe = y;
    const jetzt = daysBetween(from, today);

    // zuerst der sichtbare Text (Titel, Fortschritt) in derselben Reihenfolge (WCAG 2.5.3), dann der Rest
    const name = (i: TimelineItem) => {
        const teile = [i.title];
        if (i.progress !== undefined && i.kind !== 'meilenstein') teile.push(tr('{0} % erledigt', i.progress));
        teile.push(i.kind === 'meilenstein' ? tr('Meilenstein am {0}', formatDayLong(i.start)) : tr('{0} bis {1}', formatDayShort(i.start), formatDayShort(i.end ?? i.start)));
        if (i.dependsOn?.length) teile.push(tr('nach {0}', i.dependsOn.map((v) => nachId.get(v)?.title ?? v).join(', ')));
        if (istKaputt(i.id)) teile.push(tr('Warnung: beginnt vor dem Ende des Vorgängers'));
        return teile.join(', ');
    };

    return (
        <section data-edx="zeitstrahl" data-slot="planner-timeline" className={cn('space-y-3', className)} aria-label={typeof caption === 'string' ? caption : tr('Zeitstrahl')}>
            <div className="flex flex-wrap items-center gap-3">
                <h3 className="mr-auto text-base font-semibold">{caption}</h3>
                <ToggleGroup
                    label={tr('Zeitraum')}
                    value={zoom}
                    onChange={onZoomChange}
                    options={[
                        { value: 'woche', label: tr('Woche') },
                        { value: '2wochen', label: '2 Wochen' },
                        { value: 'monat', label: tr('Monat') },
                    ]}
                />
            </div>
            {filterable && lanes.length > 1 && (
                <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
                    <legend className="sr-only">{tr('Bahnen anzeigen')}</legend>
                    {lanes.map((l) => (
                        <Checkbox key={l.id} label={l.label} checked={!versteckt.includes(l.id)} onChange={(e) => setVersteckt(e.target.checked ? versteckt.filter((v) => v !== l.id) : [...versteckt, l.id])} />
                    ))}
                </fieldset>
            )}
            {kaputt.length > 0 && (
                <p className="flex items-start gap-2 rounded-md border border-warning bg-warning-soft px-3 py-2 text-sm text-foreground" role="status">
                    <WarningSymbol className="mt-0.5 size-4 shrink-0" />
                    <span>
                        <span className="font-medium">{tr('Abhängigkeit verletzt:')}</span> {kaputt.map((k) => tr('«{0}» beginnt vor dem Ende von «{1}»', k.item.title, k.before.title)).join('; ')}.
                    </span>
                </p>
            )}

            {/* breit: Raster */}
            <div className="hidden overflow-x-auto rounded-lg border border-border bg-card md:block">
                <div className="grid min-w-[44rem]" style={{ gridTemplateColumns: '10rem 1fr' }}>
                    <div className="border-b border-r border-border px-2 py-1 text-xs text-muted-foreground">
                        {MONTHS_DE[dateParts(from).m - 1]} {dateParts(from).y} {tr('· KW')} {isoWeek(from)}
                    </div>
                    <div className="grid border-b border-border" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} aria-hidden="true">
                        {tage.map((d) => (
                            <div key={d} className={cn('border-l border-border py-1 text-center text-2xs leading-tight', d === today ? 'font-bold text-foreground' : isWeekend(d) && 'text-muted-foreground')}>
                                {n <= 14 && <span className="block">{WEEKDAYS_SHORT_DE[weekday(d)]}</span>}
                                <span className="tabular-nums">{dateParts(d).d}</span>
                            </div>
                        ))}
                    </div>
                    <div className="border-r border-border">
                        {zeilen.map((z) => (
                            <div key={z.lane.id} className="flex items-start gap-2 border-b border-border px-2 py-2 text-sm font-medium last:border-b-0" style={{ height: Math.max(1, z.items.length) * ZEILE }}>
                                <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', VALUE_COLOR_CLASSES[z.lane.color ?? 'brand'].dot)} />
                                <span className="truncate">{z.lane.label}</span>
                            </div>
                        ))}
                    </div>
                    <div
                        className="relative"
                        style={{ height: hoehe }}
                    >
                        {/* Tageslinien und Bahnen */}
                        <div aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                            {tage.map((d) => (
                                <div key={d} className={cn('border-l border-border', isWeekend(d) && 'bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklab,var(--foreground)_6%,transparent)_5px_7px)]')} />
                            ))}
                        </div>
                        {zeilen.slice(0, -1).map((z, i) => (
                            <div key={z.lane.id} aria-hidden="true" className="absolute inset-x-0 border-b border-border" style={{ top: zeilen.slice(0, i + 1).reduce((s, q) => s + Math.max(1, q.items.length) * ZEILE, 0) }} />
                        ))}
                        {/* Abhängigkeiten */}
                        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-muted-foreground">
                            {items.flatMap((i) =>
                                (i.dependsOn ?? []).map((v) => {
                                    const a = lage.get(v);
                                    const b = lage.get(i.id);
                                    if (!a || !b) return null;
                                    const rot = istKaputt(i.id);
                                    const farbe = rot ? 'var(--warning)' : 'currentColor';
                                    return (
                                        <g key={`${v}-${i.id}`} stroke={farbe} strokeWidth={1.5} strokeDasharray={rot ? '4 3' : undefined}>
                                            <line x1={`${a.x1}%`} y1={a.y} x2={`${a.x1}%`} y2={b.y} />
                                            <line x1={`${a.x1}%`} y1={b.y} x2={`${b.x0}%`} y2={b.y} />
                                        </g>
                                    );
                                }),
                            )}
                        </svg>
                        {jetzt >= 0 && jetzt < n && <div aria-hidden="true" data-edx="zeitstrahl" data-slot="now-line" className="absolute inset-y-0 z-(--layer-raised) border-l-2 border-destructive" style={{ left: `${((jetzt + 0.5) / n) * 100}%` }} />}
                        {/* Balken */}
                        <ul aria-label={tr('Aufgaben und Meilensteine')}>
                            {zeilen.flatMap((z) =>
                                z.items.map((i) => {
                                    const l = lage.get(i.id)!;
                                    const c = VALUE_COLOR_CLASSES[z.lane.color ?? 'brand'];
                                    const warn = istKaputt(i.id);
                                    if (i.kind === 'meilenstein')
                                        return (
                                            <li key={i.id} className="absolute z-(--layer-raised) -translate-x-1/2 -translate-y-1/2" style={{ left: `${(l.x0 + l.x1) / 2}%`, top: l.y }}>
                                                <button type="button" aria-label={name(i)} title={name(i)} onClick={() => onItemSelect?.(i)} className="flex cursor-pointer items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-ring">
                                                    <DiamondSymbol className={cn('size-5 fill-current', warn ? 'text-warning' : 'text-primary-mark')} />
                                                    <span className="whitespace-nowrap rounded bg-card/90 px-1 text-xs font-medium">{i.title}</span>
                                                </button>
                                            </li>
                                        );
                                    return (
                                        <li key={i.id} className="absolute z-(--layer-raised)" style={{ left: `calc(${l.x0}% + 2px)`, width: `calc(${l.x1 - l.x0}% - 4px)`, top: l.y - 12 }}>
                                            <button
                                                type="button"
                                                aria-label={name(i)}
                                                title={name(i)}
                                                onClick={() => onItemSelect?.(i)}
                                                data-edx="zeitstrahl"
                                                data-slot="timeline-item"
                                                className={cn('relative block h-6 w-full cursor-pointer overflow-hidden rounded-md border text-left text-xs focus-visible:outline-2 focus-visible:outline-ring', c.badge, warn && 'border-2 border-dashed border-warning')}
                                            >
                                                {i.progress !== undefined && <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 opacity-30', c.dot)} style={{ width: `${i.progress}%` }} />}
                                                <span className="relative flex items-center gap-1 truncate px-1.5 leading-[1.4rem]">
                                                    {warn && <WarningSymbol className="size-3 shrink-0" />}
                                                    <span className="truncate font-medium">{i.title}</span>{' '}
                                                    {i.progress !== undefined && <span className="ml-auto shrink-0 tabular-nums">{i.progress} %</span>}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                }),
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            {/* schmal: Liste nach Datum */}
            <ol className="space-y-2 md:hidden" aria-label={tr('Aufgaben nach Datum')}>
                {items
                    .filter((i) => imBereich(i) && !versteckt.includes(i.lane))
                    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
                    .map((i) => {
                        const lane = lanes.find((l) => l.id === i.lane);
                        return (
                            <li key={i.id}>
                                <button type="button" onClick={() => onItemSelect?.(i)} className="grid w-full cursor-pointer gap-1 rounded-lg border border-border bg-card p-3 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                                    <span className="flex items-center gap-2 font-medium">
                                        {i.kind === 'meilenstein' ? <DiamondSymbol className="size-4 fill-current text-primary-mark" /> : <span aria-hidden="true" className={cn('size-2 rounded-full', VALUE_COLOR_CLASSES[lane?.color ?? 'brand'].dot)} />}
                                        {i.title}
                                        {istKaputt(i.id) && <span className="ml-auto text-xs font-normal text-foreground">{tr('⚠ Abhängigkeit')}</span>}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {lane?.label} · {i.kind === 'meilenstein' ? formatDayShort(i.start) : `${formatDayShort(i.start)} – ${formatDayShort(i.end ?? i.start)}`}
                                        {i.dependsOn?.length ? tr(' · nach {0}', i.dependsOn.map((v) => nachId.get(v)?.title ?? v).join(', ')) : ''}
                                    </span>
                                    {i.progress !== undefined && i.kind !== 'meilenstein' && (
                                        <span className="flex items-center gap-2 text-xs">
                                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                <span className="block h-full bg-primary-mark" style={{ width: `${i.progress}%` }} />
                                            </span>
                                            <span className="tabular-nums">{i.progress} %</span>
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
            </ol>
        </section>
    );
}

/* ---------------- Ressourcen und Kapazität ---------------- */

export type Resource = { id: string; name: string; kind: 'raum' | 'geraet' | 'person'; capacity: number; unit?: string };
export type ResourceBooking = { resource: string; date: IsoDate; amount: number; label?: string };

export const RESOURCE_KIND_LABELS: Record<Resource['kind'], string> = texts({ raum: 'Raum', geraet: 'Gerät', person: 'Person' });

/** Auslastung je Ressource und Tag (Summe der Buchungen). */
export function resourceLoad(bookings: ResourceBooking[], resource: string, date: IsoDate): number {
    return bookings.filter((b) => b.resource === resource && b.date === date).reduce((s, b) => s + b.amount, 0);
}

export type ResourcePlanProps = {
    resources: Resource[];
    bookings: ResourceBooking[];
    from: IsoDate;
    /** Anzahl Tage (Vorgabe 5: Montag bis Freitag) */
    days?: number;
    onCellSelect?: (resource: Resource, date: IsoDate) => void;
    caption: string;
    className?: string;
};

export function ResourcePlan({ resources, bookings, from, days = 5, onCellSelect, caption, className }: ResourcePlanProps) {
    useUiLanguage();
    const tage = eachDay(from, addDays(from, days - 1));
    return (
        <div data-edx="zeitstrahl" data-slot="resource-plan" className={cn('overflow-x-auto rounded-lg border border-border', className)}>
            <table className="w-full min-w-[36rem] border-collapse text-sm">
                <caption className="border-b border-border px-3 py-2 text-left font-semibold">{caption}</caption>
                <thead className="bg-muted/50">
                    <tr>
                        <th scope="col" className="px-3 py-2 text-left font-medium">
                            {tr('Ressource')}
                        </th>
                        {tage.map((d) => (
                            <th key={d} scope="col" className="px-2 py-2 text-center font-medium" abbr={formatDayLong(d)}>
                                {WEEKDAYS_SHORT_DE[weekday(d)]} {dateParts(d).d}.{dateParts(d).m}.
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {resources.map((r) => (
                        <tr key={r.id} className="border-t border-border">
                            <th scope="row" className="px-3 py-2 text-left font-medium">
                                {r.name}
                                <span className="block text-xs font-normal text-muted-foreground">
                                    {RESOURCE_KIND_LABELS[r.kind]} {tr('· Kapazität')} {r.capacity}
                                    {r.unit ? ` ${r.unit}` : ''}
                                </span>
                            </th>
                            {tage.map((d) => {
                                const last = resourceLoad(bookings, r.id, d);
                                const anteil = r.capacity ? last / r.capacity : 0;
                                const ueber = last > r.capacity;
                                const voll = !ueber && anteil >= 0.9;
                                const titel = bookings
                                    .filter((b) => b.resource === r.id && b.date === d)
                                    .map((b) => `${b.label ?? tr('Buchung')} (${b.amount})`)
                                    .join(', ');
                                const zustand = ueber ? tr('überbucht') : voll ? tr('fast voll') : undefined;
                                // zuerst der sichtbare Text (WCAG 2.5.3), dann ausgeschrieben
                                const name = `${r.name}, ${formatDayLong(d)}: ${[`${last}/${r.capacity}`, zustand, tr('{0} von {1} belegt', last, r.capacity)].filter(Boolean).join(', ')}${titel ? ` – ${titel}` : ''}`;
                                const inhalt = (
                                    <>
                                        <span className="block font-mono text-xs tabular-nums">
                                            {last}/{r.capacity}
                                        </span>{' '}
                                        <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                                            <span className={cn('block h-full', ueber ? 'bg-destructive' : voll ? 'bg-warning' : 'bg-primary-mark')} style={{ width: `${Math.min(100, anteil * 100)}%` }} />
                                        </span>
                                        {ueber && <span className="mt-0.5 block text-2xs font-medium text-destructive-foreground">{zustand}</span>}
                                        {voll && <span className="mt-0.5 block text-2xs text-muted-foreground">{zustand}</span>}
                                    </>
                                );
                                return (
                                    <td key={d} className={cn('px-2 py-1.5 text-center align-top', ueber && 'bg-destructive-soft', isWeekend(d) && 'bg-muted/40')} title={titel || tr('frei')}>
                                        {onCellSelect ? (
                                            <button
                                                type="button"
                                                aria-label={name}
                                                onClick={() => onCellSelect(r, d)}
                                                className="w-full cursor-pointer rounded p-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                                            >
                                                {inhalt}
                                            </button>
                                        ) : (
                                            inhalt
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
