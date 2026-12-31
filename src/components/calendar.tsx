import { useEffect, useId, useRef, useState, type DragEvent, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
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
    timeOf,
    todayIso,
    weekday,
    type DayMark,
    type IsoDate,
    type Recurrence,
} from '../lib/calendar';
import { SCHOOL_YEAR_CUTOFF_DEFAULT, formatSchoolYear, type SchoolYearCutoff } from '../lib/school-year';
import { VALUE_COLOR_CLASSES, type ValueColor } from './badge';
import { Button, IconButton } from './button';
import { ChevronLeftSymbol, ChevronRightSymbol, MapPinSymbol, PlusSymbol, RepeatSymbol } from './symbols';
import { ToggleGroup } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Kalenderansichten» (Planner, KONZEPT-BAUSTEINE 2.53, #150): Jahr (Schuljahr nach DS18), Monat, Woche und
 * Tag, dazu `MiniCalendar` und `Agenda`. Woche ab Montag mit Kalenderwoche (KW), Wochenende ruhiger, Ferien und
 * Feiertage mit Fläche **und** Text (WCAG 1.4.1). Die Daten (Termine, Ferien, Feiertage) liefert das Modul; das Paket
 * kennt keine kantonalen Feiertage. Tastatur im Monat und im Mini-Kalender wie in der Datumsauswahl (Pfeile, Bild
 * auf/ab, Pos1/Ende, Enter). Schmal (unter `md`) zeigt die Woche eine Liste statt des Rasters.
 * Planen in Woche und Tag (#451): freie Stelle wählen, Termine ziehen, belegte Zeiten. Ziehen ist nur eine Abkürzung, derselbe Weg
 * führt über «+» am Tag und das Formular des Termins (WCAG 2.5.7).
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
    /** Kategorie aus `categories` (Farbe, Symbol, Name); `color` am Termin geht vor (#452) */
    category?: string;
    /** In Woche und Tag verschiebbar (mit `onEventMove`); gilt nur für Termine mit Zeit an einem Tag (#451) */
    draggable?: boolean;
};

/** Art eines Termins mit Farbe, Symbol und Namen (#452). Die Reihenfolge der Liste ist die Wichtigkeit: Die erste bestimmt in der Jahresansicht die Farbe des Tages. */
export type CalendarCategory = { id: string; label: string; color: ValueColor; icon?: ReactNode };

/** Belegte Zeit ohne Angabe des Grunds (#451) */
export type CalendarBusy = { date: IsoDate; start: string; end: string };

/** Gewählte freie Stelle; ohne `start` über «+» am Tag, das Formular fragt dann nach der Zeit */
export type CalendarSlot = { date: IsoDate; start?: string };

/** Neue Zeit nach dem Ziehen; `from` ist der bisherige Tag (bei Wiederholungen das gezogene Vorkommen) */
export type CalendarMove = { event: CalendarEvent; from: IsoDate; date: IsoDate; start: string; end: string };

/** Eintrag, der von ausserhalb in den Kalender gezogen wurde */
export type CalendarDrop = { id: string; date: IsoDate; start: string; end: string };

type Zug = { quelle: string; occ?: CalendarOccurrence; id: string; title: string; dauer: number; griff: number };
// Während des Ziehens gibt der Browser die Daten nicht heraus, die Vorschau braucht aber Titel und Dauer
let zug: Zug | null = null;

/** Eigenschaften für einen Eintrag ausserhalb, der sich in die Woche ziehen lässt, z. B. ein offenes Gespräch: `<li {...calendarDragProps({ id, title, minutes: 45 })}>`. */
export function calendarDragProps({ id, title, minutes = 30 }: { id: string; title: string; minutes?: number }) {
    return {
        draggable: true,
        onDragStart: (e: DragEvent<HTMLElement>) => {
            e.dataTransfer.setData('text/plain', title);
            e.dataTransfer.effectAllowed = 'move';
            zug = { quelle: '', id, title, dauer: minutes, griff: 0 };
        },
        onDragEnd: () => {
            zug = null;
        },
    } as const;
}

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

const kategorieVon = (ev: CalendarEvent, categories: CalendarCategory[]) => (ev.category === undefined ? undefined : categories.find((k) => k.id === ev.category));
const terminFarbe = (ev: CalendarEvent, categories: CalendarCategory[]) => farbe(ev.color ?? kategorieVon(ev, categories)?.color);

function KategorieSymbol({ kategorie, className }: { kategorie?: CalendarCategory; className?: string }) {
    if (!kategorie?.icon) return null;
    return (
        <span aria-hidden="true" className={cn('inline-flex shrink-0 [&_svg]:size-3', className)}>
            {kategorie.icon}
        </span>
    );
}

const farbe = (c?: ValueColor) => VALUE_COLOR_CLASSES[c ?? 'brand'] ?? VALUE_COLOR_CLASSES.brand;

const MARK_CLASSES: Record<DayMark['kind'], string> = {
    ferien: 'bg-info-soft',
    feiertag: 'bg-destructive-soft',
    schulfrei: 'bg-warning-soft',
};
const MARK_LABEL: Record<DayMark['kind'], string> = texts({ ferien: 'Ferien', feiertag: 'Feiertag', schulfrei: 'Schulfrei' });

/** Legende für Ferien, Feiertage, schulfreie Tage und Kategorien (gehört unter jede Kalenderansicht mit Markierungen). */
export function CalendarLegend({ kinds = ['ferien', 'feiertag', 'schulfrei'], categories = [], className }: { kinds?: DayMark['kind'][]; categories?: CalendarCategory[]; className?: string }) {
    useUiLanguage();
    return (
        <ul data-edx="kalender" className={cn('flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground', className)} aria-label={tr('Legende')}>
            {categories.map((k) => (
                <li key={k.id} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={cn('inline-grid size-4 place-items-center rounded-sm border [&_svg]:size-3', farbe(k.color).badge)}>
                        {k.icon}
                    </span>
                    {k.label}
                </li>
            ))}
            {kinds.map((k) => (
                <li key={k} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={cn('inline-block size-3 rounded-sm border border-border', MARK_CLASSES[k])} />
                    {MARK_LABEL[k]}
                </li>
            ))}
            {(kinds.length > 0 || categories.length === 0) && (
                <li className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-block size-3 rounded-sm border border-border bg-muted" />
                    {tr('Wochenende')}
                </li>
            )}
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

type TerminFlaecheProps = Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'onClick'> & {
    onSelect?: () => void;
    /** ganzer Name, wenn der sichtbare Text gekürzt ist oder Angaben fehlen */
    name?: string;
};

/** Termin als Knopf, ohne Aktion als Text: Was nichts auslöst, ist kein Bedienelement (#483). */
function TerminFlaeche({ onSelect, name, tabIndex, className, children, ...rest }: TerminFlaecheProps) {
    if (!onSelect)
        return (
            <div {...rest} className={className}>
                {name === undefined ? (
                    children
                ) : (
                    <>
                        <span className="sr-only">{name}</span>
                        <span aria-hidden="true" className="contents">
                            {children}
                        </span>
                    </>
                )}
            </div>
        );
    return (
        <button type="button" {...rest} tabIndex={tabIndex} aria-label={name} onClick={onSelect} className={cn('cursor-pointer hover:brightness-95 focus-visible:outline-2 focus-visible:outline-ring', className)}>
            {children}
        </button>
    );
}

function TerminChip({ occ, onSelect, kompakt, umbrechen, categories }: { occ: CalendarOccurrence; categories: CalendarCategory[]; onSelect?: (o: CalendarOccurrence) => void; kompakt?: boolean; /** ganzer Titel statt gekürzt (#483) */ umbrechen?: boolean }) {
    useUiLanguage();
    const ev = occ.event;
    const c = terminFarbe(ev, categories);
    const kategorie = kategorieVon(ev, categories);
    const zeit = ev.start ? `${ev.start} ` : '';
    // Beginnt mit dem sichtbaren Text «HH:MM Titel» (WCAG 2.5.3)
    const name = `${zeit}${ev.title}, ${ev.start ? (ev.end ? tr('bis {0}', ev.end) : tr('ohne Ende')) : tr('ganztägig')}${kategorie ? `, ${kategorie.label}` : ''}${ev.location ? `, ${ev.location}` : ''}${ev.tentative ? tr(', provisorisch') : ''}`;
    return (
        <TerminFlaeche
            onSelect={onSelect && (() => onSelect(occ))}
            name={name}
            tabIndex={kompakt ? -1 : 0}
            title={name}
            data-edx="kalender"
            data-slot="calendar-event"
            className={cn('block w-full rounded border px-1.5 py-0.5 text-left text-xs', umbrechen ? 'wrap-break-word' : 'truncate', c.badge, kompakt && !umbrechen && 'h-5.5', ev.tentative && 'border-dashed')}
        >
            <KategorieSymbol kategorie={kategorie} className="mr-1 align-[-0.125rem]" />
            {zeit && <span className="font-mono tabular-nums">{zeit}</span>}
            {ev.title}
        </TerminFlaeche>
    );
}

const zeitVon = (x: CalendarOccurrence | CalendarBusy) => ('event' in x ? (x.event.start ?? '') : x.start);

/** Schraffur für belegte Zeiten: ohne Farbe erkennbar */
const SCHRAFFUR = { backgroundImage: 'repeating-linear-gradient(135deg, var(--muted) 0, var(--muted) 6px, var(--input) 6px, var(--input) 7px)' } as const;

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
    categories?: CalendarCategory[];
    /** belegte Zeiten, ohne Grund */
    busy?: CalendarBusy[];
    className?: string;
};

/** Terminliste nach Tagen, auch die Ansicht «Woche» auf dem Handy. Leere Tage fallen weg (ausser Feiertage und schulfreie Tage), Ferien stehen als Text dabei. */
export function Agenda({ events, from, days = 14, marks = [], onEventSelect, level = 3, emptyText = tr('Keine Termine in diesem Zeitraum.'), categories = [], busy = [], className }: AgendaProps) {
    useUiLanguage();
    const bis = addDays(from, days - 1);
    const occ = occurrencesBetween(events, from, bis);
    // Tage mit Terminen, dazu Feiertage und schulfreie Tage (Ferien nur als Hinweis am Tag)
    const tage = eachDay(from, bis).filter((d) => occ.some((o) => o.date === d) || busy.some((b) => b.date === d) || marksOn(d, marks).some((m) => m.kind !== 'ferien'));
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
                    {!occ.some((o) => o.date === d) && !busy.some((b) => b.date === d) && <p className="text-sm text-muted-foreground">{tr('Keine Termine.')}</p>}
                    <ul className="divide-y divide-border rounded-lg border border-border bg-card empty:hidden">
                        {[...occ.filter((o) => o.date === d), ...busy.filter((b) => b.date === d)]
                            .sort((a, b) => zeitVon(a).localeCompare(zeitVon(b)))
                            .map((o) =>
                                'event' in o ? (
                                    <li key={`${o.event.id}-${d}`}>
                                        <TerminFlaeche
                                            onSelect={onEventSelect && (() => onEventSelect(o))}
                                            className={cn('grid w-full grid-cols-[6.5rem_1fr] items-start gap-3 px-3 py-2 text-left text-sm', onEventSelect && 'hover:bg-accent hover:brightness-100 focus-visible:-outline-offset-2')}
                                        >
                                            <span className="font-mono text-xs tabular-nums text-muted-foreground">{formatTimeRange(o.event.start, o.event.end)}</span>
                                            <span className="min-w-0">
                                                <span className="flex items-center gap-2 font-medium">
                                                    {kategorieVon(o.event, categories)?.icon ? (
                                                        <span aria-hidden="true" className={cn('inline-grid size-5 shrink-0 place-items-center rounded border [&_svg]:size-3', terminFarbe(o.event, categories).badge)}>
                                                            {kategorieVon(o.event, categories)?.icon}
                                                        </span>
                                                    ) : (
                                                        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', terminFarbe(o.event, categories).dot)} />
                                                    )}
                                                    <span className="truncate">{o.event.title}</span>
                                                    {o.event.recurrence && <RepeatSymbol className="size-3.5 shrink-0 text-muted-foreground" aria-label={tr('wiederholt sich')} />}
                                                    {o.event.tentative && <span className="text-xs font-normal text-muted-foreground">{tr('provisorisch')}</span>}
                                                </span>
                                                {(o.event.location || kategorieVon(o.event, categories)) && (
                                                    <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                                        {kategorieVon(o.event, categories)?.label}
                                                        {o.event.location && kategorieVon(o.event, categories) && <span aria-hidden="true">·</span>}
                                                        {o.event.location && (
                                                            <>
                                                                <MapPinSymbol className="size-3" /> {o.event.location}
                                                            </>
                                                        )}
                                                    </span>
                                                )}
                                            </span>
                                        </TerminFlaeche>
                                    </li>
                                ) : (
                                    <li key={`belegt-${o.start}-${o.end}`} data-edx="kalender" data-slot="calendar-busy" className="grid grid-cols-[6.5rem_1fr] items-start gap-3 px-3 py-2 text-sm text-muted-foreground" style={SCHRAFFUR}>
                                        <span className="font-mono text-xs tabular-nums">{formatTimeRange(o.start, o.end)}</span>
                                        {tr('Belegt')}
                                    </li>
                                ),
                            )}
                    </ul>
                </section>
            ))}
        </div>
    );
}

/* ---------------- Kalender mit Ansichten ---------------- */

export type CalendarViewMode = 'jahr' | 'monat' | 'woche' | 'tag';

export const CALENDAR_VIEW_LABELS: Record<CalendarViewMode, string> = texts({ jahr: 'Jahr', monat: 'Monat', woche: 'Woche', tag: 'Tag' });

const CALENDAR_VIEWS: CalendarViewMode[] = ['jahr', 'monat', 'woche', 'tag'];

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
    /** Kategorien, wichtigste zuerst; stehen in der Legende (#452) */
    categories?: CalendarCategory[];
    /** Belegte Zeiten in Woche und Tag, schraffiert und ohne Inhalt (#451) */
    busy?: CalendarBusy[];
    /** Klick auf eine freie Stelle in Woche und Tag, dazu «+» je Tag für Tastatur und Handy (#451) */
    onSlotSelect?: (slot: CalendarSlot) => void;
    /** Raster in Minuten für Klick und Ziehen (Vorgabe 15) */
    slotMinutes?: number;
    /** Termin gezogen; dasselbe muss über `onEventSelect` und ein Formular gehen (WCAG 2.5.7) */
    onEventMove?: (move: CalendarMove) => void;
    /** Eintrag von ausserhalb abgelegt, siehe `calendarDragProps` */
    onExternalDrop?: (drop: CalendarDrop) => void;
    /** Einträge je Tag im Monat, danach «+n weitere» (Vorgabe 3); `'all'` zeigt alle mit ganzem Titel (#483) */
    monthEvents?: number | 'all';
    /** Angebotene Ansichten (Vorgabe alle); mit nur einer entfällt die Auswahl (#483) */
    views?: CalendarViewMode[];
    /** `false` blendet Titel, Blättern und Ansichtswahl aus, wenn die Seite sie selbst anbietet; `actions` entfällt mit (#483) */
    header?: boolean;
    /** Höhe einer Stunde in Woche und Tag in Pixel (Vorgabe 48). Ab 80 sind 15 Minuten massstäblich und lesbar (#483) */
    hourHeight?: number;
    /** Samstag und Sonntag in der Woche: immer (Vorgabe) oder nur, wenn dort etwas steht (#483) */
    weekend?: 'always' | 'auto';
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
    categories = [],
    busy = [],
    onSlotSelect,
    slotMinutes = 15,
    onEventMove,
    onExternalDrop,
    monthEvents = 3,
    views = CALENDAR_VIEWS,
    header = true,
    hourHeight = 48,
    weekend = 'always',
    className,
}: CalendarViewProps) {
    const planen = { hourHeight, categories, busy, onSlotSelect, slotMinutes, onEventMove, onExternalDrop };
    useUiLanguage();
    const titelId = useId();
    const { y, m } = dateParts(date);
    const sj = schuljahrStart(date, cutoff);
    const wochenStart = startOfWeek(date);
    const alleTage = eachDay(wochenStart, addDays(wochenStart, 6));
    const amWochenende = (d: IsoDate) => occurrencesBetween(events, d, d).length > 0 || busy.some((b) => b.date === d) || marksOn(d, marks).some((x) => x.kind !== 'ferien');
    // Samstag bleibt stehen, sobald am Sonntag etwas steht: Die Tage bleiben zusammenhängend
    const letzter = weekend === 'always' || amWochenende(alleTage[6]!) ? 7 : amWochenende(alleTage[5]!) ? 6 : 5;
    const wochenTage = alleTage.slice(0, letzter);
    const wochenEnde = wochenTage[wochenTage.length - 1]!;
    const titel =
        view === 'jahr'
            ? yearMode === 'schuljahr'
                ? formatSchoolYear(sj, 'lang')
                : String(y)
            : view === 'monat'
              ? `${MONTHS_DE[m - 1]} ${y}`
              : view === 'woche'
                ? tr('KW {0} · {1}. {2} – {3}. {4} {5}', isoWeek(date), dateParts(wochenStart).d, MONTHS_DE[dateParts(wochenStart).m - 1], dateParts(wochenEnde).d, MONTHS_DE[dateParts(wochenEnde).m - 1], dateParts(wochenEnde).y)
                : formatDayLong(date);
    // In eine Ansicht führen nur Wege, die das Modul anbietet
    const zurAnsicht = (v: CalendarViewMode) =>
        views.includes(v)
            ? (d: IsoDate) => {
                  onDateChange(d);
                  onViewChange(v);
              }
            : undefined;
    const schritt = (n: number) => onDateChange(view === 'jahr' ? addMonths(date, 12 * n) : view === 'monat' ? addMonths(date, n) : addDays(date, view === 'woche' ? 7 * n : n));
    const zeitraum = { jahr: tr('Jahr'), monat: tr('Monat'), woche: tr('Woche'), tag: tr('Tag') }[view];

    return (
        <section data-edx="kalender" data-slot="calendar" data-view={view} aria-labelledby={titelId} className={cn('space-y-3', className)}>
            {header ? (
            <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => onDateChange(today)}>
                    {tr('Heute')}
                </Button>
                <IconButton label={`${view === 'woche' ? tr('Vorherige') : view === 'jahr' ? tr('Vorheriges') : tr('Vorheriger')} ${zeitraum}`} icon={<ChevronLeftSymbol />} size="icon-sm" onClick={() => schritt(-1)} />
                <IconButton label={`${view === 'woche' ? tr('Nächste') : view === 'jahr' ? tr('Nächstes') : tr('Nächster')} ${zeitraum}`} icon={<ChevronRightSymbol />} size="icon-sm" onClick={() => schritt(1)} />
                <h2 id={titelId} aria-live="polite" className="mr-auto text-base font-semibold">
                    {titel}
                </h2>
                {views.length > 1 && <ToggleGroup
                    label={tr('Ansicht des Kalenders')}
                    value={view}
                    onChange={onViewChange}
                    options={views.map((v) => ({ value: v, label: CALENDAR_VIEW_LABELS[v] }))}
                />}
                {actions}
            </div>
            ) : (
                <h2 id={titelId} aria-live="polite" className="sr-only">
                    {titel}
                </h2>
            )}
            {view === 'jahr' && (
                <Jahresansicht
                    start={yearMode === 'schuljahr' ? isoDate(sj, cutoff.month, 1) : isoDate(y, 1, 1)}
                    events={events}
                    marks={marks}
                    categories={categories}
                    today={today}
                    onMonth={zurAnsicht('monat')}
                />
            )}
            {view === 'monat' && (
                <Monatsansicht
                    date={date}
                    events={events}
                    marks={marks}
                    categories={categories}
                    today={today}
                    titelId={titelId}
                    onDateChange={onDateChange}
                    onEventSelect={onEventSelect}
                    onDay={zurAnsicht('tag')}
                    max={monthEvents === 'all' ? Infinity : Math.max(1, monthEvents)}
                />
            )}
            {view === 'woche' && (
                <>
                    <Zeitraster tage={wochenTage} events={events} marks={marks} hours={hours} today={today} nowTime={nowTime} onEventSelect={onEventSelect} {...planen} className="hidden md:grid" onDay={zurAnsicht('tag')} />
                    {onSlotSelect && (
                        <Button variant="outline" className="w-full md:hidden" icon={<PlusSymbol />} onClick={() => onSlotSelect({ date })}>
                            {tr('Termin hinzufügen')}
                        </Button>
                    )}
                    <Agenda events={events} from={wochenStart} days={7} marks={marks} categories={categories} busy={busy} onEventSelect={onEventSelect} className="md:hidden" emptyText={tr('Keine Termine in dieser Woche.')} />
                </>
            )}
            {view === 'tag' && <Zeitraster tage={[date]} events={events} marks={marks} hours={hours} today={today} nowTime={nowTime} onEventSelect={onEventSelect} {...planen} />}
            {(marks.length > 0 || categories.length > 0) && <CalendarLegend kinds={marks.length > 0 ? undefined : []} categories={categories} />}
        </section>
    );
}

type Spanne = { event: CalendarEvent; von: IsoDate; bis: IsoDate };
type Balken = Spanne & { a: number; b: number; spur: number };

/** Mehrtägige Vorkommen im Bereich, früheste zuerst, bei gleichem Beginn die längsten. */
function spannen(events: CalendarEvent[], from: IsoDate, to: IsoDate): Spanne[] {
    const out: Spanne[] = [];
    for (const event of events) {
        const dauer = mehrtaegig(event) ? daysBetween(event.date, event.endDate!) : 0;
        if (dauer === 0) continue;
        for (const von of expandRecurrence(event.date, event.recurrence, addDays(from, -dauer), to)) {
            const bis = addDays(von, dauer);
            if (bis >= from && von <= to) out.push({ event, von, bis });
        }
    }
    return out.sort((x, y) => (x.von !== y.von ? (x.von < y.von ? -1 : 1) : daysBetween(y.von, y.bis) - daysBetween(x.von, x.bis)));
}

const mehrtaegig = (ev: CalendarEvent) => ev.endDate !== undefined && daysBetween(ev.date, ev.endDate) > 0;

/** Balken einer Woche auf Spuren verteilt, damit sich keine überdecken. */
function balkenDerWoche(alle: Spanne[], woche: IsoDate[]): Balken[] {
    const frei: number[] = [];
    return alle
        .filter((x) => x.von <= woche[6]! && x.bis >= woche[0]!)
        .map((x) => {
            const a = Math.max(0, daysBetween(woche[0]!, x.von));
            const b = Math.min(6, daysBetween(woche[0]!, x.bis));
            let spur = frei.findIndex((ende) => ende < a);
            if (spur < 0) spur = frei.length;
            frei[spur] = b;
            return { ...x, a, b, spur };
        });
}

function TerminBalken({ balken: k, datum, categories, onSelect }: { balken: Balken; datum: IsoDate; categories: CalendarCategory[]; onSelect?: (o: CalendarOccurrence) => void }) {
    const ev = k.event;
    const kategorie = kategorieVon(ev, categories);
    const davor = k.von < datum;
    const danach = daysBetween(datum, k.bis) > k.b - k.a;
    const zeit = ev.start ? `${ev.start} ` : '';
    const name = `${zeit}${ev.title}, ${tr('{0} bis {1}', formatDayLong(k.von), formatDayLong(k.bis))}${kategorie ? `, ${kategorie.label}` : ''}${ev.location ? `, ${ev.location}` : ''}${ev.tentative ? tr(', provisorisch') : ''}`;
    const tage = k.b - k.a + 1;
    return (
        <TerminFlaeche
            onSelect={onSelect && (() => onSelect({ event: ev, date: datum }))}
            tabIndex={-1}
            name={name}
            title={name}
            data-edx="kalender"
            data-slot="calendar-span"
            data-continues={[davor && 'before', danach && 'after'].filter(Boolean).join(' ') || undefined}
            className={cn(
                'relative z-(--layer-raised) flex h-5.5 items-center gap-1 border px-1.5 text-left text-xs',
                terminFarbe(ev, categories).badge,
                ev.tentative && 'border-dashed',
                !davor && 'rounded-l',
                !danach && 'rounded-r',
            )}
            // Zellen haben 2 × 4 px Innenabstand und eine gemeinsame Linie von 1 px
            style={{ width: `calc(${tage * 100}% + ${(tage - 1) * 9}px)` }}
        >
            {davor && <ChevronLeftSymbol className="-ml-1 size-3 shrink-0" />}
            <KategorieSymbol kategorie={kategorie} />
            <span className="min-w-0 flex-1 truncate">
                {zeit && <span className="font-mono tabular-nums">{zeit}</span>}
                {ev.title}
            </span>
            {danach && <ChevronRightSymbol className="-mr-1 size-3 shrink-0" />}
        </TerminFlaeche>
    );
}

function Monatsansicht({
    date,
    events,
    marks,
    categories,
    today,
    titelId,
    onDateChange,
    onEventSelect,
    onDay,
    max: MAX,
}: {
    /** Plätze je Tag; `Infinity` zeigt alle mit ganzem Titel */
    max: number;
    date: IsoDate;
    events: CalendarEvent[];
    marks: DayMark[];
    categories: CalendarCategory[];
    today: IsoDate;
    titelId: string;
    onDateChange: (d: IsoDate) => void;
    onEventSelect?: (o: CalendarOccurrence) => void;
    onDay?: (d: IsoDate) => void;
}) {
    useUiLanguage();
    const raster = useRef<HTMLTableElement>(null);
    const fokusSetzen = useRef(false);
    const { y, m } = dateParts(date);
    const wochen = monthWeeks(y, m);
    const occ = occurrencesBetween(events, wochen[0][0], wochen[wochen.length - 1][6]);
    const lang = spannen(events, wochen[0][0], wochen[wochen.length - 1][6]);
    useEffect(() => {
        if (fokusSetzen.current) raster.current?.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
        fokusSetzen.current = false;
    }, [date]);
    return (
        <div className="relative overflow-x-auto">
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
                    {wochen.map((reihe) => {
                        const balken = balkenDerWoche(lang, reihe);
                        return (
                        <tr key={reihe[0]}>
                            <th scope="row" className="align-top text-xs font-normal tabular-nums text-muted-foreground">
                                {isoWeek(reihe[0])}
                            </th>
                            {reihe.map((d, spalte) => {
                                const t = dateParts(d);
                                const heute = occ.filter((o) => o.date === d);
                                // Plätze der Zelle: zuerst die Balken auf ihrer Spur, Termine eines Tages füllen die Lücken
                                const plaetze: (Balken | CalendarOccurrence | undefined)[] = [];
                                for (const k of balken) if (k.a <= spalte && k.b >= spalte && k.spur < MAX) plaetze[k.spur] = k;
                                for (const o of heute.filter((x) => !mehrtaegig(x.event))) {
                                    // Mit ganzem Titel wächst ein Termin über seinen Platz: dann nur unter den Balken
                                    let i = MAX === Infinity ? plaetze.length : 0;
                                    while (plaetze[i]) i++;
                                    if (i >= MAX) break;
                                    plaetze[i] = o;
                                }
                                const gezeigt = plaetze.filter(Boolean).length;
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
                                                onClick={() => (onDay ?? onDateChange)(d)}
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
                                            {Array.from(plaetze, (p, i) =>
                                                p === undefined ? (
                                                    <div key={`leer-${i}`} className="h-5.5" />
                                                ) : 'spur' in p ? (
                                                    p.a === spalte ? (
                                                        <TerminBalken key={`${p.event.id}-${p.von}`} balken={p} datum={d} categories={categories} onSelect={onEventSelect} />
                                                    ) : (
                                                        <div key={`${p.event.id}-${p.von}`} className="h-5.5">
                                                            <span className="sr-only">{p.event.title}</span>
                                                        </div>
                                                    )
                                                ) : (
                                                    <TerminChip key={p.event.id} occ={p} onSelect={onEventSelect} categories={categories} kompakt umbrechen={MAX === Infinity} />
                                                ),
                                            )}
                                            {heute.length > gezeigt && <p className="px-1 text-2xs text-muted-foreground">+{heute.length - gezeigt} {tr('weitere')}</p>}
                                        </div>
                                    </td>
                                );
                            })}
                        </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

/** Ende in Minuten; ohne Ende 30 Minuten */
const endeVon = (ev: CalendarEvent) => (ev.end ? minutesOf(ev.end) : minutesOf(ev.start!) + 30);

/** Kleinste Höhe eines Termins in Pixel, damit eine Zeile Text Platz hat; 15 Minuten bei 80 px je Stunde */
const MIN_HOEHE = 18;

function Zeitraster({
    tage,
    events,
    marks,
    hours,
    today,
    nowTime,
    onEventSelect,
    onDay,
    categories,
    busy,
    onSlotSelect,
    slotMinutes,
    onEventMove,
    onExternalDrop,
    hourHeight: PX,
    className,
}: Pick<CalendarViewProps, 'onSlotSelect' | 'onEventMove' | 'onExternalDrop'> & {
    categories: CalendarCategory[];
    busy: CalendarBusy[];
    slotMinutes: number;
    hourHeight: number;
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
    const rasterId = useId();
    const occ = occurrencesBetween(events, tage[0], tage[tage.length - 1]);
    // Termine ausserhalb der sichtbaren Stunden erweitern das Raster (#451)
    const mitZeit = occ.filter((o) => o.event.start);
    const h0 = Math.max(0, Math.min(hours[0], ...mitZeit.map((o) => Math.floor(minutesOf(o.event.start!) / 60))));
    const h1 = Math.min(24, Math.max(hours[1], ...mitZeit.map((o) => Math.ceil(endeVon(o.event) / 60))));
    const [vorschau, setVorschau] = useState<{ date: IsoDate; von: number; bis: number; title?: string } | null>(null);
    const [gezogen, setGezogen] = useState<string | null>(null);
    const raster = Math.max(1, slotMinutes);

    /** Minuten an der Stelle des Zeigers, auf das Raster abgerundet */
    const minuteBei = (e: { clientY: number; currentTarget: Element }, versatz = 0) => {
        const roh = h0 * 60 + ((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX) * 60 - versatz;
        return Math.floor(roh / raster) * raster;
    };
    const stelle = (e: MouseEvent<HTMLElement>) => Math.min(Math.max(minuteBei(e), h0 * 60), h1 * 60 - raster);
    const ziel = (e: DragEvent<HTMLElement>, z: Zug) => {
        const von = Math.max(h0 * 60, Math.min(minuteBei(e, z.griff - raster / 2), Math.floor((h1 * 60 - z.dauer) / raster) * raster));
        // «24:00» ist in Zeitfeldern ungültig: Ein Termin endet spätestens um 23:59
        return { von, bis: Math.min(von + z.dauer, 24 * 60 - 1) };
    };
    const nimmtAn = (z: Zug | null): z is Zug => z !== null && (z.occ ? z.quelle === rasterId && onEventMove !== undefined : onExternalDrop !== undefined);
    const spaltenEreignisse = (d: IsoDate) => ({
        ...(onSlotSelect && {
            onClick: (e: MouseEvent<HTMLDivElement>) => {
                if (e.target !== e.currentTarget) return;
                setVorschau(null);
                onSlotSelect({ date: d, start: timeOf(stelle(e)) });
            },
            onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
                if (e.pointerType !== 'mouse') return;
                if (e.target !== e.currentTarget) return setVorschau(null);
                const von = stelle(e);
                setVorschau((alt) => (alt?.date === d && alt.von === von ? alt : { date: d, von, bis: von + raster }));
            },
            onPointerLeave: () => setVorschau(null),
        }),
        ...((onEventMove || onExternalDrop) && {
            onDragOver: (e: DragEvent<HTMLDivElement>) => {
                if (!nimmtAn(zug)) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                const z = ziel(e, zug);
                const { title } = zug;
                setVorschau((alt) => (alt?.date === d && alt.von === z.von && alt.title === title ? alt : { date: d, ...z, title }));
            },
            onDragLeave: (e: DragEvent<HTMLDivElement>) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setVorschau(null);
            },
            onDrop: (e: DragEvent<HTMLDivElement>) => {
                if (!nimmtAn(zug)) return;
                e.preventDefault();
                const z = zug;
                const { von, bis } = ziel(e, z);
                zug = null;
                setVorschau(null);
                setGezogen(null);
                const zeit = { date: d, start: timeOf(von), end: timeOf(bis) };
                if (!z.occ) onExternalDrop?.({ id: z.id, ...zeit });
                else if (z.occ.date !== d || z.occ.event.start !== zeit.start) onEventMove?.({ event: z.occ.event, from: z.occ.date, ...zeit });
            },
        }),
    });
    const stunden = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
    const spalten = `3.5rem repeat(${tage.length}, minmax(0, 1fr))`;
    return (
        <div data-edx="kalender" data-slot="calendar-time-grid" className={cn('relative grid overflow-x-auto rounded-lg border border-border bg-card', className)} style={{ gridTemplateColumns: spalten }}>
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
                    <div key={d} className={cn('border-b border-l border-border py-1.5 text-center text-sm', onSlotSelect ? 'px-0.5 whitespace-nowrap' : 'px-2', mk ? MARK_CLASSES[mk.kind] : isWeekend(d) && 'bg-muted/60')}>
                        {onDay ? (
                            <button type="button" onClick={() => onDay(d)} className="cursor-pointer rounded px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                                {inhalt}
                                {' '}
                                <span className="sr-only">{tr('{0} {1}, Tag öffnen', MONTHS_DE[dateParts(d).m - 1], dateParts(d).y)}</span>
                            </button>
                        ) : (
                            <span>{inhalt}</span>
                        )}
                        {onSlotSelect && <IconButton label={tr('Termin hinzufügen: {0}', formatDayLong(d))} icon={<PlusSymbol />} size="icon-xs" tooltipSide="bottom" className="align-middle" onClick={() => onSlotSelect({ date: d })} />}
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
                            <TerminChip key={o.event.id} occ={o} onSelect={onEventSelect} categories={categories} />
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
                const tag = occ.filter((o) => o.date === d && o.event.start).sort((a, b) => minutesOf(a.event.start!) - minutesOf(b.event.start!));
                // Überschneidungen: Spuren nebeneinander, je Block; ein Termin ohne Überschneidung nutzt die ganze Breite
                let enden: number[] = [];
                let block: { spuren: number } = { spuren: 1 };
                const platz = tag.map((o) => {
                    const s = minutesOf(o.event.start!);
                    if (enden.every((e) => e <= s)) {
                        enden = [];
                        block = { spuren: 1 };
                    }
                    let i = enden.findIndex((e) => e <= s);
                    if (i < 0) i = enden.push(0) - 1;
                    // Kurze Termine sind höher gezeichnet als ihre Dauer: Der nächste steht dann daneben statt darunter (#483)
                    enden[i] = Math.max(endeVon(o.event), s + ((MIN_HOEHE + 2) / PX) * 60);
                    block.spuren = enden.length;
                    return { spur: i, block };
                });
                return (
                    <div
                        key={d}
                        data-edx="kalender"
                        data-slot="calendar-day"
                        data-date={d}
                        {...spaltenEreignisse(d)}
                        className={cn('relative border-l border-border', isWeekend(d) && 'bg-muted/40', onSlotSelect && 'cursor-pointer')}
                        style={{ height: stunden.length * PX, backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${PX - 1}px, var(--border) ${PX - 1}px, var(--border) ${PX}px)` }}
                    >
                        {d === today && <JetztLinie h0={h0} h1={h1} px={PX} time={nowTime} />}
                        {busy
                            .filter((b) => b.date === d)
                            .map((b) => {
                                const von = Math.max(minutesOf(b.start), h0 * 60);
                                const bis = Math.min(minutesOf(b.end), h1 * 60);
                                if (bis <= von) return null;
                                return (
                                    <div
                                        key={`${b.start}-${b.end}`}
                                        data-edx="kalender"
                                        data-slot="calendar-busy"
                                        title={tr('Belegt, {0}', formatTimeRange(b.start, b.end))}
                                        className="absolute inset-x-0 cursor-default border-y border-border"
                                        style={{ ...SCHRAFFUR, top: ((von - h0 * 60) / 60) * PX, height: ((bis - von) / 60) * PX }}
                                    >
                                        <span className="sr-only">{tr('Belegt, {0}', formatTimeRange(b.start, b.end))}</span>
                                    </div>
                                );
                            })}
                        {tag.map((o, i) => {
                            const s = Math.max(minutesOf(o.event.start!), h0 * 60);
                            const e = Math.min(endeVon(o.event), h1 * 60);
                            if (e <= h0 * 60 || s >= h1 * 60) return null;
                            const c = terminFarbe(o.event, categories);
                            const kategorie = kategorieVon(o.event, categories);
                            const hoehe = Math.max(MIN_HOEHE, ((e - s) / 60) * PX - 2);
                            // Unter 30 Minuten bei der Vorgabe: Zeit und Titel in einer Zeile
                            const kurz = hoehe < 22;
                            const ziehbar = Boolean(o.event.draggable && onEventMove && !mehrtaegig(o.event));
                            return (
                                <TerminFlaeche
                                    key={o.event.id}
                                    data-edx="kalender"
                                    data-slot="calendar-event"
                                    onSelect={onEventSelect && (() => onEventSelect(o))}
                                    draggable={ziehbar || undefined}
                                    onDragStart={
                                        ziehbar
                                            ? (ev) => {
                                                  const anfang = minutesOf(o.event.start!);
                                                  ev.dataTransfer.setData('text/plain', o.event.title);
                                                  ev.dataTransfer.effectAllowed = 'move';
                                                  zug = { quelle: rasterId, occ: o, id: o.event.id, title: o.event.title, dauer: endeVon(o.event) - anfang, griff: ((ev.clientY - ev.currentTarget.getBoundingClientRect().top) / PX) * 60 };
                                                  setGezogen(`${o.event.id}-${d}`);
                                              }
                                            : undefined
                                    }
                                    onDragEnd={
                                        ziehbar
                                            ? () => {
                                                  zug = null;
                                                  setVorschau(null);
                                                  setGezogen(null);
                                              }
                                            : undefined
                                    }
                                    className={cn('absolute overflow-hidden rounded-md border px-1.5 text-left text-xs focus-visible:z-(--layer-raised)', kurz ? 'truncate leading-4' : 'py-0.5', c.badge, o.event.tentative && 'border-dashed', ziehbar && 'cursor-grab active:cursor-grabbing', gezogen === `${o.event.id}-${d}` && 'opacity-50')}
                                    style={{ top: ((s - h0 * 60) / 60) * PX + 1, height: hoehe, left: `calc(${(platz[i]!.spur / platz[i]!.block.spuren) * 100}% + 2px)`, width: `calc(${100 / platz[i]!.block.spuren}% - 4px)` }}
                                >
                                    {kurz && <span aria-hidden="true" className="mr-1 font-mono tabular-nums">{o.event.start}</span>}
                                    <span className={kurz ? 'font-medium' : 'block truncate font-medium'}>
                                        <KategorieSymbol kategorie={kategorie} className="mr-1 align-[-0.125rem]" />
                                        {o.event.title}
                                    </span>
                                    {' '}
                                    <span className={kurz ? 'sr-only' : 'block truncate font-mono tabular-nums opacity-90'}>{formatTimeRange(o.event.start, o.event.end)}</span>
                                    <span className="sr-only">{`, ${formatDayLong(d)}${kategorie ? `, ${kategorie.label}` : ''}${o.event.location ? `, ${o.event.location}` : ''}${o.event.tentative ? tr(', provisorisch') : ''}`}</span>
                                </TerminFlaeche>
                            );
                        })}
                        {vorschau?.date === d && (
                            <div
                                aria-hidden="true"
                                data-edx="kalender"
                                data-slot="calendar-preview"
                                className="pointer-events-none absolute inset-x-0.5 z-(--layer-raised) overflow-hidden rounded-md border-2 border-dashed border-primary-mark bg-background/80 px-1.5 text-xs text-foreground"
                                style={{ top: ((vorschau.von - h0 * 60) / 60) * PX, height: Math.max(20, ((vorschau.bis - vorschau.von) / 60) * PX) }}
                            >
                                <span className="font-mono tabular-nums">{vorschau.title ? formatTimeRange(timeOf(vorschau.von), timeOf(vorschau.bis)) : timeOf(vorschau.von)}</span>
                                {vorschau.title && <span className="block truncate font-medium">{vorschau.title}</span>}
                            </div>
                        )}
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

function Jahresansicht({ start, events, marks, categories, today, onMonth }: { categories: CalendarCategory[]; start: IsoDate; events: CalendarEvent[]; marks: DayMark[]; today: IsoDate; onMonth?: (d: IsoDate) => void }) {
    useUiLanguage();
    const ende = addDays(addMonths(start, 12), -1);
    const alle = occurrencesBetween(events, start, ende);
    const tageMitTermin = new Set(alle.map((o) => o.date));
    // Kategorien je Tag, wichtigste zuerst: Sie bestimmt die Farbe, der Text nennt alle
    const jeTag = new Map<IsoDate, CalendarCategory[]>();
    for (const k of categories) {
        for (const o of alle) {
            if (o.event.category !== k.id) continue;
            const liste = jeTag.get(o.date) ?? [];
            if (!liste.includes(k)) jeTag.set(o.date, [...liste, k]);
        }
    }
    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }, (_, i) => addMonths(start, i)).map((ms) => {
                const { y, m } = dateParts(ms);
                return (
                    <div key={ms} className="rounded-lg border border-border bg-card p-2">
                        <h3 className="mb-1 text-sm font-semibold">
                            {onMonth ? (
                            <button type="button" onClick={() => onMonth(ms)} className="cursor-pointer rounded px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring" aria-label={tr('{0} {1} öffnen', MONTHS_DE[m - 1], y)}>
                                {MONTHS_DE[m - 1]} {y}
                            </button>
                            ) : (
                                `${MONTHS_DE[m - 1]} ${y}`
                            )}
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
                                            const arten = jeTag.get(d);
                                            const namen = arten?.map((k) => k.label).join(', ');
                                            return (
                                                <td
                                                    key={d}
                                                    title={`${tagesName(d, marks, tageMitTermin.has(d) ? 1 : 0).replace(/1 Termin$/, tr('mit Terminen'))}${namen ? `: ${namen}` : ''}`}
                                                    className={cn('h-5 tabular-nums', mk ? MARK_CLASSES[mk.kind] : isWeekend(d) && 'bg-muted/60 text-muted-foreground', tageMitTermin.has(d) && 'font-semibold')}
                                                >
                                                    {d === today ? <span className="inline-block min-w-4 rounded bg-primary px-0.5 font-bold text-primary-foreground">{dateParts(d).d}<span className="sr-only"> {tr('(heute)')}</span></span> : arten ? <span className={cn('inline-block min-w-4 rounded px-0.5', farbe(arten[0]!.color).badge)}>{dateParts(d).d}</span> : dateParts(d).d}
                                                    {tageMitTermin.has(d) && <span className="sr-only"> {namen ? `(${namen})` : tr('(Termine)')}</span>}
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
