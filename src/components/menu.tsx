import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useShiftIntoView } from '../lib/placement';
import { IconButton } from './button';
import { ChevronDownSymbol, ChevronRightSymbol, EllipsisSymbol } from './symbols';
import type { NavGroup } from './side-nav';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Menü» und «Kontextmenü» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.17 und 2.23).
 * - DropdownMenu: Aktionsmenü an einem Knopf (Aktionen zu einer Zeile oder Seite), ARIA-Muster «Menu Button».
 * - MoreMenu: derselbe Baustein mit dem Knopf «…» (Weitere Aktionen) – Pflicht neben jedem Kontextmenü.
 * - ContextMenu: dieselben Aktionen mit Rechtsklick, langem Drücken (Touch, 500 ms), Shift+F10 oder der Menütaste.
 * - Breadcrumbs: «wo bin ich»; der erste Eintrag kann das Menü wieder öffnen.
 * - SideNav (Seitenleiste): eigene Datei side-nav.tsx (2.17a).
 * - NavMenu: Navigationsmenü oben mit aufklappbaren Gruppen (Disclosure-Muster, keine role="menu").
 * Tastatur im Menü: Pfeil hoch/runter, Pos1/Ende, Anfangsbuchstabe, Enter/Leertaste wählt, Esc schliesst; der Fokus
 * geht zurück an den Auslöser. Gefährliche Aktionen stehen zuletzt, rot und mit Trennlinie.
 */

export type MenuItem = {
    id: string;
    label: string;
    icon?: ReactNode;
    /** Tastenkürzel als Hinweis rechts, z. B. «Ctrl+D» */
    shortcut?: string;
    /** gefährlich (Löschen …): rot, gehört ans Ende */
    destructive?: boolean;
    disabled?: boolean;
    /** Trennlinie vor diesem Eintrag */
    separatorBefore?: boolean;
    onSelect: () => void;
};

/** Sortiert gefährliche Aktionen ans Ende und setzt davor eine Trennlinie (Regel «Gefährliches zuletzt»). */
export function orderMenuItems(items: MenuItem[]): MenuItem[] {
    const normal = items.filter((i) => !i.destructive);
    const gefahr = items.filter((i) => i.destructive);
    return [...normal, ...gefahr.map((i, n) => (n === 0 && normal.length > 0 ? { ...i, separatorBefore: true } : i))];
}

function MenuList({ items, label, header, onClose, autoFocus, className, style, listRef }: { items: MenuItem[]; label: string; header?: ReactNode; onClose: (zurueck: boolean) => void; autoFocus: 'first' | 'last'; className?: string; style?: React.CSSProperties; listRef?: React.RefObject<HTMLDivElement | null> }) {
    const eigen = useRef<HTMLDivElement>(null);
    const ref = listRef ?? eigen;
    const liste = orderMenuItems(items);
    const kopfId = useId();
    const knoepfe = () => Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? []);
    useEffect(() => {
        const k = knoepfe();
        (autoFocus === 'first' ? k[0] : k[k.length - 1])?.focus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const onKey = (e: KeyboardEvent) => {
        const k = knoepfe();
        const i = k.indexOf(document.activeElement as HTMLButtonElement);
        let ziel: HTMLButtonElement | undefined;
        if (e.key === 'ArrowDown') ziel = k[(i + 1) % k.length];
        else if (e.key === 'ArrowUp') ziel = k[(i - 1 + k.length) % k.length];
        else if (e.key === 'Home') ziel = k[0];
        else if (e.key === 'End') ziel = k[k.length - 1];
        else if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            onClose(true);
            return;
        } else if (e.key === 'Tab') {
            onClose(false);
            return;
        } else if (e.key.length === 1 && /\S/.test(e.key)) {
            const b = e.key.toLowerCase();
            const reihe = [...k.slice(i + 1), ...k.slice(0, i + 1)];
            ziel = reihe.find((x) => x.textContent?.trim().toLowerCase().startsWith(b));
        }
        if (ziel) {
            e.preventDefault();
            ziel.focus();
        }
    };
    const flaeche = 'z-(--layer-dropdown) min-w-48 max-w-[calc(100vw-2rem)] rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg';
    const menue = (
        <div
            ref={ref}
            role="menu"
            aria-label={label}
            aria-describedby={header ? kopfId : undefined}
            data-edx="menue"
            data-slot="menu"
            onKeyDown={onKey}
            style={header ? undefined : style}
            className={header ? undefined : cn(flaeche, className)}
        >
            {liste.map((item) => (
                <div key={item.id} role="none">
                    {item.separatorBefore && <div role="separator" className="-mx-1 my-1 h-px bg-border" />}
                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        aria-disabled={item.disabled || undefined}
                        onClick={() => {
                            if (item.disabled) return;
                            onClose(true);
                            item.onSelect();
                        }}
                        className={cn(
                            'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left outline-none [&_svg]:size-4 [&_svg]:shrink-0',
                            'hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
                            item.destructive && 'text-destructive-foreground hover:text-destructive-foreground focus:text-destructive-foreground',
                            item.disabled && 'cursor-not-allowed opacity-50',
                        )}
                    >
                        {item.icon && <span aria-hidden="true" className="contents">{item.icon}</span>}
                        <span className="flex-1">{item.label}</span>
                        {item.shortcut && <kbd className="font-mono text-xs text-muted-foreground">{item.shortcut}</kbd>}
                    </button>
                </div>
            ))}
        </div>
    );
    if (!header) return menue;
    // Der Kopf ist kein Menüeintrag und steht darum ausserhalb von role="menu"
    return (
        <div data-edx="menue" data-slot="menu-panel" style={style} className={cn(flaeche, className)}>
            <div id={kopfId} data-edx="menue" data-slot="menu-header" className="-mx-1 -mt-1 mb-1 border-b border-border px-3 py-2">
                {header}
            </div>
            {menue}
        </div>
    );
}

function useAussenKlick(offen: boolean, rahmen: React.RefObject<HTMLElement | null>, schliessen: () => void) {
    useEffect(() => {
        if (!offen) return;
        const klick = (e: MouseEvent) => {
            if (rahmen.current && !rahmen.current.contains(e.target as Node)) schliessen();
        };
        document.addEventListener('mousedown', klick);
        return () => document.removeEventListener('mousedown', klick);
    }, [offen, rahmen, schliessen]);
}

export type DropdownMenuProps = {
    /** Inhalt des Knopfs (Text und/oder Symbol) */
    trigger: ReactNode;
    /** Name des Menüs und – bei Symbol-Knopf – des Knopfs */
    label: string;
    items: MenuItem[];
    /** Inhalt über den Einträgen, z. B. wer angemeldet ist; nicht anklickbar */
    header?: ReactNode;
    align?: 'start' | 'end';
    /** Klassen des Knopfs (Vorgabe: wie Button outline) */
    triggerClassName?: string;
    /** eigener Knopf statt `trigger` (bekommt die ARIA-Attribute) */
    renderTrigger?: (props: { 'aria-haspopup': 'menu'; 'aria-expanded': boolean; 'data-state': 'open' | 'closed'; 'aria-controls'?: string; onClick: () => void; onKeyDown: (e: KeyboardEvent) => void }) => ReactNode;
};

export function DropdownMenu({ trigger, label, items, header, align = 'start', triggerClassName, renderTrigger }: DropdownMenuProps) {
    const [offen, setOffen] = useState<false | 'first' | 'last'>(false);
    const id = useId();
    const rahmen = useRef<HTMLSpanElement>(null);
    const flaeche = useRef<HTMLDivElement>(null);
    useShiftIntoView(flaeche, Boolean(offen));
    const schliessen = (zurueck = true) => {
        setOffen(false);
        if (zurueck) rahmen.current?.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus();
    };
    useAussenKlick(Boolean(offen), rahmen, () => setOffen(false));
    const props = {
        'aria-haspopup': 'menu' as const,
        'aria-expanded': Boolean(offen),
        'data-state': (offen ? 'open' : 'closed') as 'open' | 'closed',
        'aria-controls': offen ? id : undefined,
        onClick: () => setOffen(offen ? false : 'first'),
        onKeyDown: (e: KeyboardEvent) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setOffen('first');
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setOffen('last');
            }
        },
    };
    return (
        <span data-edx="menue" ref={rahmen} className="relative inline-flex" data-slot="dropdown-menu">
            {renderTrigger ? (
                renderTrigger(props)
            ) : (
                <button
                    type="button"
                    {...props}
                    className={cn(
                        'inline-flex h-9 cursor-pointer items-center gap-2 rounded-button border border-input bg-background px-3 text-sm font-medium shadow-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4',
                        triggerClassName,
                    )}
                >
                    {trigger}
                    <ChevronDownSymbol />
                </button>
            )}
            {offen && (
                <div id={id} ref={flaeche} className={cn('absolute top-full z-(--layer-dropdown) mt-1', align === 'start' ? 'left-0' : 'right-0')}>
                    <MenuList items={items} label={label} header={header} autoFocus={offen} onClose={schliessen} />
                </div>
            )}
        </span>
    );
}

/** Knopf «…» mit den Aktionen eines Eintrags – sichtbare Alternative zu jedem Kontextmenü. */
export function MoreMenu({ items, label = tr('Weitere Aktionen'), align = 'end' }: { items: MenuItem[]; label?: string; align?: 'start' | 'end' }) {
    useUiLanguage();
    return (
        <DropdownMenu
            trigger={null}
            label={label}
            items={items}
            align={align}
            renderTrigger={(p) => <IconButton label={label} icon={<EllipsisSymbol />} size="icon-sm" {...p} />}
        />
    );
}

export type ContextMenuProps = {
    items: MenuItem[];
    label: string;
    children: ReactNode;
    className?: string;
};

/** Langes Drücken auf Touch-Geräten (iPad), bevor das Menü aufgeht. */
export const LONG_PRESS_MS = 500;

export function ContextMenu({ items, label, children, className }: ContextMenuProps) {
    const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
    const rahmen = useRef<HTMLDivElement>(null);
    const liste = useRef<HTMLDivElement>(null);
    const zurueckAn = useRef<HTMLElement | null>(null);
    const timer = useRef<number | undefined>(undefined);
    const oeffnen = (x: number, y: number) => {
        zurueckAn.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setPos({ x, y });
    };
    const schliessen = (zurueck: boolean) => {
        setPos(null);
        if (zurueck) (zurueckAn.current ?? rahmen.current)?.focus();
    };
    useAussenKlick(pos !== null, liste, () => setPos(null));
    // im Fenster halten
    useLayoutEffect(() => {
        const el = liste.current;
        if (!pos || !el) return;
        const r = el.getBoundingClientRect();
        const x = Math.max(8, Math.min(pos.x, window.innerWidth - r.width - 8));
        const y = Math.max(8, Math.min(pos.y, window.innerHeight - r.height - 8));
        if (x !== pos.x || y !== pos.y) setPos({ x, y });
    }, [pos]);
    return (
        <div
            data-edx="kontextmenue"
            ref={rahmen}
            data-slot="context-menu"
            className={className}
            onContextMenu={(e) => {
                e.preventDefault();
                oeffnen(e.clientX, e.clientY);
            }}
            onKeyDown={(e) => {
                if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
                    e.preventDefault();
                    const r = (e.target as HTMLElement).getBoundingClientRect();
                    oeffnen(r.left + 8, r.bottom + 4);
                }
            }}
            onPointerDown={(e) => {
                if (e.pointerType !== 'touch') return;
                const { clientX, clientY } = e;
                timer.current = window.setTimeout(() => oeffnen(clientX, clientY), LONG_PRESS_MS);
            }}
            onPointerUp={() => window.clearTimeout(timer.current)}
            onPointerMove={() => window.clearTimeout(timer.current)}
            onPointerCancel={() => window.clearTimeout(timer.current)}
        >
            {children}
            {pos && <MenuList listRef={liste} items={items} label={label} autoFocus="first" onClose={schliessen} className="fixed" style={{ left: pos.x, top: pos.y }} />}
        </div>
    );
}

export type BreadcrumbItem = { label: string; href?: string; onClick?: () => void };

export type BreadcrumbsProps = {
    items: BreadcrumbItem[];
    /** Erster Eintrag öffnet das Menü wieder (z. B. Seitenleiste auf dem Handy) */
    onMenu?: () => void;
    label?: string;
    className?: string;
};

export function Breadcrumbs({ items, onMenu, label = tr('Pfad'), className }: BreadcrumbsProps) {
    useUiLanguage();
    const letzte = items.length - 1;
    return (
        <nav data-edx="menue" aria-label={label} data-slot="breadcrumbs" className={className}>
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                {items.map((it, i) => {
                    // Auf dem Handy nur erster und letzter Eintrag, dazwischen «…». Mittlere Einträge tragen kein
                    // `inline-flex` als Grundklasse: sonst entscheidet die CSS-Reihenfolge der Anwendung zwischen
                    // `inline-flex` und `hidden` (#216).
                    const mitte = i > 0 && i < letzte;
                    const inhalt =
                        i === letzte ? (
                            <span aria-current="page" className="font-medium text-foreground">
                                {it.label}
                            </span>
                        ) : i === 0 && onMenu ? (
                            <button type="button" aria-haspopup="true" onClick={onMenu} className="cursor-pointer rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                                {it.label}
                            </button>
                        ) : it.href ? (
                            <a href={it.href} className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                                {it.label}
                            </a>
                        ) : (
                            <button type="button" onClick={it.onClick} className="cursor-pointer rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                                {it.label}
                            </button>
                        );
                    return (
                        <Fragment key={i}>
                            <li data-edx="menue" data-slot="breadcrumb-item" className={mitte ? 'hidden items-center gap-1.5 sm:inline-flex' : 'inline-flex items-center gap-1.5'}>
                                {inhalt}
                                {i < letzte && <ChevronRightSymbol className="size-3.5" />}
                            </li>
                            {i === 0 && letzte > 1 && (
                                <li aria-hidden="true" data-edx="menue" data-slot="breadcrumb-ellipsis" className="inline-flex items-center gap-1.5 sm:hidden">
                                    …<ChevronRightSymbol className="size-3.5" />
                                </li>
                            )}
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
}

export type NavMenuProps = { groups: NavGroup[]; current?: string; label?: string; className?: string };

/** Navigationsmenü oben: Links und aufklappbare Gruppen (Disclosure). Esc oder Klick daneben schliesst. */
export function NavMenu({ groups, current, label = tr('Navigation'), className }: NavMenuProps) {
    useUiLanguage();
    const [auf, setAuf] = useState<string | null>(null);
    const rahmen = useRef<HTMLElement>(null);
    useAussenKlick(auf !== null, rahmen, () => setAuf(null));
    /* Reicht die Liste rechts aus dem Fenster (Handy), rückt sie so weit nach links, dass sie ganz sichtbar ist (#308). */
    const liste = useRef<HTMLUListElement>(null);
    useLayoutEffect(() => {
        const el = liste.current;
        if (!el) return;
        const zuViel = el.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
        if (zuViel > 0) el.style.left = `${-zuViel}px`;
    }, [auf]);
    return (
        <nav
            data-edx="menue"
            ref={rahmen}
            aria-label={label}
            data-slot="nav-menu"
            className={className}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && auf) {
                    e.preventDefault();
                    rahmen.current?.querySelector<HTMLElement>(`[data-gruppe="${auf}"]`)?.focus();
                    setAuf(null);
                }
            }}
        >
            <ul className="flex flex-wrap items-center gap-1">
                {groups.map((g) => {
                    const aktiv = g.id === current || g.items?.some((i) => i.id === current);
                    const knopf = cn(
                        'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-4',
                        aktiv && 'text-foreground shadow-[inset_0_-2px_0_var(--primary-mark)]',
                    );
                    return (
                        <li key={g.id} className="relative">
                            {g.items?.length ? (
                                <>
                                    <button type="button" data-gruppe={g.id} aria-expanded={auf === g.id} onClick={() => setAuf(auf === g.id ? null : g.id)} className={knopf}>
                                        {g.label}
                                        <ChevronDownSymbol className={cn('transition-transform', auf === g.id && 'rotate-180')} />
                                    </button>
                                    {auf === g.id && (
                                        <ul ref={liste} className="absolute top-full left-0 z-(--layer-dropdown) mt-1 grid min-w-56 gap-0.5 rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
                                            {g.items.map((it) => (
                                                <li key={it.id}>
                                                    <a
                                                        href={it.href}
                                                        aria-current={it.id === current ? 'page' : undefined}
                                                        onClick={() => setAuf(null)}
                                                        className="flex items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold [&_svg]:size-4"
                                                    >
                                                        {it.icon && <span aria-hidden="true" className="contents">{it.icon}</span>}
                                                        {it.label}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </>
                            ) : (
                                <a href={g.href} aria-current={g.id === current ? 'page' : undefined} className={knopf}>
                                    {g.label}
                                </a>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
