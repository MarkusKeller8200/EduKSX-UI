import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/cn';

/** Abstand zum Rand des sichtbaren Bereichs in px */
const RAND = 8;

/** Sichtbarer Bereich: Fenster, eingeschränkt durch Vorfahren, die abschneiden oder scrollen (z. B. Seitenleiste). */
function sichtbarerBereich(el: HTMLElement) {
    const b = { left: 0, right: document.documentElement.clientWidth, top: 0, bottom: window.innerHeight };
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (!/(auto|scroll|hidden|clip)/.test(`${s.overflowX} ${s.overflowY}`)) continue;
        const r = p.getBoundingClientRect();
        b.left = Math.max(b.left, r.left);
        b.right = Math.min(b.right, r.right);
        b.top = Math.max(b.top, r.top);
        b.bottom = Math.min(b.bottom, r.bottom);
    }
    return b;
}

/** Verschiebung in px, damit `left`–`right` zwischen `min` und `max` liegt; passt es nicht, zählt der linke Rand. */
export function tooltipShift(left: number, right: number, min: number, max: number): number {
    if (left < min) return min - left;
    if (right > max) return Math.max(min - left, max - right);
    return 0;
}

export type TooltipProps = {
    /** Text des Tooltips (kurz, ohne Bedienelemente darin) */
    content: ReactNode;
    /** Genau ein fokussierbares Element, z. B. ein Knopf */
    children: ReactElement<{ 'aria-describedby'?: string }>;
    /** Bevorzugte Seite; ohne Platz dort (z. B. oben am Fensterrand) erscheint der Tooltip gegenüber */
    side?: 'top' | 'bottom';
    /** Verzögerung beim Darüberfahren in ms; beim Fokussieren erscheint der Tooltip sofort */
    delay?: number;
    /**
     * `true` (Vorgabe): Text ergänzt den Namen und wird per `aria-describedby` vorgelesen.
     * `false`: Text wiederholt nur den Namen (Symbol-Knopf mit `aria-label`) und bleibt für Bildschirmleser stumm.
     */
    describe?: boolean;
    className?: string;
};

/**
 * Tooltip nach WCAG 1.4.13: erscheint bei Darüberfahren und Fokus, bleibt, solange die Maus darauf liegt,
 * und schliesst mit Esc, ohne dass der Fokus wandert. Am Rand verschiebt er sich, damit er ganz lesbar bleibt. Nur Zusatzinformation – nie der einzige Ort einer Angabe.
 */
export function Tooltip({ content, children, side = 'top', delay = 300, describe = true, className }: TooltipProps) {
    const [open, setOpen] = useState(false);
    const [platz, setPlatz] = useState<{ x: number; side: 'top' | 'bottom'; max?: number }>({ x: 0, side });
    const blase = useRef<HTMLSpanElement>(null);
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
    const hide = () => {
        clear();
        setOpen(false);
    };

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') hide();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open]);
    useEffect(() => clear, []);

    // Vor dem Zeichnen messen: seitlich in den sichtbaren Bereich schieben, ohne Platz auf die andere Seite wechseln
    useLayoutEffect(() => {
        const el = blase.current;
        const anker = el?.parentElement;
        if (!open || !el || !anker) return;
        const b = sichtbarerBereich(anker);
        const breite = b.right - b.left - 2 * RAND;
        if (breite <= 0) return;
        el.style.marginLeft = '0px';
        el.style.maxWidth = `min(20rem, ${breite}px)`;
        const r = el.getBoundingClientRect();
        const a = anker.getBoundingClientRect();
        const hoehe = r.height + 6;
        const oben = a.top - b.top >= hoehe;
        const unten = b.bottom - a.bottom >= hoehe;
        const seite = side === 'top' ? (oben || !unten ? 'top' : 'bottom') : unten || !oben ? 'bottom' : 'top';
        const x = tooltipShift(r.left, r.right, b.left + RAND, b.right - RAND);
        el.style.marginLeft = `${x}px`;
        setPlatz({ x, side: seite, max: breite });
    }, [open, side, content]);

    const describedBy = [children.props['aria-describedby'], describe && open ? id : undefined].filter(Boolean).join(' ');

    return (
        <span
            data-edx="tooltip"
            className="relative inline-flex"
            onMouseEnter={() => show(delay)}
            onMouseLeave={hide}
            onFocus={() => show(0)}
            onBlur={hide}
            data-slot="tooltip-trigger"
        >
            {cloneElement(children, { 'aria-describedby': describedBy || undefined })}
            {open && (
                <span
                    ref={blase}
                    id={id}
                    role={describe ? 'tooltip' : undefined}
                    aria-hidden={describe ? undefined : true}
                    data-edx="tooltip"
                    data-slot="tooltip"
                    data-side={platz.side}
                    style={platz.max === undefined ? undefined : { marginLeft: platz.x, maxWidth: `min(20rem, ${platz.max}px)` }}
                    className={cn(
                        'absolute left-1/2 z-(--layer-tooltip) w-max max-w-xs -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background shadow-md',
                        platz.side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
                        className,
                    )}
                >
                    {content}
                </span>
            )}
        </span>
    );
}
