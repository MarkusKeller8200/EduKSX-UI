import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { WEEKDAYS_DE, WEEKDAYS_SHORT_DE } from '../lib/calendar';
import { VALUE_COLOR_CLASSES, type ValueColor } from './badge';
import { WarningSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Stundenplan» (Planner, KONZEPT-BAUSTEINE 2.56, #153): Raster Lektionen × Tage (Montag bis Freitag,
 * optional Samstag), Pausen als eigene Zeile, Doppellektionen über mehrere Zeilen. Drei Sichten aus denselben Daten:
 * Klasse, Lehrperson, Raum (`timetableFor`). Jede Zelle nennt die beiden anderen Angaben (Klassensicht: Lehrperson und
 * Raum). Zwei Lektionen im selben Feld sind ein Konflikt und stehen mit Symbol und Text da. Druck nach den
 * Druckregeln (KONZEPT-TOKENS §5b): hell, A4 quer, Tabellenkopf wiederholt; Bedienung mit `data-print="hide"`.
 * Schmal (unter `md`) zeigt der Plan je Tag eine Liste.
 */

export type TimetablePeriod = { nr: number; start: string; end: string } | { pause: true; label: string; start: string; end: string };

export type TimetableEntry = {
    id: string;
    /** 0 = Montag … 5 = Samstag */
    day: number;
    /** Nummer der ersten Lektion */
    period: number;
    /** Anzahl Lektionen (Doppellektion = 2) */
    span?: number;
    subject: string;
    /** Kürzel des Fachs, z. B. «M» */
    short?: string;
    className: string;
    teacher: string;
    room: string;
    color?: ValueColor;
    /** z. B. «nur gerade Wochen», «fällt aus» */
    note?: string;
    cancelled?: boolean;
};

export type TimetableView = 'klasse' | 'lehrperson' | 'raum';
export const TIMETABLE_VIEW_LABELS: Record<TimetableView, string> = texts({ klasse: 'Klasse', lehrperson: 'Lehrperson', raum: 'Raum' });

const SCHLUESSEL: Record<TimetableView, (e: TimetableEntry) => string> = { klasse: (e) => e.className, lehrperson: (e) => e.teacher, raum: (e) => e.room };

/** Lektionen einer Klasse, Lehrperson oder eines Raums. */
export function timetableFor(entries: TimetableEntry[], view: TimetableView, key: string): TimetableEntry[] {
    return entries.filter((e) => SCHLUESSEL[view](e) === key);
}

/** Alle Werte einer Sicht (für die Auswahl), sortiert. */
export function timetableKeys(entries: TimetableEntry[], view: TimetableView): string[] {
    return [...new Set(entries.map(SCHLUESSEL[view]))].sort((a, b) => a.localeCompare(b, 'de'));
}

/** Konflikte: mehr als eine Lektion im selben Feld (gleicher Tag, überlappende Lektionen). */
export function timetableConflicts(entries: TimetableEntry[]): [TimetableEntry, TimetableEntry][] {
    const out: [TimetableEntry, TimetableEntry][] = [];
    for (let i = 0; i < entries.length; i++)
        for (let j = i + 1; j < entries.length; j++) {
            const a = entries[i];
            const b = entries[j];
            if (a.day !== b.day || a.cancelled || b.cancelled) continue;
            const a1 = a.period + (a.span ?? 1) - 1;
            const b1 = b.period + (b.span ?? 1) - 1;
            if (a.period <= b1 && b.period <= a1) out.push([a, b]);
        }
    return out;
}

export type TimetableProps = {
    periods: TimetablePeriod[];
    /** schon gefiltert (`timetableFor`) */
    entries: TimetableEntry[];
    view: TimetableView;
    /** Titel, z. B. «Klasse 2a · SJ 27/28» */
    caption: ReactNode;
    /** 5 (Mo–Fr, Vorgabe) oder 6 (mit Samstag) */
    days?: 5 | 6;
    onEntrySelect?: (e: TimetableEntry) => void;
    className?: string;
};

function zusatz(e: TimetableEntry, view: TimetableView): string {
    if (view === 'klasse') return `${e.teacher} · ${e.room}`;
    if (view === 'lehrperson') return `${e.className} · ${e.room}`;
    return `${e.className} · ${e.teacher}`;
}

/** Name der Karte: zuerst der sichtbare Text in derselben Reihenfolge (WCAG 2.5.3), dann Tag und Zeit. */
function zelleName(e: TimetableEntry, view: TimetableView, p: TimetablePeriod & { nr: number }, end: string, titel: string, konflikt: boolean) {
    const teile = [titel, zusatz(e, view)];
    if (e.note) teile.push(e.note);
    if (e.cancelled) teile.push(tr('fällt aus'));
    if (konflikt) teile.push(tr('Konflikt'));
    if (titel !== e.subject) teile.push(e.subject);
    teile.push(`${WEEKDAYS_DE[e.day]} ${p.start}–${end}`);
    return teile.join(', ');
}

export function Timetable({ periods, entries, view, caption, days = 5, onEntrySelect, className }: TimetableProps) {
    useUiLanguage();
    const lektionen = periods.filter((p): p is TimetablePeriod & { nr: number } => 'nr' in p);
    const endeVon = (nr: number, span = 1) => lektionen.find((p) => p.nr === nr + span - 1)?.end ?? lektionen.find((p) => p.nr === nr)?.end ?? '';
    const konflikte = timetableConflicts(entries);
    const imKonflikt = new Set(konflikte.flat().map((e) => e.id));
    const tage = Array.from({ length: days }, (_, i) => i);
    // Zeilen (auch Pausen), die eine Doppellektion darüber überdeckt: `Zeile-Tag`
    const zeileVon = (nr: number) => periods.findIndex((p) => 'nr' in p && p.nr === nr);
    const zeilenVon = (e: TimetableEntry) => {
        let rows = 0;
        let gezaehlt = 0;
        for (let i = zeileVon(e.period); i >= 0 && i < periods.length && gezaehlt < (e.span ?? 1); i++) {
            rows++;
            if ('nr' in periods[i]) gezaehlt++;
        }
        return rows;
    };
    const belegt = new Set<string>();
    for (const e of entries) for (let k = 1; k < zeilenVon(e); k++) belegt.add(`${zeileVon(e.period) + k}-${e.day}`);

    const karte = (e: TimetableEntry, p: TimetablePeriod & { nr: number }, kurz = false) => {
        const c = VALUE_COLOR_CLASSES[e.color ?? 'slate'] ?? VALUE_COLOR_CLASSES.slate;
        const ende = endeVon(e.period, e.span);
        const titel = kurz && e.short ? e.short : e.subject;
        // Leerzeichen zwischen den Zeilen: ohne sie wird der sichtbare Text zu einem Wort zusammengezogen
        const inhalt = (
            <>
                <span className={cn('block font-semibold', e.cancelled && 'line-through')}>{titel}</span>{' '}
                <span className="block truncate text-2xs opacity-90">{zusatz(e, view)}</span>{' '}
                {e.note && <span className="block truncate text-2xs italic">{e.note}</span>}{' '}
                {e.cancelled && <span className="block text-2xs font-medium">{tr('fällt aus')}</span>}{' '}
                {imKonflikt.has(e.id) && (
                    <span className="mt-0.5 flex items-center gap-1 text-2xs font-medium">
                        <WarningSymbol className="size-3" /> {tr('Konflikt')}
                    </span>
                )}
            </>
        );
        const klassen = cn('block h-full w-full min-w-0 overflow-hidden rounded-md border px-1.5 py-1 text-left text-xs', c.badge, e.cancelled && 'border-dashed opacity-80', imKonflikt.has(e.id) && 'border-2 border-warning');
        return onEntrySelect ? (
            <button key={e.id} type="button" aria-label={zelleName(e, view, p, ende, titel, imKonflikt.has(e.id))} onClick={() => onEntrySelect(e)} className={cn(klassen, 'cursor-pointer hover:brightness-95 focus-visible:outline-2 focus-visible:outline-ring')}>
                {inhalt}
            </button>
        ) : (
            <div key={e.id} className={klassen}>
                {inhalt}
            </div>
        );
    };

    return (
        <div data-edx="stundenplan" data-slot="timetable" className={cn('space-y-3', className)}>
            {/* Stundenplan druckt quer (KONZEPT-TOKENS §5b) */}
            <style>{'@media print { @page { size: A4 landscape; } }'}</style>
            {konflikte.length > 0 && (
                <p role="status" className="flex items-start gap-2 rounded-md border border-warning bg-warning-soft px-3 py-2 text-sm text-foreground">
                    <WarningSymbol className="mt-0.5 size-4 shrink-0" />
                    <span>
                        <span className="font-medium">{konflikte.length === 1 ? tr('1 Konflikt') : tr('{0} Konflikte', konflikte.length)}:</span>{' '}
                        {konflikte.map(([a, b]) => tr('{0} {1}. Lektion: {2} und {3}', WEEKDAYS_DE[a.day], a.period, a.subject, b.subject)).join('; ')}
                    </span>
                </p>
            )}
            {/* breit und Druck: Raster */}
            <div className="hidden overflow-x-auto rounded-lg border border-border md:block print:block print:overflow-visible">
                <table className="w-full min-w-[40rem] table-fixed border-collapse text-sm">
                    <caption className="border-b border-border px-3 py-2 text-left font-semibold">{caption}</caption>
                    <thead className="bg-muted/50">
                        <tr>
                            <th scope="col" className="w-24 px-2 py-2 text-left font-medium">
                                {tr('Lektion')}
                            </th>
                            {tage.map((t) => (
                                <th key={t} scope="col" abbr={WEEKDAYS_DE[t]} className="px-2 py-2 text-left font-medium">
                                    <span className="lg:hidden">{WEEKDAYS_SHORT_DE[t]}</span>
                                    <span className="hidden lg:inline">{WEEKDAYS_DE[t]}</span>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {periods.map((p, z) =>
                            'pause' in p ? (
                                <tr key={`pause-${p.start}`} className="border-t border-border bg-muted/40">
                                    <th scope="row" className="px-2 py-1 text-left text-xs font-normal text-muted-foreground">
                                        {p.label}
                                        <span className="block font-mono tabular-nums">
                                            {p.start}–{p.end}
                                        </span>
                                    </th>
                                    {tage.map((t) => (belegt.has(`${z}-${t}`) ? null : <td key={t} className="border-l border-border" />))}
                                </tr>
                            ) : (
                                <tr key={p.nr} className="border-t border-border">
                                    <th scope="row" className="px-2 py-1.5 text-left align-top font-medium">
                                        {p.nr}.
                                        <span className="block font-mono text-2xs font-normal tabular-nums text-muted-foreground">
                                            {p.start}–{p.end}
                                        </span>
                                    </th>
                                    {tage.map((t) => {
                                        if (belegt.has(`${z}-${t}`)) return null;
                                        const hier = entries.filter((e) => e.day === t && e.period === p.nr);
                                        const rows = Math.max(1, ...hier.map(zeilenVon));
                                        return (
                                            <td key={t} rowSpan={rows > 1 ? rows : undefined} className="h-14 border-l border-border p-1 align-top">
                                                <div className={cn('grid h-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1', hier.length > 1 && 'grid-cols-[repeat(2,minmax(0,1fr))]')}>{hier.map((e) => karte(e, p))}</div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ),
                        )}
                    </tbody>
                </table>
            </div>
            {/* schmal: je Tag eine Liste */}
            <div className="space-y-3 md:hidden print:hidden" data-print="hide">
                <p className="font-semibold">{caption}</p>
                {tage.map((t) => {
                    const hier = entries.filter((e) => e.day === t).sort((a, b) => a.period - b.period);
                    return (
                        <section key={t} aria-label={WEEKDAYS_DE[t]}>
                            <h4 className="mb-1 text-sm font-semibold">{WEEKDAYS_DE[t]}</h4>
                            {hier.length ? (
                                <ul className="grid gap-1.5">
                                    {hier.map((e) => {
                                        const p = lektionen.find((q) => q.nr === e.period)!;
                                        return (
                                            <li key={e.id} className="grid grid-cols-[4.5rem_1fr] items-stretch gap-2">
                                                <span className="pt-1 font-mono text-xs tabular-nums text-muted-foreground">
                                                    {p?.start}
                                                    <span className="block">{(e.span ?? 1) > 1 ? `${e.period}.–${e.period + (e.span ?? 1) - 1}.` : `${e.period}.`} L.</span>
                                                </span>
                                                {p && karte(e, p)}
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">{tr('Keine Lektionen.')}</p>
                            )}
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
