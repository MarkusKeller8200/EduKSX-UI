import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Scrollbereich» (Daten anzeigen, KONZEPT-BAUSTEINE 2.44): Bereich mit fester Höhe oder Breite und
 * schmaler, einheitlicher Bildlaufleiste (Farbe border). Mit Tab erreichbar und mit Pfeiltasten scrollbar
 * (role="region" mit Namen, WCAG 2.1.1), Fokusrahmen sichtbar. Nur, wo die Seite sonst zu lang würde – nie ganze
 * Seiten in Scrollbereiche packen; auf dem Handy lieber die Seite scrollen lassen.
 */

export function ScrollArea({
    children,
    label,
    orientation = 'vertical',
    className,
}: {
    children: ReactNode;
    /** Name des Bereichs für Bildschirmleser, z. B. «Klassenliste» */
    label: string;
    orientation?: 'vertical' | 'horizontal' | 'both';
    className?: string;
}) {
    return (
        <div
            data-edx="scrollbereich"
            data-slot="scroll-area"
            role="region"
            aria-label={label}
            tabIndex={0}
            className={cn(
                'rounded-md border border-border [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                orientation === 'vertical' && 'overflow-x-hidden overflow-y-auto overscroll-contain',
                orientation === 'horizontal' && 'overflow-x-auto overflow-y-hidden',
                orientation === 'both' && 'overflow-auto',
                className,
            )}
        >
            {children}
        </div>
    );
}
