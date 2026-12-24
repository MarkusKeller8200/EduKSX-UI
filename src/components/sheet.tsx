import { useId, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { useModal } from './dialog';
import { XSymbol } from './symbols';

/*
 * Baustein «Seitenpanel» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.18): fährt von rechts, links oder unten ein
 * (Sheet, Drawer). Details, Filter oder Bearbeiten, ohne die Seite zu verlassen; auf dem Handy auch Menü (links) und
 * Aktionen (unten). Wie der Dialog auf dem nativen <dialog> mit showModal(): Seite dahinter gesperrt, Fokus bleibt im
 * Panel, Esc, Klick daneben und «Schliessen» schliessen, der Fokus geht zurück an den auslösenden Knopf.
 */

export type SheetSide = 'right' | 'left' | 'bottom';

export type SheetProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    description?: ReactNode;
    /** Vorgabe `right` (Details, Bearbeiten); `left` Menü auf dem Handy; `bottom` Aktionen auf dem Handy */
    side?: SheetSide;
    children?: ReactNode;
    /** Knöpfe unten (Hauptaktion zuletzt) */
    footer?: ReactNode;
    /** Breite rechts/links: `sm` 320 px, `md` 400 px (Vorgabe), `lg` 560 px */
    size?: 'sm' | 'md' | 'lg';
    closeLabel?: string;
    className?: string;
};

const SIDE: Record<SheetSide, string> = {
    right: 'ml-auto mr-0 h-full max-h-full w-[calc(100%-3rem)] rounded-l-lg border-l',
    left: 'mr-auto ml-0 h-full max-h-full w-[calc(100%-3rem)] rounded-r-lg border-r',
    bottom: 'mt-auto mb-0 w-full max-w-full max-h-[85%] rounded-t-lg border-t',
};
const SIZE = { sm: 'sm:max-w-xs', md: 'sm:max-w-sm', lg: 'sm:max-w-xl' } as const;

export function Sheet({ open, onOpenChange, title, description, side = 'right', children, footer, size = 'md', closeLabel = 'Schliessen', className }: SheetProps) {
    const ref = useModal(open);
    const titleId = useId();
    const descId = useId();
    const onCancel = (e: SyntheticEvent) => {
        e.preventDefault();
        onOpenChange(false);
    };
    const onClick = (e: MouseEvent<HTMLDialogElement>) => {
        if (e.target === e.currentTarget) onOpenChange(false);
    };
    return (
        <dialog
            data-edx="seitenpanel"
            ref={ref}
            data-slot="sheet"
            data-side={side}
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            onCancel={onCancel}
            onClose={() => open && onOpenChange(false)}
            onClick={onClick}
            className={cn(
                'fixed inset-0 overflow-y-auto border-border bg-popover p-0 text-popover-foreground shadow-lg',
                'backdrop:bg-[color-mix(in_srgb,black_50%,transparent)]',
                SIDE[side],
                side !== 'bottom' && SIZE[size],
                className,
            )}
        >
            {open && (
                <div className="flex min-h-full flex-col">
                    {side === 'bottom' && <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-muted" />}
                    <header className="grid gap-1.5 p-6 pr-14 pb-4">
                        <h2 id={titleId} className="typo-h3 text-foreground">
                            {title}
                        </h2>
                        {description && (
                            <p id={descId} className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </header>
                    <div className="flex-1 px-6 pb-6">{children}</div>
                    {footer && <footer className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-popover p-4 sm:flex-row sm:justify-end">{footer}</footer>}
                    <div className={cn('absolute right-3', side === 'bottom' ? 'top-5' : 'top-3')}>
                        <IconButton label={closeLabel} icon={<XSymbol />} size="icon-sm" tooltipSide="bottom" onClick={() => onOpenChange(false)} />
                    </div>
                </div>
            )}
        </dialog>
    );
}
