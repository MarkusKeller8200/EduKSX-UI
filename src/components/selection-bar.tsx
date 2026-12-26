import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Leiste für ausgewählte Einträge» (Daten anzeigen, KONZEPT-BAUSTEINE 2.83): Sammelaktionen für Karten, Listen und
 * Dateien, auch unter einer `DataTable` (`onSelectedChange`). Erscheint erst mit einer Auswahl und nennt immer, wie viele
 * Einträge betroffen sind.
 */

export type SelectionBarProps = {
    /** Anzahl ausgewählter Einträge; bei 0 ist nichts zu sehen */
    count: number;
    /** Anzahl aller Einträge, die zur Suche und den Filtern passen (auch auf anderen Seiten) */
    total?: number;
    /** Bietet «Alle 120 auswählen» an, solange nicht alle gewählt sind */
    onSelectAll?: () => void;
    onClear: () => void;
    /** Knöpfe der Sammelaktionen; Gefährliches zuletzt und mit Rückfrage */
    children: ReactNode;
    /** Bleibt beim Scrollen unten sichtbar, über einer klebenden `AppFooter` */
    sticky?: boolean;
    label?: string;
    className?: string;
};

export function SelectionBar({ count, total, onSelectAll, onClear, children, sticky = false, label = tr('Aktionen für die Auswahl'), className }: SelectionBarProps) {
    useUiLanguage();
    const text = count === 0 ? '' : total === undefined ? tr('{0} ausgewählt', count) : tr('{0} von {1} ausgewählt', count, total);
    return (
        <section
            data-edx="auswahlleiste"
            data-slot="selection-bar"
            aria-label={label}
            className={cn(
                count > 0 && 'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-card px-3 py-2 text-card-foreground shadow-card',
                count > 0 && sticky && 'sticky bottom-[calc(var(--app-footer-height,0px)+0.75rem)] z-(--layer-sticky)',
                className,
            )}
        >
            {/* bleibt immer im Dokument, damit die erste Auswahl angesagt wird */}
            <p role="status" className={cn('text-sm font-medium tabular-nums', count === 0 && 'sr-only')}>
                {text}
            </p>
            {count > 0 && (
                <>
                    <div className="flex flex-wrap gap-2">{children}</div>
                    <div className="ml-auto flex flex-wrap gap-2">
                        {onSelectAll && total !== undefined && count < total && (
                            <Button variant="ghost" size="sm" onClick={onSelectAll}>
                                {tx('Alle {0} auswählen', total)}
                            </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={onClear}>
                            {tr('Auswahl aufheben')}
                        </Button>
                    </div>
                </>
            )}
        </section>
    );
}
