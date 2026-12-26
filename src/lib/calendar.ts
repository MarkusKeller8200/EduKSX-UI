/*
 * Datum und Kalender für die Planner-Bausteine (#150–#153, KONZEPT-BAUSTEINE 2.53–2.56). Ohne Abhängigkeit.
 * Ein Tag ist ein ISO-Text `JJJJ-MM-TT` ohne Zeitzone (wie `DatePicker`), eine Uhrzeit `HH:MM`. Die Woche beginnt am
 * Montag (0 = Montag … 6 = Sonntag), Kalenderwochen nach ISO 8601.
 * Wiederholungen als Teilmenge der iCalendar-Regel (RFC 5545 RRULE): täglich, wöchentlich an Tagen, monatlich, jährlich,
 * mit Intervall, Ende am Datum oder nach Anzahl und Ausnahmen.
 */

import { texts, tr } from './i18n';

export type IsoDate = string;

export const MONTHS_DE = texts(['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']);
export const WEEKDAYS_SHORT_DE = texts(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
export const WEEKDAYS_DE = texts(['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']);

type Parts = { y: number; m: number; d: number };
const pad = (n: number) => String(n).padStart(2, '0');
const parts = (s: IsoDate): Parts => {
    const [y, m, d] = s.slice(0, 10).split('-').map(Number);
    return { y, m, d };
};
const utc = ({ y, m, d }: Parts) => new Date(Date.UTC(y, m - 1, d));
const fromUtc = (dt: Date): IsoDate => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;

/** Heute (Ortszeit des Browsers) als `JJJJ-MM-TT`. */
export function todayIso(now: Date = new Date()): IsoDate {
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isoDate(y: number, m: number, d: number): IsoDate {
    return fromUtc(utc({ y, m, d }));
}

export function dateParts(s: IsoDate): Parts {
    return parts(s);
}

export function addDays(s: IsoDate, n: number): IsoDate {
    const dt = utc(parts(s));
    dt.setUTCDate(dt.getUTCDate() + n);
    return fromUtc(dt);
}

export function addMonths(s: IsoDate, n: number): IsoDate {
    const { y, m, d } = parts(s);
    const ziel = new Date(Date.UTC(y, m - 1 + n, 1));
    const last = new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth() + 1, 0)).getUTCDate();
    return fromUtc(new Date(Date.UTC(ziel.getUTCFullYear(), ziel.getUTCMonth(), Math.min(d, last))));
}

/** 0 = Montag … 6 = Sonntag */
export function weekday(s: IsoDate): number {
    return (utc(parts(s)).getUTCDay() + 6) % 7;
}

export function startOfWeek(s: IsoDate): IsoDate {
    return addDays(s, -weekday(s));
}

/** Anzahl Tage von `a` bis `b` (b − a). */
export function daysBetween(a: IsoDate, b: IsoDate): number {
    return Math.round((utc(parts(b)).getTime() - utc(parts(a)).getTime()) / 86_400_000);
}

/** Kalenderwoche nach ISO 8601. */
export function isoWeek(s: IsoDate): number {
    const donnerstag = addDays(s, 3 - weekday(s));
    const { y } = parts(donnerstag);
    return Math.floor(daysBetween(isoDate(y, 1, 1), donnerstag) / 7) + 1;
}

export function isWeekend(s: IsoDate): boolean {
    return weekday(s) >= 5;
}

/** Alle Tage von `from` bis `to` (beide eingeschlossen). */
export function eachDay(from: IsoDate, to: IsoDate): IsoDate[] {
    const n = daysBetween(from, to);
    return Array.from({ length: Math.max(0, n + 1) }, (_, i) => addDays(from, i));
}

/** Wochen eines Monats als Zeilen zu sieben Tagen, ab Montag (4–6 Zeilen). */
export function monthWeeks(y: number, m: number): IsoDate[][] {
    const first = isoDate(y, m, 1);
    const start = startOfWeek(first);
    const weeks: IsoDate[][] = [];
    for (let w = 0; w < 6; w++) {
        const row = Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i));
        if (w > 3 && parts(row[0]).m !== m) break;
        weeks.push(row);
    }
    return weeks;
}

/** «15.03.2027» */
export function formatDayShort(s: IsoDate): string {
    const { y, m, d } = parts(s);
    return `${pad(d)}.${pad(m)}.${y}`;
}

/** «Montag, 15. März 2027» (ohne Jahr: «Montag, 15. März») */
export function formatDayLong(s: IsoDate, withYear = true): string {
    const { y, m, d } = parts(s);
    return `${tr('{0}, {1}. {2}', WEEKDAYS_DE[weekday(s)], d, MONTHS_DE[m - 1])}${withYear ? ` ${y}` : ''}`;
}

/** «HH:MM» → Minuten seit Mitternacht */
export function minutesOf(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
}

/** Minuten → «HH:MM» */
export function timeOf(minutes: number): string {
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** «08:15–09:00» bzw. «ganztägig» */
export function formatTimeRange(start?: string, end?: string): string {
    if (!start) return tr('ganztägig');
    return end ? `${start}–${end}` : start;
}

/* ---------------- Ferien, Feiertage, schulfreie Tage ---------------- */

/** Markierte Zeitspanne: Ferien, Feiertag oder schulfreier Tag. Die Daten liefert das Modul (Einstellung des Admins, Import .ics). */
export type DayMark = { start: IsoDate; end?: IsoDate; label: string; kind: 'ferien' | 'feiertag' | 'schulfrei' };

export function marksOn(s: IsoDate, marks: DayMark[] = []): DayMark[] {
    return marks.filter((mk) => s >= mk.start && s <= (mk.end ?? mk.start));
}

/* ---------------- Wiederholung (RRULE) ---------------- */

export type RecurrenceFreq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type Recurrence = {
    freq: RecurrenceFreq;
    /** alle n Tage/Wochen/Monate/Jahre (Vorgabe 1) */
    interval?: number;
    /** nur WEEKLY: Wochentage 0 = Montag … 6 = Sonntag (Vorgabe: Wochentag des Starts) */
    byDay?: number[];
    /** letzter möglicher Tag (eingeschlossen) */
    until?: IsoDate;
    /** Anzahl Termine insgesamt */
    count?: number;
    /** ausgelassene Tage (z. B. in den Ferien) */
    exdates?: IsoDate[];
};

const RR_DAYS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Regel als iCalendar-Text, z. B. `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;UNTIL=20280630`. Ausnahmen gehören als EXDATE neben die Regel. */
export function toRRule(r: Recurrence): string {
    const t = [`FREQ=${r.freq}`];
    if (r.interval && r.interval > 1) t.push(`INTERVAL=${r.interval}`);
    if (r.freq === 'WEEKLY' && r.byDay?.length) t.push(`BYDAY=${[...r.byDay].sort().map((d) => RR_DAYS[d]).join(',')}`);
    if (r.until) t.push(`UNTIL=${r.until.replace(/-/g, '')}`);
    else if (r.count) t.push(`COUNT=${r.count}`);
    return t.join(';');
}

/** Liest die unterstützte Teilmenge (FREQ, INTERVAL, BYDAY, UNTIL, COUNT); sonst `null`. */
export function parseRRule(text: string): Recurrence | null {
    const kv = Object.fromEntries(
        text
            .replace(/^RRULE:/i, '')
            .split(';')
            .filter(Boolean)
            .map((p) => p.split('=') as [string, string]),
    );
    const freq = kv.FREQ as RecurrenceFreq;
    if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) return null;
    const r: Recurrence = { freq };
    if (kv.INTERVAL) r.interval = Number(kv.INTERVAL);
    if (kv.BYDAY) {
        const days = kv.BYDAY.split(',').map((d: string) => RR_DAYS.indexOf(d.slice(-2)));
        if (days.some((d: number) => d < 0)) return null;
        r.byDay = days;
    }
    if (kv.UNTIL) {
        const u = /^(\d{4})(\d{2})(\d{2})/.exec(kv.UNTIL);
        if (!u) return null;
        r.until = `${u[1]}-${u[2]}-${u[3]}`;
    }
    if (kv.COUNT) r.count = Number(kv.COUNT);
    return r;
}

const EINHEIT: Record<RecurrenceFreq, [string, string]> = texts({
    DAILY: ['Täglich', 'Tage'],
    WEEKLY: ['Wöchentlich', 'Wochen'],
    MONTHLY: ['Monatlich', 'Monate'],
    YEARLY: ['Jährlich', 'Jahre'],
});

/** Wiederholung in Worten, z. B. «Alle 2 Wochen am Montag und Donnerstag, bis 30.06.2028». */
export function describeRecurrence(r: Recurrence | null | undefined, start?: IsoDate): string {
    if (!r) return tr('Keine Wiederholung');
    const n = r.interval ?? 1;
    let s = n > 1 ? tr('Alle {0} {1}', n, EINHEIT[r.freq][1]) : EINHEIT[r.freq][0];
    if (r.freq === 'WEEKLY') {
        const days = r.byDay?.length ? [...r.byDay].sort() : start ? [weekday(start)] : [];
        if (days.length) {
            const namen = days.map((d) => WEEKDAYS_DE[d]);
            s += tr(' am {0}', namen.length > 1 ? tr('{0} und {1}', namen.slice(0, -1).join(', '), namen[namen.length - 1]) : namen[0]);
        }
    }
    if (r.freq === 'MONTHLY' && start) s += tr(' am {0}.', parts(start).d);
    if (r.freq === 'YEARLY' && start) s += tr(' am {0}. {1}', parts(start).d, MONTHS_DE[parts(start).m - 1]);
    if (r.until) s += tr(', bis {0}', formatDayShort(r.until));
    else if (r.count) s += tr(', {0}-mal', r.count);
    if (r.exdates?.length) s += ` (${r.exdates.length} ${r.exdates.length === 1 ? tr('Ausnahme') : tr('Ausnahmen')})`;
    return s;
}

/**
 * Alle Tage, an denen ein wiederholter Termin stattfindet, im Bereich `from`–`to`. Ohne Regel: nur `start`.
 * Monatlich am 31. fällt in kürzeren Monaten aus (wie RFC 5545). Höchstens 1000 Termine.
 */
export function expandRecurrence(start: IsoDate, r: Recurrence | null | undefined, from: IsoDate, to: IsoDate): IsoDate[] {
    if (!r) return start >= from && start <= to ? [start] : [];
    const out: IsoDate[] = [];
    const n = Math.max(1, r.interval ?? 1);
    const ende = r.until && r.until < to ? r.until : to;
    const ex = new Set(r.exdates ?? []);
    let gezaehlt = 0;
    const nehmen = (d: IsoDate) => {
        gezaehlt++;
        if (d >= from && d <= ende && !ex.has(d)) out.push(d);
    };
    const fertig = (d: IsoDate) => d > ende || (r.count !== undefined && gezaehlt >= r.count) || gezaehlt > 1000;
    if (r.freq === 'DAILY') {
        for (let d = start; !fertig(d); d = addDays(d, n)) nehmen(d);
    } else if (r.freq === 'WEEKLY') {
        const days = r.byDay?.length ? [...r.byDay].sort() : [weekday(start)];
        for (let w = startOfWeek(start); w <= ende && !(r.count !== undefined && gezaehlt >= r.count) && gezaehlt <= 1000; w = addDays(w, 7 * n)) {
            for (const wd of days) {
                const d = addDays(w, wd);
                if (d < start) continue;
                if (fertig(d)) break;
                nehmen(d);
            }
        }
    } else {
        const { d: tag, m: monat } = parts(start);
        for (let i = 0; i < 2000; i++) {
            const basis = addMonths(isoDate(parts(start).y, parts(start).m, 1), r.freq === 'MONTHLY' ? i * n : i * n * 12);
            const { y, m } = parts(basis);
            if (r.freq === 'YEARLY' && m !== monat) continue;
            const d = isoDate(y, m, tag);
            if (parts(d).d !== tag) continue; // Tag gibt es in diesem Monat nicht
            if (fertig(d)) break;
            nehmen(d);
        }
    }
    return out;
}
