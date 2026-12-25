import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { SIDE_CLASSES, useKeepInView } from '../lib/placement';

/*
 * Baustein «Vorschaukarte» (Rückmeldung, KONZEPT-BAUSTEINE 2.15, Hover Card): kleine Vorschau beim Darüberfahren oder
 * Fokussieren eines Links, z. B. einer Person. Nur Zusatzinformation: der Link führt immer zur ganzen Seite, die Karte
 * enthält keine Bedienelemente. Öffnet nach kurzer Verzögerung (Maus) bzw. sofort (Fokus), bleibt, solange die Maus
 * darauf liegt, schliesst mit Esc (WCAG 1.4.13).
 */

export type HoverCardProps = {
    /** Genau ein Link */
    children: ReactElement<{ 'aria-describedby'?: string }>;
    content: ReactNode;
    /** Verzögerung beim Darüberfahren in ms */
    delay?: number;
    /** Bevorzugte Seite; ohne Platz dort öffnet die Karte gegenüber */
    side?: 'bottom' | 'top';
    className?: string;
};

export function HoverCard({ children, content, delay = 500, side = 'bottom', className }: HoverCardProps) {
    const [open, setOpen] = useState(false);
    const karte = useRef<HTMLSpanElement>(null);
    useKeepInView(karte, open, side);
    const id = useId();
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const clear = () => {
        if (timer.current) clearTimeout(timer.current);
        timer.current = undefined;
    };
    const show = (wait: number) => {
        clear();
        if (wait <= 0) setOpen(true);
        else timer.current = setTimeout(() => setOpen(true), wait);
    };
    const hide = (wait = 150) => {
        clear();
        timer.current = setTimeout(() => setOpen(false), wait);
    };
    useEffect(() => {
        if (!open) return;
        const taste = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                clear();
                setOpen(false);
            }
        };
        document.addEventListener('keydown', taste);
        return () => document.removeEventListener('keydown', taste);
    }, [open]);
    useEffect(() => clear, []);

    const describedBy = [children.props['aria-describedby'], open ? id : undefined].filter(Boolean).join(' ');
    return (
        <span data-edx="vorschaukarte" className="relative inline-flex" data-slot="hover-card" onMouseEnter={() => show(delay)} onMouseLeave={() => hide()} onFocus={() => show(0)} onBlur={() => hide(0)}>
            {cloneElement(children, { 'aria-describedby': describedBy || undefined })}
            {open && (
                <span
                    ref={karte}
                    id={id}
                    role="tooltip"
                    data-edx="vorschaukarte"
                    data-slot="hover-card-content"
                    data-side={side}
                    className={cn(
                        'absolute left-0 z-(--layer-dropdown) block w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-4 text-sm font-normal text-popover-foreground shadow-lg',
                        SIDE_CLASSES,
                        className,
                    )}
                >
                    {content}
                </span>
            )}
        </span>
    );
}
