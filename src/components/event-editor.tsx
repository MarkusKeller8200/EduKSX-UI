import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { WEEKDAYS_DE, WEEKDAYS_SHORT_DE, describeRecurrence, formatDayLong, formatTimeRange, minutesOf, timeOf, weekday, type IsoDate, type Recurrence, type RecurrenceFreq } from '../lib/calendar';
import { VALUE_COLOR_CLASSES } from './badge';
import { Button } from './button';
import type { CalendarEvent } from './calendar';
import { DatePicker } from './date-picker';
import { Checkbox, Field, Input, NativeSelect, Textarea } from './field';
import { ClockSymbol, MapPinSymbol, RepeatSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Termine bearbeiten» (Planner, KONZEPT-BAUSTEINE 2.54, #151): `EventCard` zeigt einen Termin, `EventEditor`
 * bearbeitet ihn (Titel, Tag, ganztägig, Zeit, Ort, Wiederholung, Notiz), `RecurrenceEditor` die Wiederholung als
 * iCalendar-Regel (Teilmenge RFC 5545), `SlotPicker` wählt ein Zeitfenster mit Frei/Besetzt, `Availability` zeigt die
 * Belegung mehrerer Personen oder Räume und `commonFreeSlots` rechnet die gemeinsamen freien Zeitfenster.
 * Frei/Besetzt immer als Text, nicht nur als Farbe (WCAG 1.4.1).
 */

/* ---------------- Terminkarte ---------------- */

export type EventCardProps = {
    event: CalendarEvent;
    /** Datum des Vorkommens (bei Wiederholungen), sonst `event.date` */
    date?: IsoDate;
    /** Zusatz unten, z. B. Teilnehmende oder Ressourcen */
    children?: ReactNode;
    actions?: ReactNode;
    className?: string;
};

export function EventCard({ event, date = event.date, children, actions, className }: EventCardProps) {
    useUiLanguage();
    const c = VALUE_COLOR_CLASSES[event.color ?? 'brand'] ?? VALUE_COLOR_CLASSES.brand;
    return (
        <article data-edx="termine" data-slot="event-card" className={cn('relative overflow-hidden rounded-lg border border-border bg-card p-4 pl-5 text-card-foreground', event.tentative && 'border-dashed', className)}>
            <span aria-hidden="true" className={cn('absolute inset-y-0 left-0 w-1.5', c.dot)} />
            <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{event.title}</h3>
                {event.tentative && <span className="rounded border border-dashed border-border px-1.5 text-xs text-muted-foreground">{tr('provisorisch')}</span>}
            </div>
            <dl className="mt-2 grid gap-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                    <dt className="sr-only">{tr('Wann')}</dt>
                    <ClockSymbol className="size-4 shrink-0" />
                    <dd>
                        {formatDayLong(date)}
                        {event.endDate && event.endDate !== event.date ? tr(' bis {0}', formatDayLong(event.endDate)) : ''}, {formatTimeRange(event.start, event.end)}
                    </dd>
                </div>
                {event.location && (
                    <div className="flex items-center gap-2">
                        <dt className="sr-only">{tr('Ort')}</dt>
                        <MapPinSymbol className="size-4 shrink-0" />
                        <dd>{event.location}</dd>
                    </div>
                )}
                {event.recurrence && (
                    <div className="flex items-center gap-2">
                        <dt className="sr-only">{tr('Wiederholung')}</dt>
                        <RepeatSymbol className="size-4 shrink-0" />
                        <dd>{describeRecurrence(event.recurrence, event.date)}</dd>
                    </div>
                )}
            </dl>
            {children && <div className="mt-3 text-sm">{children}</div>}
            {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
        </article>
    );
}

/* ---------------- Wiederholung ---------------- */

type Vorlage = 'keine' | 'taeglich' | 'woechentlich' | 'zweiwoechentlich' | 'monatlich' | 'jaehrlich' | 'eigene';

function vorlageVon(r: Recurrence | null): Vorlage {
    if (!r) return 'keine';
    const n = r.interval ?? 1;
    if (r.freq === 'DAILY' && n === 1) return 'taeglich';
    if (r.freq === 'WEEKLY' && n === 1) return 'woechentlich';
    if (r.freq === 'WEEKLY' && n === 2) return 'zweiwoechentlich';
    if (r.freq === 'MONTHLY' && n === 1) return 'monatlich';
    if (r.freq === 'YEARLY' && n === 1) return 'jaehrlich';
    return 'eigene';
}

export type RecurrenceEditorProps = {
    value: Recurrence | null;
    onChange: (r: Recurrence | null) => void;
    /** erster Tag des Termins (für Wochentag und Beschreibung) */
    start: IsoDate;
    className?: string;
};

export function RecurrenceEditor({ value, onChange, start, className }: RecurrenceEditorProps) {
    useUiLanguage();
    const id = useId();
    const vorlage = vorlageVon(value);
    const ende: 'nie' | 'datum' | 'anzahl' = value?.until ? 'datum' : value?.count ? 'anzahl' : 'nie';
    const setze = (v: Vorlage) => {
        const basis = { until: value?.until, count: value?.count, exdates: value?.exdates };
        const map: Record<Exclude<Vorlage, 'keine'>, Recurrence> = {
            taeglich: { freq: 'DAILY', ...basis },
            woechentlich: { freq: 'WEEKLY', byDay: [weekday(start)], ...basis },
            zweiwoechentlich: { freq: 'WEEKLY', interval: 2, byDay: [weekday(start)], ...basis },
            monatlich: { freq: 'MONTHLY', ...basis },
            jaehrlich: { freq: 'YEARLY', ...basis },
            eigene: value ?? { freq: 'WEEKLY', interval: 1, byDay: [weekday(start)] },
        };
        onChange(v === 'keine' ? null : map[v]);
    };
    return (
        <fieldset data-edx="termine" data-slot="recurrence-editor" className={cn('grid gap-3', className)}>
            <legend className="sr-only">{tr('Wiederholung')}</legend>
            <Field label={tr('Wiederholung')} id={`${id}-art`} className="max-w-xs">
                <NativeSelect value={vorlage} onChange={(e) => setze(e.target.value as Vorlage)}>
                    <option value="keine">{tr('Keine')}</option>
                    <option value="taeglich">{tr('Täglich')}</option>
                    <option value="woechentlich">{tr('Wöchentlich am')} {WEEKDAYS_DE[weekday(start)]}</option>
                    <option value="zweiwoechentlich">{tr('Alle 2 Wochen am')} {WEEKDAYS_DE[weekday(start)]}</option>
                    <option value="monatlich">{tr('Monatlich')}</option>
                    <option value="jaehrlich">{tr('Jährlich')}</option>
                    <option value="eigene">{tr('Eigene …')}</option>
                </NativeSelect>
            </Field>
            {value && vorlage === 'eigene' && (
                <div className="flex flex-wrap items-end gap-3">
                    <Field label={tr('Alle')} id={`${id}-n`}>
                        <Input type="number" min={1} max={99} value={value.interval ?? 1} onChange={(e) => onChange({ ...value, interval: Math.max(1, Number(e.target.value) || 1) })} className="w-20" />
                    </Field>
                    <Field label={tr('Einheit')} id={`${id}-einheit`}>
                        <NativeSelect value={value.freq} onChange={(e) => onChange({ ...value, freq: e.target.value as RecurrenceFreq, byDay: e.target.value === 'WEEKLY' ? (value.byDay ?? [weekday(start)]) : undefined })}>
                            <option value="DAILY">{tr('Tage')}</option>
                            <option value="WEEKLY">{tr('Wochen')}</option>
                            <option value="MONTHLY">{tr('Monate')}</option>
                            <option value="YEARLY">{tr('Jahre')}</option>
                        </NativeSelect>
                    </Field>
                </div>
            )}
            {value?.freq === 'WEEKLY' && vorlage === 'eigene' && (
                <fieldset>
                    <legend className="mb-1.5 text-sm font-medium">{tr('An diesen Tagen')}</legend>
                    <div className="flex flex-wrap gap-1">
                        {WEEKDAYS_SHORT_DE.map((w, i) => {
                            const an = value.byDay?.includes(i) ?? false;
                            return (
                                <button
                                    key={w}
                                    type="button"
                                    aria-pressed={an}
                                    aria-label={WEEKDAYS_DE[i]}
                                    onClick={() => {
                                        const tage = an ? (value.byDay ?? []).filter((d) => d !== i) : [...(value.byDay ?? []), i];
                                        onChange({ ...value, byDay: tage.length ? tage.sort() : [weekday(start)] });
                                    }}
                                    className={cn('size-9 cursor-pointer rounded-full border text-sm focus-visible:outline-2 focus-visible:outline-ring', an ? 'border-primary-mark bg-primary text-primary-foreground' : 'border-border hover:bg-accent')}
                                >
                                    {w}
                                </button>
                            );
                        })}
                    </div>
                </fieldset>
            )}
            {value && (
                <div className="flex flex-wrap items-end gap-3">
                    <Field label={tr('Endet')} id={`${id}-ende`}>
                        <NativeSelect
                            value={ende}
                            onChange={(e) => {
                                const { until: _u, count: _c, ...rest } = value;
                                if (e.target.value === 'datum') onChange({ ...rest, until: start });
                                else if (e.target.value === 'anzahl') onChange({ ...rest, count: 10 });
                                else onChange(rest);
                            }}
                        >
                            <option value="nie">{tr('Nie')}</option>
                            <option value="datum">{tr('Am Datum')}</option>
                            <option value="anzahl">{tr('Nach Anzahl')}</option>
                        </NativeSelect>
                    </Field>
                    {ende === 'datum' && (
                        <Field label={tr('Letzter Tag')} id={`${id}-bis`}>
                            <DatePicker value={value.until ?? null} min={start} onChange={(d) => onChange({ ...value, until: d ?? start })} />
                        </Field>
                    )}
                    {ende === 'anzahl' && (
                        <Field label={tr('Anzahl Termine')} id={`${id}-anzahl`}>
                            <Input type="number" min={1} max={500} value={value.count ?? 10} onChange={(e) => onChange({ ...value, count: Math.max(1, Number(e.target.value) || 1) })} className="w-24" />
                        </Field>
                    )}
                </div>
            )}
            <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
                <RepeatSymbol className="size-4 shrink-0" />
                {describeRecurrence(value, start)}
            </p>
        </fieldset>
    );
}

/* ---------------- Termin bearbeiten ---------------- */

export type EventEditorProps = {
    value: CalendarEvent;
    onChange: (e: CalendarEvent) => void;
    onSave: (e: CalendarEvent) => void;
    onCancel: () => void;
    /** «Löschen» erscheint nur mit diesem Aufruf; Rückfrage macht das Modul */
    onDelete?: () => void;
    /** zusätzliche Felder (z. B. Ressourcen, Teilnehmende) vor der Notiz */
    children?: ReactNode;
    notes?: string;
    onNotesChange?: (s: string) => void;
    className?: string;
};

/** Prüft einen Termin; liefert Fehler je Feld (leer = gültig). */
export function validateEvent(e: CalendarEvent): Partial<Record<'title' | 'date' | 'end', string>> {
    const f: Partial<Record<'title' | 'date' | 'end', string>> = {};
    if (!e.title.trim()) f.title = tr('Titel angeben.');
    if (!e.date) f.date = tr('Tag wählen.');
    if (e.start && e.end && minutesOf(e.end) <= minutesOf(e.start)) f.end = tr('«Bis» muss nach «Von» liegen.');
    if (e.endDate && e.endDate < e.date) f.date = tr('Der letzte Tag liegt vor dem ersten.');
    return f;
}

export function EventEditor({ value, onChange, onSave, onCancel, onDelete, children, notes, onNotesChange, className }: EventEditorProps) {
    useUiLanguage();
    const id = useId();
    const [versucht, setVersucht] = useState(false);
    const fehler = versucht ? validateEvent(value) : {};
    const ganztaegig = !value.start;
    return (
        <form
            data-edx="termine"
            data-slot="event-editor"
            noValidate
            className={cn('grid gap-4', className)}
            onSubmit={(e) => {
                e.preventDefault();
                setVersucht(true);
                if (!Object.keys(validateEvent(value)).length) onSave(value);
            }}
        >
            <Field label={tr('Titel')} required id={`${id}-titel`} error={fehler.title}>
                <Input value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} autoComplete="off" />
            </Field>
            <div className="flex flex-wrap items-end gap-3">
                <Field label={tr('Tag')} required id={`${id}-tag`} error={fehler.date}>
                    <DatePicker value={value.date || null} onChange={(d) => onChange({ ...value, date: d ?? '' })} />
                </Field>
                <Checkbox
                    label={tr('Ganztägig')}
                    checked={ganztaegig}
                    onChange={(e) => onChange(e.target.checked ? { ...value, start: undefined, end: undefined } : { ...value, start: '08:00', end: '09:00' })}
                    className="pb-2"
                />
            </div>
            {!ganztaegig && (
                <div className="flex flex-wrap items-start gap-3">
                    <Field label={tr('Von')} id={`${id}-von`}>
                        <Input
                            type="time"
                            step={300}
                            value={value.start}
                            onChange={(e) => {
                                const alt = value.start && value.end ? minutesOf(value.end) - minutesOf(value.start) : 60;
                                onChange({ ...value, start: e.target.value, end: e.target.value ? timeOf(Math.min(minutesOf(e.target.value) + alt, 23 * 60 + 59)) : value.end });
                            }}
                            className="w-32 font-mono tabular-nums"
                        />
                    </Field>
                    <Field label={tr('Bis')} id={`${id}-bis`} error={fehler.end}>
                        <Input type="time" step={300} value={value.end ?? ''} onChange={(e) => onChange({ ...value, end: e.target.value })} className="w-32 font-mono tabular-nums" />
                    </Field>
                </div>
            )}
            <Field label={tr('Ort')} id={`${id}-ort`}>
                <Input value={value.location ?? ''} onChange={(e) => onChange({ ...value, location: e.target.value || undefined })} />
            </Field>
            {value.date && <RecurrenceEditor value={value.recurrence ?? null} onChange={(r) => onChange({ ...value, recurrence: r })} start={value.date} />}
            <Checkbox label={tr('Provisorisch')} hint={tr('Noch nicht bestätigt; erscheint gestrichelt.')} checked={!!value.tentative} onChange={(e) => onChange({ ...value, tentative: e.target.checked || undefined })} />
            {children}
            {onNotesChange && (
                <Field label={tr('Notiz')} id={`${id}-notiz`}>
                    <Textarea value={notes ?? ''} onChange={(e) => onNotesChange(e.target.value)} />
                </Field>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                {onDelete && (
                    <Button variant="destructive" onClick={onDelete}>
                        {tr('Löschen')}
                    </Button>
                )}
                <div className="ml-auto flex gap-2">
                    <Button variant="outline" onClick={onCancel}>
                        {tr('Abbrechen')}
                    </Button>
                    <Button type="submit">{tr('Speichern')}</Button>
                </div>
            </div>
        </form>
    );
}

/* ---------------- Zeitfenster und Verfügbarkeit ---------------- */

export type TimeSlot = { start: string; end: string; status: 'frei' | 'besetzt' | 'teilweise'; note?: string };

export type SlotPickerProps = {
    slots: TimeSlot[];
    value: string | null;
    onChange: (start: string) => void;
    /** Name der Gruppe, z. B. «Zeitfenster am Dienstag, 16. März» */
    label: string;
    className?: string;
};

const STATUS_TEXT = texts({ frei: 'frei', besetzt: 'besetzt', teilweise: 'teilweise frei' } as const);

/** Zeitfenster wählen (Elterngespräche, Raum buchen). Besetzte Fenster sind sichtbar, aber nicht wählbar. Pfeiltasten wie Optionsfelder. */
export function SlotPicker({ slots, value, onChange, label, className }: SlotPickerProps) {
    useUiLanguage();
    const name = useId();
    return (
        <fieldset data-edx="termine" data-slot="slot-picker" className={cn('grid gap-2', className)}>
            <legend className="mb-1 text-sm font-medium">{label}</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
                {slots.map((s) => {
                    const besetzt = s.status === 'besetzt';
                    const gewaehlt = value === s.start;
                    return (
                        <label
                            key={s.start}
                            className={cn(
                                'flex cursor-pointer flex-col rounded-md border px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-ring',
                                gewaehlt ? 'border-primary-mark bg-primary text-primary-foreground' : besetzt ? 'cursor-not-allowed border-border bg-muted text-muted-foreground line-through decoration-1' : 'border-border hover:bg-accent',
                                s.status === 'teilweise' && !gewaehlt && 'border-dashed',
                            )}
                        >
                            <input type="radio" name={name} value={s.start} checked={gewaehlt} disabled={besetzt} onChange={() => onChange(s.start)} className="sr-only" />
                            <span className="font-mono tabular-nums">
                                {s.start}–{s.end}
                            </span>
                            <span className={cn('text-xs no-underline', !gewaehlt && 'text-muted-foreground')}>
                                {STATUS_TEXT[s.status]}
                                {s.note ? ` · ${s.note}` : ''}
                            </span>
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}

export type BusyBlock = { start: string; end: string; label?: string };
export type AvailabilityRow = { id: string; name: string; hint?: string; busy: BusyBlock[] };

/** Gemeinsame freie Zeitfenster aller Zeilen im Rahmen `from`–`to` mit Dauer `minutes` (Raster `step`). */
export function commonFreeSlots(rows: AvailabilityRow[], from: string, to: string, minutes: number, step = 15): TimeSlot[] {
    const out: TimeSlot[] = [];
    const a = minutesOf(from);
    const b = minutesOf(to);
    for (let s = a; s + minutes <= b; s += Math.max(step, minutes)) {
        const e = s + minutes;
        const belegt = rows.filter((r) => r.busy.some((x) => minutesOf(x.start) < e && minutesOf(x.end) > s)).length;
        out.push({ start: timeOf(s), end: timeOf(e), status: belegt === 0 ? 'frei' : belegt === rows.length ? 'besetzt' : 'teilweise', note: belegt && belegt < rows.length ? tr('{0} von {1}', rows.length - belegt, rows.length) : undefined });
    }
    return out;
}

export type AvailabilityProps = {
    rows: AvailabilityRow[];
    /** sichtbarer Bereich «HH:MM» */
    from: string;
    to: string;
    /** hervorgehobenes Zeitfenster (z. B. gewählter Slot) */
    highlight?: { start: string; end: string };
    caption: string;
    className?: string;
};

/** Belegung je Person, Raum oder Gerät als Balken; jede Zeile nennt ihre belegten Zeiten auch als Text. */
export function Availability({ rows, from, to, highlight, caption, className }: AvailabilityProps) {
    useUiLanguage();
    const a = minutesOf(from);
    const b = minutesOf(to);
    const pos = (t: string) => `${((Math.min(Math.max(minutesOf(t), a), b) - a) / (b - a)) * 100}%`;
    const breite = (s: string, e: string) => `${((Math.min(minutesOf(e), b) - Math.max(minutesOf(s), a)) / (b - a)) * 100}%`;
    const stunden: number[] = [];
    for (let h = Math.ceil(a / 60); h * 60 <= b; h++) stunden.push(h);
    return (
        <figure data-edx="termine" data-slot="availability" className={cn('rounded-lg border border-border bg-card p-3', className)}>
            <figcaption className="mb-2 text-sm font-medium">{caption}</figcaption>
            <div className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-center gap-x-3 gap-y-2 text-sm">
                <span />
                <div className="relative h-4 text-2xs text-muted-foreground" aria-hidden="true">
                    {stunden.map((h) => (
                        <span key={h} className="absolute -translate-x-1/2 font-mono tabular-nums" style={{ left: pos(`${h}:00`) }}>
                            {h}
                        </span>
                    ))}
                </div>
                {rows.map((r) => (
                    <div key={r.id} className="contents">
                        <span className="truncate">
                            {r.name}
                            {r.hint && <span className="block text-xs text-muted-foreground">{r.hint}</span>}
                        </span>
                        <div className="relative h-7 rounded bg-success-soft" role="img" aria-label={`${r.name}: ${r.busy.length ? tr('besetzt {0}, sonst frei', r.busy.map((x) => `${x.start}–${x.end}${x.label ? ` (${x.label})` : ''}`).join(', ')) : tr('ganz frei')}`}>
                            {highlight && <span className="absolute inset-y-0 border-x-2 border-primary-mark bg-primary-mark/15" style={{ left: pos(highlight.start), width: breite(highlight.start, highlight.end) }} />}
                            {r.busy.map((x) => (
                                <span
                                    key={x.start}
                                    title={`${x.start}–${x.end}${x.label ? ` ${x.label}` : ''}`}
                                    className="absolute inset-y-0.5 flex flex-wrap content-start overflow-hidden rounded-sm border border-border bg-muted px-1 text-2xs leading-6 text-muted-foreground"
                                    style={{ left: pos(x.start), width: breite(x.start, x.end), backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 4px, color-mix(in oklab, var(--foreground) 12%, transparent) 4px 6px)' }}
                                >
                                    {/* Passt die Beschriftung nicht ganz, rutscht sie in die abgeschnittene zweite Zeile (#343). */}
                                    <span className="h-6 w-0" />
                                    <span className="whitespace-nowrap">{x.label ?? tr('besetzt')}</span>
                                </span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            <p className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-hidden="true">
                <span className="flex items-center gap-1.5">
                    <span className="inline-block size-3 rounded-sm bg-success-soft" /> {tr('frei')}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="inline-block size-3 rounded-sm border border-border bg-muted" /> {tr('besetzt')}
                </span>
            </p>
        </figure>
    );
}
