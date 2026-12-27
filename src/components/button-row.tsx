import type { ReactNode } from 'react';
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
    return (
        <div
            data-edx="button"
            data-slot="button-row"
            style={{ gridAutoColumns: `minmax(${minWidth ?? 'max-content'}, 1fr)` }}
            className={cn(
                'gap-2 [&>*]:w-full',
                stack ? 'flex w-full flex-col-reverse sm:inline-grid sm:w-auto sm:grid-flow-col' : 'inline-grid grid-flow-col',
                className,
            )}
        >
            {children}
        </div>
    );
}
