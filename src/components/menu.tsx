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
    /** Warum der Eintrag gesperrt ist (nur mit `disabled`): steht darunter, der Eintrag ist ansteuerbar, löst aber nichts aus (#437) */
    disabledReason?: string;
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
    const knoepfe = () => Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []).filter((k) => k.getAttribute('aria-disabled') !== 'true' || k.hasAttribute('data-reason'));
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
    const flaeche = 'z-(--layer-dropdown) min-w-48 max-h-[min(28rem,80vh)] overflow-y-auto max-w-[calc(100vw-2rem)] rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg';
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
            {liste.map((item) => {
                const grund = item.disabled ? item.disabledReason : undefined;
                return (
                    <div key={item.id} role="none">
                        {item.separatorBefore && <div role="separator" className="-mx-1 my-1 h-px bg-border" />}
                        <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            aria-disabled={item.disabled || undefined}
                            data-reason={grund ? '' : undefined}
                            onClick={() => {
                                if (item.disabled) return;
                                onClose(true);
                                item.onSelect();
                            }}
                            className={cn(
                                'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-left outline-none [&_svg]:size-4 [&_svg]:shrink-0',
                                'hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus:bg-accent focus:text-accent-foreground',
                                item.destructive && 'text-destructive-foreground hover:text-destructive-foreground focus:text-destructive-foreground',
                                item.disabled && 'cursor-not-allowed',
                                item.disabled && !grund && 'opacity-50',
                                grund && 'items-start',
                            )}
                        >
                            {item.icon && <span aria-hidden="true" className={grund ? 'mt-0.5 inline-flex opacity-50' : 'contents'}>{item.icon}</span>}
                            {grund ? (
                                <span className="grid min-w-0 flex-1">
                                    <span className="opacity-60">
                                        {item.label}
                                    </span>
                                    <span className="sr-only"> – </span>
                                    <span data-edx="menue" data-slot="menu-item-reason" className="max-w-64 text-xs">
                                        {grund}
                                    </span>
                                </span>
                            ) : (
                                <span className="flex-1">{item.label}</span>
                            )}
                            {item.shortcut && <kbd className="font-mono text-xs text-muted-foreground">{item.shortcut}</kbd>}
                        </button>
                    </div>
                );
            })}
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
    /** Pfeil am Knopf (Vorgabe: ja); bei einem Knopf nur mit Symbol abschaltbar (#438) */
    chevron?: boolean;
    /** Klassen des Knopfs (Vorgabe: wie Button outline) */
    triggerClassName?: string;
    /** eigener Knopf statt `trigger` (bekommt die ARIA-Attribute) */
    renderTrigger?: (props: { 'aria-haspopup': 'menu'; 'aria-expanded': boolean; 'data-state': 'open' | 'closed'; 'aria-controls'?: string; onClick: () => void; onKeyDown: (e: KeyboardEvent) => void }) => ReactNode;
};

export function DropdownMenu({ trigger, label, items, header, align = 'start', chevron = true, triggerClassName, renderTrigger }: DropdownMenuProps) {
    const [offen, setOffen] = useState<false | 'first' | 'last'>(false);
    const id = useId();
    const rahmen = useRef<HTMLSpanElement>(null);
    const flaeche = useRef<HTMLDivElement>(null);
    useShiftIntoView(flaeche, Boolean(offen));
    // Ohne sichtbaren oder vorgelesenen Text im Knopf wird `label` sein Name (#438)
    const knopf = useRef<HTMLButtonElement>(null);
    const [ohneText, setOhneText] = useState(false);
    useLayoutEffect(() => {
        const el = knopf.current;
        if (el) setOhneText(!el.textContent?.trim() && !el.querySelector('[aria-label], [aria-labelledby], img[alt]:not([alt=""]), svg title'));
    }, [trigger]);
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
                    ref={knopf}
                    type="button"
                    aria-label={ohneText ? label : undefined}
                    title={ohneText ? label : undefined}
                    {...props}
                    className={cn(
                        'inline-flex h-9 cursor-pointer items-center gap-2 rounded-button border border-input bg-background px-3 text-sm font-medium shadow-xs hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4',
                        triggerClassName,
                    )}
                >
                    {trigger}
                    {chevron && <ChevronDownSymbol />}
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

export type NavMenuProps = {
    groups: NavGroup[];
    current?: string;
    label?: string;
    /** Aktiver Punkt: `linie` (Vorgabe) unterstrichen, `flaeche` als Fläche in der Hauptfarbe (#416) */
    variant?: 'linie' | 'flaeche';
    /** Symbole der Hauptmenüs (`NavGroup.icon`) vor der Bezeichnung zeigen */
    icons?: boolean;
    /** Was nicht in eine Zeile passt: `wrap` (Vorgabe) bricht um, `more` stellt es unter «Mehr» */
    overflow?: 'wrap' | 'more';
    className?: string;
};

/** Schlüssel der Gruppe «Mehr»; kommt in den Daten eines Moduls nicht vor */
const MEHR = ' mehr';

/** Wie viele Einträge in eine Zeile passen. Passen nicht alle, bleibt Platz für «Mehr». */
export function navMenuFit(widths: number[], more: number, available: number, gap = 4): number {
    const summe = (n: number) => widths.slice(0, n).reduce((s, b) => s + b, 0) + Math.max(0, n - 1) * gap;
    if (summe(widths.length) <= available) return widths.length;
    let n = widths.length - 1;
    while (n > 0 && summe(n) + gap + more > available) n -= 1;
    return n;
}

/**
 * Navigationsmenü oben: Links und aufklappbare Gruppen (Disclosure). Esc oder Klick daneben schliesst. Für höchstens sechs
 * Hauptpunkte und eine Unterebene, sonst die Seitenleiste (KONZEPT-BAUSTEINE 2.17b).
 */
export function NavMenu({ groups, current, label = tr('Navigation'), variant = 'linie', icons = false, overflow = 'wrap', className }: NavMenuProps) {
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

    /* «Mehr»: eine unsichtbare Zeile mit allen Einträgen misst, wie viele Platz haben (#416). */
    const mass = useRef<HTMLDivElement>(null);
    const [platz, setPlatz] = useState(groups.length);
    useLayoutEffect(() => {
        const el = mass.current;
        const nav = rahmen.current;
        if (overflow !== 'more' || !el || !nav) return;
        const messen = () => {
            const breiten = [...el.children].map((k) => (k as HTMLElement).getBoundingClientRect().width);
            const mehr = breiten.pop() ?? 0;
            setPlatz(navMenuFit(breiten, mehr, nav.clientWidth));
        };
        messen();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(messen);
        ro.observe(nav);
        for (const k of el.children) ro.observe(k); // Schrift geladen, Sprache oder Dichte gewechselt
        return () => ro.disconnect();
    }, [overflow, groups, icons]);

    const sichtbar = overflow === 'more' ? groups.slice(0, platz) : groups;
    const rest = overflow === 'more' ? groups.slice(platz) : [];
    const istAktiv = (g: NavGroup) => g.id === current || Boolean(g.items?.some((i) => i.id === current));
    const knopf = (aktiv: boolean) =>
        cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4',
            overflow === 'more' && 'whitespace-nowrap',
            aktiv && variant === 'flaeche' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent hover:text-accent-foreground',
            aktiv && variant === 'linie' && 'text-foreground shadow-[inset_0_-2px_0_var(--primary-mark)] [:root[data-kontrast=an]_&]:border-b-3 [:root[data-kontrast=an]_&]:border-b-foreground',
        );
    const text = (g: NavGroup) => (
        <>
            {icons && g.icon && (
                <span aria-hidden="true" className="contents">
                    {g.icon}
                </span>
            )}
            {g.label}
        </>
    );
    const link = (it: { id: string; href?: string; icon?: ReactNode; label: string }) => (
        <a
            href={it.href}
            aria-current={it.id === current ? 'page' : undefined}
            onClick={() => setAuf(null)}
            className="flex items-center gap-2 rounded-sm px-2 py-1.5 hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold [&_svg]:size-4"
        >
            {it.icon && (
                <span aria-hidden="true" className="contents">
                    {it.icon}
                </span>
            )}
            {it.label}
        </a>
    );
    const flaeche = 'absolute top-full left-0 z-(--layer-dropdown) mt-1 grid min-w-56 gap-0.5 rounded-md border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg';
    const aufklappen = (id: string, aktiv: boolean, inhalt: ReactNode, eintraege: ReactNode, className?: string) => (
        <>
            <button type="button" data-gruppe={id} aria-expanded={auf === id} onClick={() => setAuf(auf === id ? null : id)} className={knopf(aktiv)}>
                {inhalt}
                <ChevronDownSymbol className={cn('transition-transform', auf === id && 'rotate-180')} />
            </button>
            {auf === id && (
                <ul ref={liste} className={cn(flaeche, className)}>
                    {eintraege}
                </ul>
            )}
        </>
    );
    const mehrText = tr('Mehr · {0}', rest.length || groups.length);
    return (
        <nav
            data-edx="menue"
            ref={rahmen}
            aria-label={label}
            data-slot="nav-menu"
            data-variant={variant}
            className={cn(overflow === 'more' && 'relative w-full min-w-0', className)}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && auf) {
                    e.preventDefault();
                    rahmen.current?.querySelector<HTMLElement>(`[data-gruppe="${auf}"]`)?.focus();
                    setAuf(null);
                }
            }}
        >
            {overflow === 'more' && (
                <div aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
                    <div ref={mass} data-edx="menue" data-slot="nav-menu-measure" className="flex w-max gap-1">
                        {groups.map((g) => (
                            <span key={g.id} className={knopf(false)}>
                                {text(g)}
                                {Boolean(g.items?.length) && <ChevronDownSymbol />}
                            </span>
                        ))}
                        <span className={knopf(false)}>
                            {tr('Mehr · {0}', groups.length)}
                            <ChevronDownSymbol />
                        </span>
                    </div>
                </div>
            )}
            <ul className={cn('flex items-center gap-1', overflow === 'wrap' && 'flex-wrap')}>
                {sichtbar.map((g) => (
                    <li key={g.id} className="relative">
                        {g.items?.length ? (
                            aufklappen(
                                g.id,
                                istAktiv(g),
                                text(g),
                                g.items.map((it) => <li key={it.id}>{link(it)}</li>),
                            )
                        ) : (
                            <a href={g.href} aria-current={g.id === current ? 'page' : undefined} className={knopf(istAktiv(g))}>
                                {text(g)}
                            </a>
                        )}
                    </li>
                ))}
                {rest.length > 0 && (
                    <li className="relative">
                        {aufklappen(
                            MEHR,
                            rest.some(istAktiv),
                            mehrText,
                            rest.map((g) => (
                                <li key={g.id}>
                                    {g.items?.length ? (
                                        <>
                                            <span className="block px-2 pt-2 pb-1 text-xs font-semibold text-muted-foreground">{g.label}</span>
                                            <ul aria-label={g.label}>
                                                {g.items.map((it) => (
                                                    <li key={it.id}>{link(it)}</li>
                                                ))}
                                            </ul>
                                        </>
                                    ) : (
                                        link({ ...g, icon: icons ? g.icon : undefined })
                                    )}
                                </li>
                            )),
                            'max-h-[calc(100dvh-8rem)] overflow-y-auto',
                        )}
                    </li>
                )}
            </ul>
        </nav>
    );
}
