import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button, buttonClasses } from './button';
import { ChevronLeftSymbol, ChevronRightSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Blättern ohne Gesamtzahl (#505, KONZEPT-BAUSTEINE 2.20a): für Protokolle, die beim Lesen wachsen, und für Listen mit
 * Zeiger (`CursorPagination` des Core). Ist die Zahl der Seiten bekannt, `Pagination` nehmen.
 */

type Step = {
    /** Adresse der Seite; als Link, geht auch in neuem Tab. `null`: gibt es nicht */
    href?: string | null;
    /** Statt `href`: Seite im Modul laden */
    onClick?: () => void;
    /** Beschriftung, z. B. «Neuere» bzw. «Ältere» */
    label?: string;
};

export type MorePagesProps = {
    /** Geht es zurück? Vorgabe: ja, wenn `previous.href` gesetzt ist oder `page` grösser als 1 ist */
    hasPrevious?: boolean;
    /** Geht es weiter? Vorgabe: ja, wenn `next.href` gesetzt ist */
    hasNext?: boolean;
    previous: Step;
    next: Step;
    /** Aktuelle Seite ab 1; weglassen beim Blättern mit Zeiger */
    page?: number;
    /** Name des Bereichs für Bildschirmleser, z. B. «Seiten des Protokolls» */
    label?: string;
    className?: string;
};

export function MorePages({ previous, next, page, hasPrevious = Boolean(previous.href) || (page ?? 1) > 1, hasNext = Boolean(next.href), label = tr('Seiten'), className }: MorePagesProps) {
    useUiLanguage();
    const nav = useRef<HTMLElement>(null);
    const clicked = useRef<HTMLButtonElement | null>(null);
    // Am Anfang bzw. Ende sperrt sich der eben gedrückte Knopf und verlöre den Fokus: dann auf den anderen
    useEffect(() => {
        const b = clicked.current;
        if (!b?.disabled) return;
        clicked.current = null;
        if (document.activeElement === b || document.activeElement === document.body) nav.current?.querySelector<HTMLElement>('a, button:not(:disabled)')?.focus();
    }, [hasPrevious, hasNext]);

    if (!hasPrevious && !hasNext) return null;

    const step = ({ href, onClick }: Step, possible: boolean, rel: 'prev' | 'next', content: ReactNode) =>
        possible && href ? (
            <a href={href} rel={rel} className={buttonClasses({ variant: 'outline' })}>
                {content}
            </a>
        ) : (
            <Button
                variant="outline"
                disabled={!possible}
                onClick={(e) => {
                    clicked.current = e.currentTarget;
                    onClick?.();
                }}
            >
                {content}
            </Button>
        );

    return (
        <nav ref={nav} data-edx="seitenweise" data-slot="more-pages" aria-label={label} className={cn('flex flex-wrap items-center justify-between gap-x-3 gap-y-2', className)}>
            {step(
                previous,
                hasPrevious,
                'prev',
                <>
                    <ChevronLeftSymbol />
                    <span>{previous.label ?? tr('Zurück')}</span>
                </>,
            )}
            {page !== undefined && (
                <p aria-live="polite" className="text-sm text-muted-foreground">
                    {tr('Seite {0}', page)}
                </p>
            )}
            {step(
                next,
                hasNext,
                'next',
                <>
                    <span>{next.label ?? tr('Weiter')}</span>
                    <ChevronRightSymbol />
                </>,
            )}
        </nav>
    );
}
