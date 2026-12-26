import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Knopfgruppe» (Eingabe, KONZEPT-BAUSTEINE 2.25): zusammengehörende Knöpfe ohne Abstand, z. B. Export
 * CSV / Excel mit Menü «Weitere», Ansicht Liste / Kacheln (aria-pressed) oder Textformat Fett / Kursiv (Ein/Aus).
 * Die Knöpfe sind gewöhnliche `Button` (Variante `outline`); die Gruppe verbindet die Ränder und benennt sich
 * (role="group"). Für eine Auswahl aus Optionen mit Leiste siehe `ToggleGroup` (2.22).
 */

export type ButtonGroupProps = {
    /** Name der Gruppe für Bildschirmleser, z. B. «Exportieren» */
    label: string;
    children: ReactNode;
    /** Vorgabe nebeneinander; `vertical` untereinander, z. B. am Rand einer Zeichenfläche */
    orientation?: 'horizontal' | 'vertical';
    className?: string;
};

export function ButtonGroup({ label, children, orientation = 'horizontal', className }: ButtonGroupProps) {
    return (
        <div
            data-edx="knopfgruppe"
            role="group"
            aria-label={label}
            data-slot="button-group"
            data-orientation={orientation}
            className={cn(
                'inline-flex items-stretch',
                // Ränder verbinden: innere Ecken gerade, Rahmen nicht doppelt; Fokus liegt oben
                orientation === 'vertical'
                    ? 'flex-col [&>*:not(:first-child)]:-mt-px [&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none [&>*:not(:first-child)_button]:rounded-t-none [&>*:not(:last-child)_button]:rounded-b-none'
                    : '[&>*:not(:first-child)]:-ml-px [&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none [&>*:not(:first-child)_button]:rounded-l-none [&>*:not(:last-child)_button]:rounded-r-none',
                '[&_button:focus-visible]:relative [&_button:focus-visible]:z-(--layer-raised) [&>button:focus-visible]:z-(--layer-raised)',
                className,
            )}
        >
            {children}
        </div>
    );
}
