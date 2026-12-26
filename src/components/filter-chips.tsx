import { useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { Button, IconButton } from './button';
import { XSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Aktive Filter» (Daten anzeigen, KONZEPT-BAUSTEINE 2.82): zeigt, was eine Liste gerade einschränkt, und nimmt
 * es einzeln oder ganz weg. Ersetzt die Filterfelder nicht, sondern macht sie sichtbar, wenn sie zugeklappt sind.
 */

export type ActiveFilter = {
    id: string;
    /** Feld, z. B. «Standort» */
    label: string;
    /** gewählter Wert als Text, z. B. «Schulhaus Nord» oder «3 gewählt» */
    value: string;
};

export type FilterChipsProps = {
    filters: ActiveFilter[];
    onRemove: (id: string) => void;
    onClear: () => void;
    /** Name der Liste, Vorgabe «Aktive Filter» */
    label?: string;
    className?: string;
};

export function FilterChips({ filters, onRemove, onClear, label = tr('Aktive Filter'), className }: FilterChipsProps) {
    useUiLanguage();
    const rahmen = useRef<HTMLDivElement>(null);
    const [ansage, setAnsage] = useState('');
    const entfernen = (f: ActiveFilter, i: number) => {
        // Fokus zuerst auf den Nachbarn, sonst ginge er mit dem Knopf verloren; beim letzten auf den Rahmen
        const knoepfe = rahmen.current?.querySelectorAll<HTMLElement>('[data-slot="filter-chip"] button');
        (knoepfe?.[i + 1] ?? knoepfe?.[i - 1] ?? rahmen.current)?.focus();
        setAnsage(tr('Filter {0}: {1} entfernt', f.label, f.value));
        onRemove(f.id);
    };
    const alle = () => {
        rahmen.current?.focus();
        setAnsage(tr('Alle Filter entfernt'));
        onClear();
    };
    return (
        <div ref={rahmen} data-edx="aktive-filter" data-slot="filter-chips" role="group" aria-label={label} tabIndex={-1} className={cn('outline-none', className)}>
            {filters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    <ul aria-label={label} className="contents">
                        {filters.map((f, i) => (
                            <li key={f.id} data-edx="aktive-filter" data-slot="filter-chip" className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-md border border-border bg-secondary pl-2.5 text-sm text-secondary-foreground">
                                <span className="min-w-0 truncate">
                                    {f.label}: <span className="font-medium">{f.value}</span>
                                </span>
                                <IconButton label={tr('Filter {0}: {1} entfernen', f.label, f.value)} icon={<XSymbol />} size="icon-sm" onClick={() => entfernen(f, i)} />
                            </li>
                        ))}
                    </ul>
                    {filters.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={alle}>
                            {tr('Alle Filter entfernen')}
                        </Button>
                    )}
                </div>
            )}
            <span className="sr-only" role="status">
                {ansage}
            </span>
        </div>
    );
}
