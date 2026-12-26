import { cn } from '../lib/cn';
import { buttonClasses } from './button';
import { ChevronLeftSymbol, ChevronRightSymbol } from './symbols';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Seitenweise Anzeige» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.20): Blättern in langen Listen ausserhalb
 * der Tabelle (Mitteilungen, Verlauf). «Zurück»/«Weiter», Seitenzahlen mit «…», die aktuelle Seite ist für
 * Bildschirmleser mit aria-current="page" markiert. Auf dem Handy nur «Seite x von y» zwischen den Pfeilen.
 */

export type PaginationProps = {
    /** aktuelle Seite, ab 1 */
    page: number;
    pageCount: number;
    onPageChange: (page: number) => void;
    /** Seiten links und rechts der aktuellen (Vorgabe 1) */
    siblings?: number;
    label?: string;
    className?: string;
};

/** Seitenzahlen mit Lücken: erste, letzte, die aktuelle und ihre Nachbarn; `'…'` steht für ausgelassene Seiten. */
export function pageRange(page: number, pageCount: number, siblings = 1): (number | '…')[] {
    if (pageCount <= 0) return [];
    const p = Math.min(Math.max(page, 1), pageCount);
    // erste + letzte + aktuelle + Nachbarn + zwei Lücken
    if (pageCount <= 5 + 2 * siblings) return Array.from({ length: pageCount }, (_, i) => i + 1);
    const von = Math.max(2, p - siblings);
    const bis = Math.min(pageCount - 1, p + siblings);
    const liste: (number | '…')[] = [1];
    // Lücke nur, wenn sie mehr als eine Seite verdeckt – sonst die Seite selbst zeigen
    if (von > 3) liste.push('…');
    else for (let i = 2; i < von; i++) liste.push(i);
    for (let i = von; i <= bis; i++) liste.push(i);
    if (bis < pageCount - 2) liste.push('…');
    else for (let i = bis + 1; i < pageCount; i++) liste.push(i);
    liste.push(pageCount);
    return liste;
}

export function Pagination({ page, pageCount, onPageChange, siblings = 1, label = tr('Seiten'), className }: PaginationProps) {
    useUiLanguage();
    if (pageCount <= 1) return null;
    const seiten = pageRange(page, pageCount, siblings);
    const knopf = (aktiv: boolean) => cn(buttonClasses({ variant: aktiv ? 'outline' : 'ghost', size: 'icon' }), 'min-w-9 w-auto px-2', aktiv && 'border-primary-mark font-semibold');
    return (
        <nav data-edx="seitenweise" aria-label={label} data-slot="pagination" className={cn('flex items-center justify-center gap-1', className)}>
            <button type="button" className={buttonClasses({ variant: 'ghost' })} onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
                <ChevronLeftSymbol />
                <span>{tr('Zurück')}</span>
            </button>
            <ul className="hidden items-center gap-1 sm:flex">
                {seiten.map((s, i) =>
                    s === '…' ? (
                        <li key={`l${i}`} aria-hidden="true" className="px-2 text-muted-foreground">
                            …
                        </li>
                    ) : (
                        <li key={s}>
                            <button
                                type="button"
                                className={knopf(s === page)}
                                aria-current={s === page ? 'page' : undefined}
                                aria-label={tr('Seite {0}', s)}
                                onClick={() => s !== page && onPageChange(s)}
                            >
                                {s}
                            </button>
                        </li>
                    ),
                )}
            </ul>
            <p className="text-sm whitespace-nowrap text-muted-foreground sm:hidden" aria-live="polite">
                {tx('Seite {0} von', page)} {pageCount}
            </p>
            <button type="button" className={buttonClasses({ variant: 'ghost' })} onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>
                <span>{tr('Weiter')}</span>
                <ChevronRightSymbol />
            </button>
        </nav>
    );
}
