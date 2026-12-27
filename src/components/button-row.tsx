import type { CSSProperties, ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Knopfreihe» (KONZEPT-BAUSTEINE 2.25a, GUIDELINE §3, #445): Knöpfe nebeneinander sind gleich breit und gleich hoch.
 * Auf dem Handy stehen sie untereinander, die Hauptaktion (zuletzt im Code) oben. Für verbundene Knöpfe siehe `ButtonGroup`.
 */

export type ButtonRowProps = {
    children: ReactNode;
    /** Auf dem Handy untereinander (Vorgabe); `false` in Tabellen und engen Zeilen */
    stack?: boolean;
    /** Mindestbreite je Knopf, z. B. `7rem`: damit die Knöpfe in einer Tabelle auch über die Zeilen fluchten */
    minWidth?: string;
    className?: string;
};

export function ButtonRow({ children, stack = true, minWidth, className }: ButtonRowProps) {
    // `hidden` von aussen: Die Anzeigeart je Breite muss auch weg, sonst erscheint die Reihe ab `sm` wieder
    const versteckt = className?.split(/\s+/).includes('hidden');
    return (
        <div
            data-edx="button"
            data-slot="button-row"
            // Nie schmaler als die längste Beschriftung; `minWidth` gilt am Knopf, nicht an der Spalte
            style={{ gridAutoColumns: 'minmax(max-content, 1fr)', '--knopf-min': minWidth } as CSSProperties}
            className={cn(
                'gap-2 [&>*]:w-full',
                stack ? 'w-full flex-col-reverse sm:w-auto sm:grid-flow-col' : 'grid-flow-col',
                !versteckt && (stack ? 'flex sm:inline-grid' : 'inline-grid'),
                minWidth && '[&>*]:min-w-(--knopf-min)',
                className,
            )}
        >
            {children}
        </div>
    );
}
