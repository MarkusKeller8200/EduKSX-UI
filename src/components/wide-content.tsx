import { useRef, type HTMLAttributes } from 'react';
import { cn } from '../lib/cn';
import { useSidewaysScroll } from '../lib/sideways-scroll';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Rahmen um breite Inhalte (#501, KONZEPT-BAUSTEINE 2.4): Zu breite Inhalte scrollen in ihrem Bereich, nicht die Seite
 * (WCAG 1.4.10). Der Rahmen misst selbst und ist nur dann mit Tab erreichbar und angesagt, wenn er seitlich scrollt.
 * `Table` bringt ihn mit; einzeln für Tabellen aus Markdown, Formeln oder Schemas.
 */

export type WideContentProps = HTMLAttributes<HTMLDivElement> & {
    /** Name für Bildschirmleser, solange der Bereich scrollt, z. B. «Notenschlüssel» (Vorgabe «Breiter Inhalt, seitlich verschiebbar») */
    label?: string;
    /** Andere Vorgabe, wenn `label` fehlt */
    defaultLabel?: string;
};

export function WideContent({ label, defaultLabel = tr('Breiter Inhalt, seitlich verschiebbar'), className, ...rest }: WideContentProps) {
    useUiLanguage();
    const ref = useRef<HTMLDivElement>(null);
    const scrolls = useSidewaysScroll(ref);
    return (
        <div
            ref={ref}
            data-edx="tabelle"
            data-slot="wide-content"
            className={cn('relative w-full overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}
            // Mit eigenem Namen eine Region; der Vorgabetext wäre als Region mehrfach gleich
            {...(scrolls ? { role: label ? 'region' : 'group', 'aria-label': label ?? defaultLabel, tabIndex: 0 } : {})}
            {...rest}
        />
    );
}
