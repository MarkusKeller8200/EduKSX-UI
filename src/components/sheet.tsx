import { useEffect, useId, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { useModal } from './dialog';
import { XSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';
import { useAnchoredWindow, useLargeWindow } from '../lib/window-placement';

/*
 * Baustein «Seitenpanel» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.18): fährt von rechts, links oder unten ein
 * (Sheet, Drawer). Details, Filter oder Bearbeiten, ohne die Seite zu verlassen; auf dem Handy auch Menü (links) und
 * Aktionen (unten). Wie der Dialog auf dem nativen <dialog> mit showModal(): Seite dahinter gesperrt, Fokus bleibt im
 * Panel, Esc, Klick daneben und «Schliessen» schliessen, der Fokus geht zurück an den auslösenden Knopf.
 * Für Eingaben `placement="auto"` (#468): auf grossen Bildschirmen beim Klick oder in der Mitte statt am Rand.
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
    /**
     * `edge` (Vorgabe): am Rand, für Details, Filter und Hilfe. `auto`: für Eingaben; ab 1280 px Fensterbreite öffnen `sm` und
     * `md` beim auslösenden Knopf, wenn dort Platz ist, sonst wie `lg` in der Mitte. Nur mit `side="right"`.
     */
    placement?: 'edge' | 'auto';
    /** `menu`: Menü auf dem Handy (#306) – schmal, ohne runde Ecken; Kopf und Fuss bleiben stehen, nur der Inhalt scrollt */
    variant?: 'panel' | 'menu';
    className?: string;
};

const SIDE: Record<SheetSide, string> = {
    right: 'ml-auto mr-0 h-full max-h-full w-[calc(100%-3rem)] rounded-l-lg border-l',
    left: 'mr-auto ml-0 h-full max-h-full w-[calc(100%-3rem)] rounded-r-lg border-r',
    bottom: 'mt-auto mb-0 w-full max-w-full max-h-[85%] rounded-t-lg border-t',
};
/** Schmales Menü wie im Glossary: 288 px, höchstens 85 % des Fensters */
const MENU: Record<SheetSide, string> = {
    right: 'ml-auto mr-0 h-full max-h-full w-72 max-w-[85%] border-l',
    left: 'mr-auto ml-0 h-full max-h-full w-72 max-w-[85%] border-r',
    bottom: SIDE.bottom,
};
/** Beim Auslöser oder in der Mitte: so hoch wie der Inhalt, höchstens das Fenster */
const FREI = 'm-auto h-fit max-h-[calc(100dvh-1.5rem)] w-[calc(100%-2rem)] rounded-lg border open:flex';
const SIZE = { sm: 'sm:max-w-xs', md: 'sm:max-w-sm', lg: 'sm:max-w-xl' } as const;

export function Sheet({ open, onOpenChange, title, description, side = 'right', children, footer, size = 'md', closeLabel = tr('Schliessen'), variant = 'panel', placement = 'edge', className }: SheetProps) {
    useUiLanguage();
    const menu = variant === 'menu';
    const ref = useModal(open);
    const frei = useLargeWindow() && placement === 'auto' && side === 'right' && !menu;
    useAnchoredWindow(ref, open, frei, size === 'lg');
    const titleId = useId();
    const descId = useId();
    // Der Browser kann das Panel ohne Rückfrage schliessen (Zurück-Geste, wiederholtes Esc). Bleibt `open` danach stehen, weil
    // das Modul zuerst fragt oder speichert, wird es wieder geöffnet; sonst wären die Eingaben nicht mehr erreichbar (#441).
    const [geschlossen, setGeschlossen] = useState(0);
    useEffect(() => {
        if (geschlossen > 0 && open && ref.current && !ref.current.open) ref.current.showModal();
        // Nur nach einem Schliessen durch den Browser, nicht bei jeder Änderung von `open` (das macht `useModal`)
    }, [geschlossen]); // eslint-disable-line react-hooks/exhaustive-deps
    const onClose = () => {
        if (!open) return;
        onOpenChange(false);
        setGeschlossen((n) => n + 1);
    };
    const onCancel = (e: SyntheticEvent) => {
        e.preventDefault();
        onOpenChange(false);
    };
    // Esc selbst behandeln: Beim zweiten Mal schliesst der Browser sonst ohne Rückfrage (Schutz gegen gefangene Dialoge, #441)
    const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
        // Während einer Eingabemethode (z. B. «^» auf dem Mac) bricht Esc nur das angefangene Zeichen ab
        if (e.key !== 'Escape' || e.nativeEvent.isComposing || e.defaultPrevented || (e.target as Element).closest('dialog') !== e.currentTarget) return;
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
            onClose={onClose}
            onKeyDown={onKeyDown}
            onClick={onClick}
            className={cn(
                // Die Fusszeile der Seite liegt dahinter: Leisten im Panel setzen ganz unten auf (#448)
                'fixed inset-0 border-border p-0 shadow-lg [--app-footer-height:0px]',
                menu ? 'overflow-hidden bg-background text-foreground' : 'bg-popover text-popover-foreground',
                !menu && (frei ? 'overflow-hidden' : 'overflow-y-auto'),
                'backdrop:bg-[color-mix(in_srgb,black_50%,transparent)]',
                // Beim Auslöser nur leicht abdunkeln, damit der Zusammenhang sichtbar bleibt
                frei && 'data-[placement=above]:backdrop:bg-[color-mix(in_srgb,black_25%,transparent)] data-[placement=below]:backdrop:bg-[color-mix(in_srgb,black_25%,transparent)]',
                frei ? FREI : menu ? MENU[side] : SIDE[side],
                !menu && side !== 'bottom' && SIZE[size],
                className,
            )}
        >
            {open && (
                <div className={cn('flex flex-col', menu ? 'h-full' : frei ? 'min-h-0 w-full' : 'min-h-full')}>
                    {side === 'bottom' && <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-muted" />}
                    <header className={menu ? 'shrink-0 border-b border-border py-3 pr-14 pl-4' : 'grid shrink-0 gap-1.5 p-6 pr-14 pb-4'}>
                        <h2 id={titleId} className={menu ? 'flex min-h-8 items-center gap-2 text-lg font-medium' : 'typo-h3 text-foreground'}>
                            {title}
                        </h2>
                        {description && (
                            <p id={descId} className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </header>
                    <div className={menu ? 'min-h-0 flex-1 overflow-y-auto px-4 py-3' : frei ? 'min-h-0 overflow-y-auto px-6 pt-1 pb-6 [scrollbar-width:thin]' : 'flex-1 px-6 pb-6'}>{children}</div>
                    {footer && (
                        <footer className={menu ? 'flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-4 py-3' : 'sticky bottom-0 flex shrink-0 flex-col-reverse gap-2 border-t border-border bg-popover p-4 sm:flex-row sm:justify-end'}>{footer}</footer>
                    )}
                    <div className={cn('absolute right-3', side === 'bottom' ? 'top-5' : 'top-3')}>
                        <IconButton label={closeLabel} icon={<XSymbol />} size="icon-sm" tooltipSide="bottom" onClick={() => onOpenChange(false)} />
                    </div>
                </div>
            )}
        </dialog>
    );
}
