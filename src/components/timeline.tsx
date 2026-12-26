import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Zeitleiste» (Daten anzeigen, KONZEPT-BAUSTEINE 2.43): Verlauf mit Datum, z. B. Versionen, Änderungen,
 * Status einer Bestellung – neueste oben. Eintrag mit Datum (<time>), Titel, Beschreibung; Punkt in der Farbe nach
 * Art (Erfolg, Warnung, Hinweis), die Art steht zusätzlich als Text für Bildschirmleser. Für Änderungen an
 * Datensätzen mit Feldern gibt es `HistoryList` (Ansicht «Verlauf»).
 */

export type TimelineTone = 'default' | 'success' | 'warning' | 'info' | 'destructive';
export type TimelineEntry = { id: string; title: ReactNode; date: string; dateLabel?: string; description?: ReactNode; tone?: TimelineTone };

const DOT: Record<TimelineTone, string> = {
    default: 'bg-muted-foreground/60',
    success: 'bg-success',
    warning: 'bg-warning',
    info: 'bg-info',
    destructive: 'bg-destructive',
};
const TONE_TEXT: Record<TimelineTone, string> = texts({ default: '', success: 'Erfolg', warning: 'Warnung', info: 'Hinweis', destructive: 'Fehler' });

/** Neueste zuerst (ISO-Datum). */
export function sortTimeline(entries: TimelineEntry[]): TimelineEntry[] {
    return [...entries].sort((a, b) => b.date.localeCompare(a.date));
}

/** ISO-Datum als TT.MM.JJJJ (mit Zeit TT.MM.JJJJ HH:MM). */
export function formatTimelineDate(iso: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(iso);
    if (!m) return iso;
    return `${m[3]}.${m[2]}.${m[1]}${m[4] ? ` ${m[4]}:${m[5]}` : ''}`;
}

export function Timeline({ entries, label, sort = true, className }: { entries: TimelineEntry[]; label?: string; sort?: boolean; className?: string }) {
    useUiLanguage();
    const list = sort ? sortTimeline(entries) : entries;
    return (
        <ol data-edx="zeitleiste" data-slot="timeline" aria-label={label} className={cn('relative ml-1.5 grid gap-5 border-l border-border pl-5', className)}>
            {list.map((e) => {
                const tone = e.tone ?? 'default';
                return (
                    <li key={e.id} className="relative grid gap-0.5">
                        <span className={cn('absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-background', DOT[tone])} aria-hidden="true" />
                        <time dateTime={e.date} className="text-xs text-muted-foreground tabular-nums">
                            {e.dateLabel ?? formatTimelineDate(e.date)}
                        </time>
                        <span className="text-sm font-medium text-foreground">
                            {TONE_TEXT[tone] && <span className="sr-only">{TONE_TEXT[tone]}: </span>}
                            {e.title}
                        </span>
                        {e.description && <span className="text-sm text-muted-foreground">{e.description}</span>}
                    </li>
                );
            })}
        </ol>
    );
}
