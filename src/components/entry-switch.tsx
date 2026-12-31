import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { buttonClasses, IconButton } from './button';
import { DropdownMenu } from './menu';
import { CheckSymbol, ChevronLeftSymbol, ChevronRightSymbol } from './symbols';

/*
 * Baustein «Eintrag wechseln» (KONZEPT-BAUSTEINE 2.94, #478): vorheriger, nächster oder aus der Liste gewählter Eintrag derselben
 * Art, ohne Umweg über die Übersicht. Für das freie Blättern; wer eine Liste der Reihe nach abarbeitet, nutzt `WorklistBar`.
 */

export type EntrySwitchItem = { id: string; name: string };

/** Vorheriger und nächster Eintrag in der Reihenfolge der Liste; am Rand `null`. */
export function neighbours<T extends { id: string }>(entries: T[], current: string): { previous: T | null; next: T | null } {
    const i = entries.findIndex((e) => e.id === current);
    return { previous: i > 0 ? entries[i - 1]! : null, next: i >= 0 ? (entries[i + 1] ?? null) : null };
}

export type EntrySwitchProps = {
    /** Alle Einträge in der Reihenfolge der Liste (nach Filter und Sortierung); mit weniger als zwei erscheint nichts */
    entries: EntrySwitchItem[];
    current: string;
    onSelect: (id: string) => void;
    /** Text des Knopfs in der Mitte, z. B. «Klasse wechseln»; Vorgabe «Eintrag wechseln» */
    label?: string;
    /** Name des Menüs mit allen Einträgen, z. B. «Klassen» */
    listLabel?: string;
    /** Namen der Pfeile, z. B. «Nächste Klasse» und «Keine nächste Klasse» */
    texts?: Partial<Record<'previous' | 'next' | 'noPrevious' | 'noNext', string>>;
    /** Der nächste Eintrag lädt: alles gesperrt */
    busy?: boolean;
    /** ohne Rahmen, wenn der Behälter schon einen hat */
    quiet?: boolean;
    className?: string;
};

export function EntrySwitch({ entries, current, onSelect, label = tr('Eintrag wechseln'), listLabel = tr('Einträge'), texts = {}, busy = false, quiet = false, className }: EntrySwitchProps) {
    useUiLanguage();
    if (entries.length < 2) return null;
    const { previous, next } = neighbours(entries, current);
    const variant = quiet ? 'ghost' : 'outline';
    // gesperrt, aber weiter erreichbar: Nach dem Wechsel zum letzten Eintrag bleibt der Fokus auf dem Pfeil
    const pfeil = (ziel: EntrySwitchItem | null, ja: string, nein: string, icon: ReactNode) => (
        <IconButton variant={variant} label={ziel ? `${ja}: ${ziel.name}` : nein} icon={icon} aria-disabled={!ziel || busy || undefined} onClick={() => ziel && !busy && onSelect(ziel.id)} />
    );
    return (
        <div data-edx="eintrag-wechseln" data-slot="entry-switch" role="group" aria-label={label} aria-busy={busy || undefined} className={cn('flex items-center', !quiet && 'gap-2', className)}>
            {pfeil(previous, texts.previous ?? tr('Vorheriger Eintrag'), texts.noPrevious ?? tr('Kein vorheriger Eintrag'), <ChevronLeftSymbol />)}
            <DropdownMenu
                trigger={label}
                label={listLabel}
                align="end"
                triggerClassName={quiet ? buttonClasses({ variant: 'ghost' }) : undefined}
                items={entries.map((e) => ({
                    id: e.id,
                    label: e.id === current ? tr('{0} (geöffnet)', e.name) : e.name,
                    icon: e.id === current ? <CheckSymbol /> : <span className="size-4" />,
                    onSelect: () => {
                        if (e.id !== current && !busy) onSelect(e.id);
                    },
                }))}
            />
            {pfeil(next, texts.next ?? tr('Nächster Eintrag'), texts.noNext ?? tr('Kein nächster Eintrag'), <ChevronRightSymbol />)}
        </div>
    );
}
