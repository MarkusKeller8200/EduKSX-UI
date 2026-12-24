import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ChevronDownSymbol } from './symbols';

/*
 * Baustein «Akkordeon» (Daten anzeigen, KONZEPT-BAUSTEINE 2.40): mehrere aufklappbare Abschnitte, z. B. Fragen &
 * Antworten im Handbuch. Vorgabe: nur einer offen; `multiple` erlaubt mehrere. Die Überschrift ist ein Knopf in
 * einer echten Überschrift (Bildschirmleser finden die Abschnitte über die Überschriftenliste), aria-expanded und
 * aria-controls. Pfeil auf/ab, Pos1 und Ende springen zwischen den Überschriften. Für einen einzelnen Bereich
 * `Collapsible` verwenden.
 */

export type AccordionItem = { id: string; title: ReactNode; content: ReactNode; disabled?: boolean };

export type AccordionProps = {
    items: AccordionItem[];
    multiple?: boolean;
    defaultOpen?: string[];
    /** Ebene der Überschriften, passend zur Seite (Vorgabe h3) */
    level?: 2 | 3 | 4;
    onOpenChange?: (open: string[]) => void;
    className?: string;
};

/** Nächster Zustand beim Umschalten eines Abschnitts. */
export function toggleOpen(open: string[], id: string, multiple: boolean): string[] {
    if (open.includes(id)) return open.filter((x) => x !== id);
    return multiple ? [...open, id] : [id];
}

export function Accordion({ items, multiple = false, defaultOpen = [], level = 3, onOpenChange, className }: AccordionProps) {
    const [open, setOpen] = useState<string[]>(defaultOpen);
    const base = useId();
    const root = useRef<HTMLDivElement>(null);
    const H = `h${level}` as 'h3';

    const toggle = (id: string) => {
        const next = toggleOpen(open, id, multiple);
        setOpen(next);
        onOpenChange?.(next);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
        const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[data-accordion-trigger]:not(:disabled)') ?? []);
        const i = buttons.indexOf(e.currentTarget);
        let next: HTMLButtonElement | undefined;
        if (e.key === 'ArrowDown') next = buttons[(i + 1) % buttons.length];
        else if (e.key === 'ArrowUp') next = buttons[(i - 1 + buttons.length) % buttons.length];
        else if (e.key === 'Home') next = buttons[0];
        else if (e.key === 'End') next = buttons[buttons.length - 1];
        if (next) {
            e.preventDefault();
            next.focus();
        }
    };

    return (
        <div data-edx="akkordeon" ref={root} data-slot="accordion" className={cn('divide-y divide-border rounded-lg border border-border', className)}>
            {items.map((item) => {
                const isOpen = open.includes(item.id);
                const hid = `${base}-h-${item.id}`;
                const pid = `${base}-p-${item.id}`;
                return (
                    <div key={item.id} data-state={isOpen ? 'open' : 'closed'}>
                        <H className="m-0 text-sm font-medium">
                            <button
                                type="button"
                                id={hid}
                                data-accordion-trigger=""
                                aria-expanded={isOpen}
                                aria-controls={pid}
                                disabled={item.disabled}
                                onClick={() => toggle(item.id)}
                                onKeyDown={onKeyDown}
                                className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-foreground hover:bg-accent/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span>{item.title}</span>
                                <ChevronDownSymbol className={cn('size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none', isOpen && 'rotate-180')} />
                            </button>
                        </H>
                        <div id={pid} role="region" aria-labelledby={hid} hidden={!isOpen} className="px-4 pb-4 text-sm text-muted-foreground">
                            {item.content}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
