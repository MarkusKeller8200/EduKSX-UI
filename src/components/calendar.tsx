import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import {
    MONTHS_DE,
    WEEKDAYS_DE,
    WEEKDAYS_SHORT_DE,
    addDays,
    addMonths,
    dateParts,
    daysBetween,
    eachDay,
    expandRecurrence,
    formatDayLong,
    formatTimeRange,
    isWeekend,
    isoDate,
    isoWeek,
    marksOn,
    minutesOf,
    monthWeeks,
    startOfWeek,
    todayIso,
    weekday,
    type DayMark,
    type IsoDate,
    type Recurrence,
} from '../lib/calendar';
import { SCHOOL_YEAR_CUTOFF_DEFAULT, formatSchoolYear, type SchoolYearCutoff } from '../lib/school-year';
import { VALUE_COLOR_CLASSES, type ValueColor } from './badge';
import { Button, IconButton } from './button';
import { ChevronLeftSymbol, ChevronRightSymbol, MapPinSymbol, RepeatSymbol } from './symbols';
import { ToggleGroup } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Kalenderansichten» (Planner, KONZEPT-BAUSTEINE 2.53, #150): Jahr (Schuljahr nach DS18), Monat, Woche und
 * Tag, dazu `MiniCalendar` und `Agenda`. Woche ab Montag mit Kalenderwoche (KW), Wochenende ruhiger, Ferien und
 * Feiertage mit Fläche **und** Text (WCAG 1.4.1). Die Daten (Termine, Ferien, Feiertage) liefert das Modul; das Paket
 * kennt keine kantonalen Feiertage. Tastatur im Monat und im Mini-Kalender wie in der Datumsauswahl (Pfeile, Bild
 * auf/ab, Pos1/Ende, Enter). Schmal (unter `md`) zeigt die Woche eine Liste statt des Rasters.
 */

export type CalendarEvent = {
    id: string;
    title: string;
    /** erster Tag (JJJJ-MM-TT) */
    date: IsoDate;
    /** letzter Tag bei mehrtägigen Terminen */
    endDate?: IsoDate;
    /** «HH:MM»; ohne Zeit ganztägig */
    start?: string;
    end?: string;
    /** Farbe aus dem Farbkonzept (z. B. je Kategorie, Einstellung des Moduls) */
    color?: ValueColor;
    location?: string;
    recurrence?: Recurrence | null;
    /** provisorisch: gestrichelter Rand und Text «provisorisch» */
    tentative?: boolean;
};

export type CalendarOccurrence = { event: CalendarEvent; date: IsoDate };

/** Alle Vorkommen im Bereich, Wiederholungen und mehrtägige Termine aufgelöst; je Tag ganztägige zuerst, dann nach Zeit. */
export function occurrencesBetween(events: CalendarEvent[], from: IsoDate, to: IsoDate): CalendarOccurrence[] {
    const out: CalendarOccurrence[] = [];
    for (const ev of events) {
        const dauer = ev.endDate ? Math.max(0, daysBetween(ev.date, ev.endDate)) : 0;
        for (const s of expandRecurrence(ev.date, ev.recurrence, addDays(from, -dauer), to)) {
            for (let i = 0; i <= dauer; i++) {
                const d = addDays(s, i);
                if (d >= from && d <= to) out.push({ event: ev, date: d });
            }
        }
    }
    return out.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : (a.event.start ?? '') < (b.event.start ?? '') ? -1 : (a.event.start ?? '') > (b.event.start ?? '') ? 1 : 0));
}

const farbe = (c?: ValueColor) => VALUE_COLOR_CLASSES[c ?? 'brand'] ?? VALUE_COLOR_CLASSES.brand;

const MARK_CLASSES: Record<DayMark['kind'], string> = {
    ferien: 'bg-info-soft',
    feiertag: 'bg-destructive-soft',
    schulfrei: 'bg-warning-soft',
};
const MARK_LABEL: Record<DayMark['kind'], string> = texts({ ferien: 'Ferien', feiertag: 'Feiertag', schulfrei: 'Schulfrei' });

/** Legende für Ferien, Feiertage und schulfreie Tage (gehört unter jede Kalenderansicht mit Markierungen). */
export function CalendarLegend({ kinds = ['ferien', 'feiertag', 'schulfrei'], className }: { kinds?: DayMark['kind'][]; className?: string }) {
    useUiLanguage();
    return (
        <ul data-edx="kalender" className={cn('flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground', className)} aria-label={tr('Legende')}>
            {kinds.map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={cn('inline-block size-3 rounded-sm border border-border', MARK_CLASSES[k])} />
                    {MARK_LABEL[k]}
                </li>
            ))}
            <li className="flex items-center gap-1.5">
                <span aria-hidden="true" className="inline-block size-3 rounded-sm border border-border bg-muted" />
                {tr('Wochenende')}
            </li>
        </ul>
    );
}

/** Tastatur im Tagesraster: neues Datum oder `null`. */
function rasterTaste(e: KeyboardEvent, d: IsoDate): IsoDate | null {
    const z: Record<string, () => IsoDate> = {
        ArrowLeft: () => addDays(d, -1),
        ArrowRight: () => addDays(d, 1),
        ArrowUp: () => addDays(d, -7),
        ArrowDown: () => addDays(d, 7),
        PageUp: () => addMonths(d, e.shiftKey ? -12 : -1),
        PageDown: () => addMonths(d, e.shiftKey ? 12 : 1),
        Home: () => addDays(d, -weekday(d)),
        End: () => addDays(d, 6 - weekday(d)),
    };
    if (!z[e.key]) return null;
    e.preventDefault();
    return z[e.key]();
}

function tagesName(d: IsoDate, marks: DayMark[], anzahl: number) {
    const teile = [formatDayLong(d)];
    for (const m of marksOn(d, marks)) teile.push(`${MARK_LABEL[m.kind]}: ${m.label}`);
    if (anzahl) teile.push(anzahl === 1 ? '1 Termin' : tr('{0} Termine', anzahl));
    return teile.join(', ');
}

/* ---------------- Mini-Kalender ---------------- */

export type MiniCalendarProps = {
    /** gewählter Tag */
    value: IsoDate;
    onChange: (d: IsoDate) => void;
    /** Tage mit Terminen bekommen einen Punkt */
    eventDays?: IsoDate[];
    marks?: DayMark[];
    /** Kalenderwochen links zeigen */
    showWeeks?: boolean;
    today?: IsoDate;
    className?: string;
};

/** Kleiner Monatskalender zum Springen (Seitenleiste des Kalenders, Termin-Dialog). */
export function MiniCalendar({ value, onChange, eventDays = [], marks = [], showWeeks = true, today = todayIso(), className }: MiniCalendarProps) {
    useUiLanguage();
    const titelId = useId();
    const raster = useRef<HTMLTableElement>(null);
    const fokusSetzen = useRef(false);
    const { y, m } = dateParts(value);
    const mitTermin = new Set(eventDays);
    useEffect(() => {
        if (fokusSetzen.current) raster.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
        fokusSetzen.current = false;
    }, [value]);
    const gehe = (d: IsoDate) => {
        fokusSetzen.current = true;
        onChange(d);
    };
    return (
        <div data-edx="kalender" data-slot="mini-calendar" className={cn('w-fit rounded-lg border border-border bg-card p-3 text-card-foreground', className)}>
            <div className="mb-2 flex items-center justify-between gap-2">
                <IconButton label={tr('Vorheriger Monat')} icon={<ChevronLeftSymbol />} size="icon-sm" onClick={() => onChange(addMonths(value, -1))} />
                <h3 id={titelId} aria-live="polite" className="text-sm font-semibold">
                    {MONTHS_DE[m - 1]} {y}
                </h3>
                <IconButton label={tr('Nächster Monat')} icon={<ChevronRightSymbol />} size="icon-sm" onClick={() => onChange(addMonths(value, 1))} />
            </div>
            <table ref={raster} role="grid" aria-labelledby={titelId} className="border-collapse text-center text-sm">
                <thead>
                    <tr>
                        {showWeeks && (
                            <th scope="col" abbr={tr('Kalenderwoche')} className="pb-1 pr-1 text-2xs font-medium text-muted-foreground">
                                {tr('KW')}
                            </th>
                        )}
                        {WEEKDAYS_SHORT_DE.map((w, i) => (
                            <th key={w} scope="col" abbr={WEEKDAYS_DE[i]} className="pb-1 text-xs font-medium text-muted-foreground">
                                {w}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {monthWeeks(y, m).map((reihe) => (
                        <tr key={reihe[0]}>
                            {showWeeks && (
                                <th scope="row" className="pr-1 text-2xs font-normal tabular-nums text-muted-foreground">
                                    {isoWeek(reihe[0])}
                                </th>
                            )}
                            {reihe.map((d) => {
                                const t = dateParts(d);
                                const mk = marksOn(d, marks)[0];
                                const gewaehlt = d === value;
                                return (
                                    <td key={d} role="gridcell" aria-selected={gewaehlt || undefined} className="p-0.5">
                                        <button
                                            type="button"
                                            tabIndex={gewaehlt ? 0 : -1}
                                            aria-label={tagesName(d, marks, mitTermin.has(d) ? 1 : 0).replace(/1 Termin$/, tr('mit Terminen'))}
                                            aria-current={d === today ? 'date' : undefined}
                                            onClick={() => gehe(d)}
                                            onKeyDown={(e) => {
                                                const n = rasterTaste(e, d);
                                                if (n) gehe(n);
                                            }}
                                            className={cn(
                                                'relative size-8 cursor-pointer rounded-md tabular-nums hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                                                t.m !== m && 'text-muted-foreground',
                                                isWeekend(d) && !mk && 'text-muted-foreground',
                                                mk && MARK_CLASSES[mk.kind],
                                                d === today && 'font-semibold underline underline-offset-4',
                                                gewaehlt && 'bg-primary text-primary-foreground hover:bg-primary',
                                            )}
                                        >
                                            {t.d}
                                            {mitTermin.has(d) && <span aria-hidden="true" className={cn('absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full', gewaehlt ? 'bg-primary-foreground' : 'bg-primary-mark')} />}
                                        </button>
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

/* ---------------- Termin-Chip ---------------- */

function TerminChip({ occ, onSelect, kompakt }: { occ: CalendarOccurrence; onSelect?: (o: CalendarOccurrence) => void; kompakt?: boolean }) {
    useUiLanguage();
    const ev = occ.event;
    const c = farbe(ev.color);
    const zeit = ev.start ? `${ev.start} ` : '';
    // Beginnt mit dem sichtbaren Text «HH:MM Titel» (WCAG 2.5.3)
    const name = `${zeit}${ev.title}, ${ev.start ? (ev.end ? tr('bis {0}', ev.end) : tr('ohne Ende')) : tr('ganztägig')}${ev.location ? `, ${ev.location}` : ''}${ev.tentative ? tr(', provisorisch') : ''}`;
    return (
        <button
            type="button"
            tabIndex={kompakt ? -1 : 0}
            aria-label={name}
            title={name}
            data-edx="kalender"
            data-slot="calendar-event"
            onClick={() => onSelect?.(occ)}
            className={cn('block w-full cursor-pointer truncate rounded border px-1.5 py-0.5 text-left text-xs hover:brightness-95 focus-visible:outline-2 focus-visible:outline-ring', c.badge, ev.tentative && 'border-dashed')}
        >
            {zeit && <span className="font-mono tabular-nums">{zeit}</span>}
            {ev.title}
        </button>
    );
}

/* ---------------- Agenda ---------------- */

export type AgendaProps = {
    events: CalendarEvent[];
    from: IsoDate;
    /** Anzahl Tage ab `from` (Vorgabe 14) */
    days?: number;
    marks?: DayMark[];
    onEventSelect?: (o: CalendarOccurrence) => void;
    /** Überschriftenebene der Tage (Vorgabe 3) */
    level?: 2 | 3 | 4;
    emptyText?: ReactNode;
    className?: string;
};

/** Terminliste nach Tagen, auch die Ansicht «Woche» auf dem Handy. Leere Tage fallen weg (ausser Feiertage und schulfreie Tage), Ferien stehen als Text dabei. */
export function Agenda({ events, from, days = 14, marks = [], onEventSelect, level = 3, emptyText = tr('Keine Termine in diesem Zeitraum.'), className }: AgendaProps) {
    useUiLanguage();
    const bis = addDays(from, days - 1);
    const occ = occurrencesBetween(events, from, bis);
    // Tage mit Terminen, dazu Feiertage und schulfreie Tage (Ferien nur als Hinweis am Tag)
    const tage = eachDay(from, bis).filter((d) => occ.some((o) => o.date === d) || marksOn(d, marks).some((m) => m.kind !== 'ferien'));
    const H = `h${level}` as 'h3';
    if (!tage.length)
        return (
            <p data-edx="kalender" data-slot="agenda" className={cn('rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground', className)}>
                {emptyText}
            </p>
        );
    return (
        <div data-edx="kalender" data-slot="agenda" className={cn('space-y-4', className)}>
            {tage.map((d) => (
                <section key={d} aria-label={formatDayLong(d)}>
                    <H className="mb-1.5 flex flex-wrap items-baseline gap-2 text-sm font-semibold">
                        {formatDayLong(d, false)}
                        {d === todayIso() && <span className="rounded bg-primary px-1.5 text-xs font-semibold text-primary-foreground">{tr('heute')}</span>}
                        {marksOn(d, marks).map((mk) => (
                            <span key={mk.label} className={cn('rounded px-1.5 text-xs font-normal text-foreground', MARK_CLASSES[mk.kind])}>
                                {MARK_LABEL[mk.kind]}: {mk.label}
                            </span>
                        ))}
                    </H>
                    {!occ.some((o) => o.date === d) && <p className="text-sm text-muted-foreground">{tr('Keine Termine.')}</p>}
                    <ul className="divide-y divide-border rounded-lg border border-border bg-card empty:hidden">
                        {occ
                            .filter((o) => o.date === d)
                            .map((o) => (
                                <li key={`${o.event.id}-${d}`}>
                                    <button
                                        type="button"
                                        onClick={() => onEventSelect?.(o)}
                                        className="grid w-full cursor-pointer grid-cols-[6.5rem_1fr] items-start gap-3 px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                    >
                                        <span className="font-mono text-xs tabular-nums text-muted-foreground">{formatTimeRange(o.event.start, o.event.end)}</span>
                                        <span className="min-w-0">
                                            <span className="flex items-center gap-2 font-medium">
                                                <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', farbe(o.event.color).dot)} />
                                                <span className="truncate">{o.event.title}</span>
                                                {o.event.recurrence && <RepeatSymbol className="size-3.5 shrink-0 text-muted-foreground" aria-label={tr('wiederholt sich')} />}
                                                {o.event.tentative && <span className="text-xs font-normal text-muted-foreground">{tr('provisorisch')}</span>}
                                            </span>
                                            {o.event.location && (
                                                <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                                    <MapPinSymbol className="size-3" /> {o.event.location}
                                                </span>
                                            )}
                                        </span>
                                    </button>
                                </li>
                            ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}

/* ---------------- Kalender mit Ansichten ---------------- */

export type CalendarViewMode = 'jahr' | 'monat' | 'woche' | 'tag';

export const CALENDAR_VIEW_LABELS: Record<CalendarViewMode, string> = texts({ jahr: 'Jahr', monat: 'Monat', woche: 'Woche', tag: 'Tag' });

export type CalendarViewProps = {
    view: CalendarViewMode;
    onViewChange: (v: CalendarViewMode) => void;
    /** Tag im Fokus (bestimmt Monat, Woche, Tag, Schuljahr) */
    date: IsoDate;
    onDateChange: (d: IsoDate) => void;
    events: CalendarEvent[];
    marks?: DayMark[];
    onEventSelect?: (o: CalendarOccurrence) => void;
    /** Jahresansicht als Schuljahr (Vorgabe, DS18) oder Kalenderjahr */
    yearMode?: 'schuljahr' | 'kalenderjahr';
    /** Stichtag des Schuljahrs (Einstellung des Moduls, Vorgabe 1. August) */
    cutoff?: SchoolYearCutoff;
    /** sichtbare Stunden im Raster von Woche und Tag (Vorgabe 7–18 Uhr) */
    hours?: [number, number];
    /** zusätzliche Knöpfe rechts in der Leiste (z. B. «Neuer Termin») */
    actions?: ReactNode;
    today?: IsoDate;
    /** Uhrzeit der Jetzt-Linie «HH:MM» (Vorgabe: aktuelle Zeit; für Bildvergleiche fest) */
    nowTime?: string;
    className?: string;
};

function schuljahrStart(d: IsoDate, cutoff: SchoolYearCutoff): number {
    const { y, m, d: t } = dateParts(d);
    return m > cutoff.month || (m === cutoff.month && t >= cutoff.day) ? y : y - 1;
}

export function CalendarView({
    view,
    onViewChange,
    date,
    onDateChange,
    events,
    marks = [],
    onEventSelect,
    yearMode = 'schuljahr',
    cutoff = SCHOOL_YEAR_CUTOFF_DEFAULT,
    hours = [7, 18],
    actions,
    today = todayIso(),
    nowTime,
    className,
}: CalendarViewProps) {
    useUiLanguage();
    const titelId = useId();
    const { y, m } = dateParts(date);
    const sj = schuljahrStart(date, cutoff);
    const wochenStart = startOfWeek(date);
    const titel =
        view === 'jahr'
            ? yearMode === 'schuljahr'
                ? formatSchoolYear(sj, 'lang')
                : String(y)
            : view === 'monat'
              ? `${MONTHS_DE[m - 1]} ${y}`
              : view === 'woche'
                ? tr('KW {0} · {1}. {2} – {3}. {4} {5}', isoWeek(date), dateParts(wochenStart).d, MONTHS_DE[dateParts(wochenStart).m - 1], dateParts(addDays(wochenStart, 6)).d, MONTHS_DE[dateParts(addDays(wochenStart, 6)).m - 1], dateParts(addDays(wochenStart, 6)).y)
                : formatDayLong(date);
    const schritt = (n: number) => onDateChange(view === 'jahr' ? addMonths(date, 12 * n) : view === 'monat' ? addMonths(date, n) : addDays(date, view === 'woche' ? 7 * n : n));
    const zeitraum = { jahr: tr('Jahr'), monat: tr('Monat'), woche: tr('Woche'), tag: tr('Tag') }[view];

    return (
        <section data-edx="kalender" data-slot="calendar" data-view={view} aria-labelledby={titelId} className={cn('space-y-3', className)}>
            <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onDateChange(today)}>
                    {tr('Heute')}
                </Button>
                <IconButton label={`${view === 'woche' ? tr('Vorherige') : view === 'jahr' ? tr('Vorheriges') : tr('Vorheriger')} ${zeitraum}`} icon={<ChevronLeftSymbol />} size="icon-sm" onClick={() => schritt(-1)} />
                <IconButton label={`${view === 'woche' ? tr('Nächste') : view === 'jahr' ? tr('Nächstes') : tr('Nächster')} ${zeitraum}`} icon={<ChevronRightSymbol />} size="icon-sm" onClick={() => schritt(1)} />
                <h2 id={titelId} aria-live="polite" className="mr-auto text-base font-semibold">
                    {titel}
                </h2>
                <ToggleGroup
                    label={tr('Ansicht des Kalenders')}
                    value={view}
                    onChange={onViewChange}
                    options={(Object.keys(CALENDAR_VIEW_LABELS) as CalendarViewMode[]).map((v) => ({ value: v, label: CALENDAR_VIEW_LABELS[v] }))}
                />
                {actions}
            </div>
            {view === 'jahr' && (
                <Jahresansicht
                    start={yearMode === 'schuljahr' ? isoDate(sj, cutoff.month, 1) : isoDate(y, 1, 1)}
                    events={events}
                    marks={marks}
                    today={today}
                    onMonth={(d) => {
                        onDateChange(d);
                        onViewChange('monat');
                    }}
                />
            )}
            {view === 'monat' && (
                <Monatsansicht
                    date={date}
                    events={events}
                    marks={marks}
                    today={today}
                    titelId={titelId}
                    onDateChange={onDateChange}
                    onEventSelect={onEventSelect}
                    onDay={(d) => {
                        onDateChange(d);
                        onViewChange('tag');
                    }}
                />
            )}
            {view === 'woche' && (
                <>
                    <Zeitraster tage={eachDay(wochenStart, addDays(wochenStart, 6))} events={events} marks={marks} hours={hours} today={today} nowTime={nowTime} onEventSelect={onEventSelect} className="hidden md:grid" onDay={(d) => {
                        onDateChange(d);
                        onViewChange('tag');
                    }} />
                    <Agenda events={events} from={wochenStart} days={7} marks={marks} onEventSelect={onEventSelect} className="md:hidden" emptyText={tr('Keine Termine in dieser Woche.')} />
                </>
            )}
            {view === 'tag' && <Zeitraster tage={[date]} events={events} marks={marks} hours={hours} today={today} nowTime={nowTime} onEventSelect={onEventSelect} />}
            {marks.length > 0 && <CalendarLegend />}
        </section>
    );
}

function Monatsansicht({
    date,
    events,
    marks,
    today,
    titelId,
    onDateChange,
    onEventSelect,
    onDay,
}: {
    date: IsoDate;
    events: CalendarEvent[];
    marks: DayMark[];
    today: IsoDate;
    titelId: string;
    onDateChange: (d: IsoDate) => void;
    onEventSelect?: (o: CalendarOccurrence) => void;
    onDay: (d: IsoDate) => void;
}) {
    useUiLanguage();
    const raster = useRef<HTMLTableElement>(null);
    const fokusSetzen = useRef(false);
    const { y, m } = dateParts(date);
    const wochen = monthWeeks(y, m);
    const occ = occurrencesBetween(events, wochen[0][0], wochen[wochen.length - 1][6]);
    useEffect(() => {
        if (fokusSetzen.current) raster.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
        fokusSetzen.current = false;
    }, [date]);
    const MAX = 3;
    return (
        <div className="overflow-x-auto">
            <table ref={raster} role="grid" aria-labelledby={titelId} className="w-full min-w-[42rem] table-fixed border-collapse text-sm">
                <thead>
                    <tr>
                        <th scope="col" abbr={tr('Kalenderwoche')} className="w-10 pb-1 text-xs font-medium text-muted-foreground">
                            {tr('KW')}
                        </th>
                        {WEEKDAYS_SHORT_DE.map((w, i) => (
                            <th key={w} scope="col" abbr={WEEKDAYS_DE[i]} className="pb-1 text-xs font-medium text-muted-foreground">
                                {w}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {wochen.map((reihe) => (
                        <tr key={reihe[0]}>
                            <th scope="row" className="align-top text-xs font-normal tabular-nums text-muted-foreground">
                                {isoWeek(reihe[0])}
                            </th>
                            {reihe.map((d) => {
                                const t = dateParts(d);
                                const heute = occ.filter((o) => o.date === d);
                                const mk = marksOn(d, marks);
                                return (
                                    <td
                                        key={d}
                                        role="gridcell"
                                        aria-selected={d === date || undefined}
                                        className={cn('h-24 border border-border p-1 align-top', mk[0] ? MARK_CLASSES[mk[0].kind] : isWeekend(d) && 'bg-muted/60', t.m !== m && 'text-muted-foreground')}
                                    >
                                        <div className="flex items-start justify-between gap-1">
                                            <button
                                                type="button"
                                                tabIndex={d === date ? 0 : -1}
                                                aria-label={tagesName(d, marks, heute.length)}
                                                aria-current={d === today ? 'date' : undefined}
                                                onClick={() => onDay(d)}
                                                onKeyDown={(e) => {
                                                    const n = rasterTaste(e, d);
                                                    if (n) {
                                                        fokusSetzen.current = true;
                                                        onDateChange(n);
                                                    }
                                                }}
                                                className={cn(
                                                    'grid size-7 cursor-pointer place-items-center rounded-full text-xs tabular-nums hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
                                                    d === today && 'bg-primary font-semibold text-primary-foreground hover:bg-primary',
                                                    d === date && d !== today && 'ring-2 ring-ring',
                                                )}
                                            >
                                                {t.d}
                                            </button>
                                            {mk[0] && <span className="truncate pt-1 text-2xs leading-tight text-foreground">{mk[0].label}</span>}
                                        </div>
                                        <div className="mt-1 space-y-0.5">
                                            {heute.slice(0, MAX).map((o) => (
                                                <TerminChip key={o.event.id} occ={o} onSelect={onEventSelect} kompakt />
                                            ))}
                                            {heute.length > MAX && <p className="px-1 text-2xs text-muted-foreground">+{heute.length - MAX} {tr('weitere')}</p>}
                                        </div>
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

function Zeitraster({
    tage,
    events,
    marks,
    hours,
    today,
    nowTime,
    onEventSelect,
    onDay,
    className,
}: {
    tage: IsoDate[];
    events: CalendarEvent[];
    marks: DayMark[];
    hours: [number, number];
    today: IsoDate;
    nowTime?: string;
    onEventSelect?: (o: CalendarOccurrence) => void;
    onDay?: (d: IsoDate) => void;
    className?: string;
}) {
    useUiLanguage();
    const [h0, h1] = hours;
    const PX = 48; // Höhe einer Stunde
    const occ = occurrencesBetween(events, tage[0], tage[tage.length - 1]);
    const stunden = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
    const spalten = `3.5rem repeat(${tage.length}, minmax(0, 1fr))`;
    return (
        <div data-edx="kalender" data-slot="calendar-time-grid" className={cn('grid overflow-x-auto rounded-lg border border-border bg-card', className)} style={{ gridTemplateColumns: spalten }}>
            <div className="border-b border-border" />
            {tage.map((d) => {
                const mk = marksOn(d, marks)[0];
                const inhalt = (
                    <>
                        <span className="text-xs text-muted-foreground">{WEEKDAYS_SHORT_DE[weekday(d)]}</span>{' '}
                        <span className={cn('tabular-nums', d === today && 'rounded-full bg-primary px-1.5 font-semibold text-primary-foreground')}>{dateParts(d).d}.</span>
                    </>
                );
                return (
                    <div key={d} className={cn('border-b border-l border-border px-2 py-1.5 text-center text-sm', mk ? MARK_CLASSES[mk.kind] : isWeekend(d) && 'bg-muted/60')}>
                        {onDay ? (
                            <button type="button" onClick={() => onDay(d)} className="cursor-pointer rounded px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                                {inhalt}
                                {' '}
                                <span className="sr-only">{tr('{0} {1}, Tag öffnen', MONTHS_DE[dateParts(d).m - 1], dateParts(d).y)}</span>
                            </button>
                        ) : (
                            <span>{inhalt}</span>
                        )}
                        {mk && <span className="block truncate text-2xs text-foreground">{mk.label}</span>}
                    </div>
                );
            })}
            {/* ganztägig */}
            <div className="border-b border-border px-1 py-1 text-right text-2xs text-muted-foreground">{tr('ganzt.')}</div>
            {tage.map((d) => (
                <div key={d} className="min-h-7 space-y-0.5 border-b border-l border-border p-0.5">
                    {occ
                        .filter((o) => o.date === d && !o.event.start)
                        .map((o) => (
                            <TerminChip key={o.event.id} occ={o} onSelect={onEventSelect} />
                        ))}
                </div>
            ))}
            {/* Stunden */}
            <div className="relative" style={{ height: stunden.length * PX }}>
                {stunden.map((h, i) => (
                    <span key={h} className="absolute right-1 -translate-y-1/2 font-mono text-2xs tabular-nums text-muted-foreground" style={{ top: i * PX }}>
                        {i > 0 ? `${String(h).padStart(2, '0')}:00` : ''}
                    </span>
                ))}
            </div>
            {tage.map((d) => {
                const tag = occ.filter((o) => o.date === d && o.event.start);
                // Überschneidungen: Spuren nebeneinander
                const enden: number[] = [];
                const spur = tag.map((o) => {
                    const s = minutesOf(o.event.start!);
                    let i = enden.findIndex((e) => e <= s);
                    if (i < 0) i = enden.push(0) - 1;
                    enden[i] = o.event.end ? minutesOf(o.event.end) : s + 30;
                    return i;
                });
                const spuren = Math.max(1, enden.length);
                return (
                    <div
                        key={d}
                        className={cn('relative border-l border-border', isWeekend(d) && 'bg-muted/40')}
                        style={{ height: stunden.length * PX, backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${PX - 1}px, var(--border) ${PX - 1}px, var(--border) ${PX}px)` }}
                    >
                        {d === today && <JetztLinie h0={h0} h1={h1} px={PX} time={nowTime} />}
                        {tag.map((o, i) => {
                            const s = Math.max(minutesOf(o.event.start!), h0 * 60);
                            const e = Math.min(o.event.end ? minutesOf(o.event.end) : s + 30, h1 * 60);
                            if (e <= h0 * 60 || s >= h1 * 60) return null;
                            const c = farbe(o.event.color);
                            return (
                                <button
                                    key={o.event.id}
                                    type="button"
                                    data-edx="kalender"
                                    data-slot="calendar-event"
                                    onClick={() => onEventSelect?.(o)}
                                    className={cn('absolute cursor-pointer overflow-hidden rounded-md border px-1.5 py-0.5 text-left text-xs hover:brightness-95 focus-visible:z-(--layer-raised) focus-visible:outline-2 focus-visible:outline-ring', c.badge, o.event.tentative && 'border-dashed')}
                                    style={{ top: ((s - h0 * 60) / 60) * PX + 1, height: Math.max(20, ((e - s) / 60) * PX - 2), left: `calc(${(spur[i] / spuren) * 100}% + 2px)`, width: `calc(${100 / spuren}% - 4px)` }}
                                >
                                    <span className="block truncate font-medium">{o.event.title}</span>
                                    {' '}
                                    <span className="block truncate font-mono tabular-nums opacity-90">{formatTimeRange(o.event.start, o.event.end)}</span>
                                    <span className="sr-only">{`, ${formatDayLong(d)}${o.event.location ? `, ${o.event.location}` : ''}${o.event.tentative ? tr(', provisorisch') : ''}`}</span>
                                </button>
                            );
                        })}
                    </div>
                );
            })}
        </div>
    );
}

function JetztLinie({ h0, h1, px, time }: { h0: number; h1: number; px: number; time?: string }) {
    const jetzt = new Date();
    const min = time ? minutesOf(time) : jetzt.getHours() * 60 + jetzt.getMinutes();
    if (min < h0 * 60 || min > h1 * 60) return null;
    return <div aria-hidden="true" data-edx="kalender" data-slot="now-line" className="pointer-events-none absolute inset-x-0 z-(--layer-raised) border-t-2 border-destructive" style={{ top: ((min - h0 * 60) / 60) * px }} />;
}

function Jahresansicht({ start, events, marks, today, onMonth }: { start: IsoDate; events: CalendarEvent[]; marks: DayMark[]; today: IsoDate; onMonth: (d: IsoDate) => void }) {
    useUiLanguage();
    const ende = addDays(addMonths(start, 12), -1);
    const tageMitTermin = new Set(occurrencesBetween(events, start, ende).map((o) => o.date));
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => addMonths(start, i)).map((ms) => {
                const { y, m } = dateParts(ms);
                return (
                    <div key={ms} className="rounded-lg border border-border bg-card p-2">
                        <h3 className="mb-1 text-sm font-semibold">
                            <button type="button" onClick={() => onMonth(ms)} className="cursor-pointer rounded px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring" aria-label={tr('{0} {1} öffnen', MONTHS_DE[m - 1], y)}>
                                {MONTHS_DE[m - 1]} {y}
                            </button>
                        </h3>
                        <table className="w-full table-fixed border-collapse text-center text-2xs">
                            <thead>
                                <tr>
                                    {WEEKDAYS_SHORT_DE.map((w, i) => (
                                        <th key={w} scope="col" abbr={WEEKDAYS_DE[i]} className="font-medium text-muted-foreground">
                                            {w.charAt(0)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {monthWeeks(y, m).map((reihe) => (
                                    <tr key={reihe[0]}>
                                        {reihe.map((d) => {
                                            if (dateParts(d).m !== m) return <td key={d} />;
                                            const mk = marksOn(d, marks)[0];
                                            return (
                                                <td
                                                    key={d}
                                                    title={tagesName(d, marks, tageMitTermin.has(d) ? 1 : 0).replace(/1 Termin$/, tr('mit Terminen'))}
                                                    className={cn('h-5 tabular-nums', mk ? MARK_CLASSES[mk.kind] : isWeekend(d) && 'bg-muted/60 text-muted-foreground', tageMitTermin.has(d) && 'font-semibold')}
                                                >
                                                    {d === today ? <span className="inline-block min-w-4 rounded bg-primary px-0.5 font-bold text-primary-foreground">{dateParts(d).d}<span className="sr-only"> {tr('(heute)')}</span></span> : dateParts(d).d}
                                                    {tageMitTermin.has(d) && <span className="sr-only"> {tr('(Termine)')}</span>}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <ul className="mt-1 space-y-0.5 text-2xs text-muted-foreground">
                            {marks
                                .filter((mk) => {
                                    const e = mk.end ?? mk.start;
                                    const ms0 = isoDate(y, m, 1);
                                    const ms1 = addDays(addMonths(ms0, 1), -1);
                                    return mk.start <= ms1 && e >= ms0 && mk.start >= ms0;
                                })
                                .map((mk) => (
                                    <li key={mk.label + mk.start}>
                                        <span className="text-foreground">{mk.label}</span> {tr('ab')} {dateParts(mk.start).d}.{dateParts(mk.start).m}.
                                    </li>
                                ))}
                        </ul>
                    </div>
                );
            })}
        </div>
    );
}
