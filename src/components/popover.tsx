import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { SIDE_CLASSES, useKeepInView } from '../lib/placement';

/*
 * Baustein «Popover» (Rückmeldung, KONZEPT-BAUSTEINE 2.14): kleines Fenster an einem Knopf für Hilfe, einen Filter
 * oder eine kurze Auswahl. Öffnet per Klick (Enter, Leertaste), schliesst mit Esc, Klick daneben oder einem Knopf darin;
 * der Fokus geht danach zurück zum Knopf. Nicht modal: die Seite bleibt bedienbar. Für längere Inhalte Dialog oder
 * Seitenpanel verwenden.
 */

type TriggerProps = { 'aria-expanded'?: boolean; 'data-state'?: 'open' | 'closed'; 'aria-controls'?: string; 'aria-haspopup'?: 'dialog'; onClick?: (e: unknown) => void };

export type PopoverProps = {
    /** Genau ein Knopf, der das Popover öffnet */
    trigger: ReactElement<TriggerProps>;
    /** Inhalt; als Funktion bekommt er `close`, z. B. für «Übernehmen» */
    children: ReactNode | ((close: () => void) => ReactNode);
    /** Name des Fensters für Bildschirmleser (Vorgabe: Text des Knopfs reicht nicht immer) */
    label: string;
    /** Bevorzugte Seite; ohne Platz dort öffnet das Fenster gegenüber */
    side?: 'bottom' | 'top';
    align?: 'start' | 'end';
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
};

const FOKUSSIERBAR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Popover({ trigger, children, label, side = 'bottom', align = 'start', open: offenVon, onOpenChange, className }: PopoverProps) {
    const [eigen, setEigen] = useState(false);
    const open = offenVon ?? eigen;
    const setOpen = (o: boolean) => {
        if (offenVon === undefined) setEigen(o);
        onOpenChange?.(o);
    };
    const id = useId();
    const rahmen = useRef<HTMLSpanElement>(null);
    const fenster = useRef<HTMLDivElement>(null);
    const zurueck = useRef(false);
    useKeepInView(fenster, open, side);

    const close = () => {
        zurueck.current = true;
        setOpen(false);
    };

    useEffect(() => {
        if (open) {
            const erstes = fenster.current?.querySelector<HTMLElement>(FOKUSSIERBAR);
            (erstes ?? fenster.current)?.focus();
            const taste = (e: KeyboardEvent) => {
                if (e.key === 'Escape') {
                    e.stopPropagation();
                    close();
                }
            };
            const klick = (e: MouseEvent) => {
                if (rahmen.current && !rahmen.current.contains(e.target as Node)) setOpen(false);
            };
            document.addEventListener('keydown', taste);
            document.addEventListener('mousedown', klick);
            return () => {
                document.removeEventListener('keydown', taste);
                document.removeEventListener('mousedown', klick);
            };
        }
        if (zurueck.current) {
            zurueck.current = false;
            rahmen.current?.querySelector<HTMLElement>('[data-slot="popover-trigger"]')?.focus();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    return (
        <span data-edx="popover" ref={rahmen} className="relative inline-flex" data-slot="popover">
            {cloneElement(trigger, {
                'aria-expanded': open,
                'data-state': open ? 'open' : 'closed',
                'aria-controls': open ? id : undefined,
                'aria-haspopup': 'dialog',
                // @ts-expect-error – data-Attribut für den Fokus beim Schliessen
                'data-slot': 'popover-trigger',
                onClick: (e: unknown) => {
                    trigger.props.onClick?.(e);
                    if (open) close();
                    else setOpen(true);
                },
            })}
            {open && (
                <div
                    ref={fenster}
                    id={id}
                    role="dialog"
                    aria-label={label}
                    tabIndex={-1}
                    data-edx="popover"
                    data-slot="popover-content"
                    data-side={side}
                    onBlur={(e) => {
                        if (rahmen.current && e.relatedTarget && !rahmen.current.contains(e.relatedTarget as Node)) setOpen(false);
                    }}
                    className={cn(
                        'absolute z-(--layer-dropdown) w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none',
                        SIDE_CLASSES,
                        align === 'start' ? 'left-0' : 'right-0',
                        className,
                    )}
                >
                    {typeof children === 'function' ? children(close) : children}
                </div>
            )}
        </span>
    );
}
