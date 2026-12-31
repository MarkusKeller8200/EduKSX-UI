import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type KeyboardEvent,
    type MouseEvent,
    type PointerEvent,
    type ReactNode,
} from 'react';
import { cn } from '../lib/cn';
import { Avatar, countText } from './badge';
import { IconButton } from './button';
import { DropdownMenu, type MenuItem } from './menu';
import { ModuleSymbol, moduleSymbolName } from './module-symbol';
import { Sheet } from './sheet';
import {
    ChevronDownSymbol,
    ChevronsDownUpSymbol,
    ChevronsUpDownSymbol,
    ExternalLinkSymbol,
    ListCollapseSymbol,
    PanelLeftSymbol,
    TagSymbol,
} from './symbols';
import { useDesk } from './workspace';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Seitenleiste» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.17 und 2.17a, DS31, #174).
 * - SideNav: Hauptmenüs (Variante «Balken», «Fläche» oder «Schlicht»), Steuerung «Alle auf/zu» und «Nur ein Menü offen»,
 *   höchstens drei Ebenen, Punkt an zugeklappter Gruppe mit der aktuellen Seite, Einträge «geplant» und extern.
 * - SidebarLayout: Rahmen mit Kopf und Fuss (fest), Menüs (scrollen), Einklappen auf die Hauptmenüs (Ctrl/⌘ B), Breite
 *   ziehen (200–480 px), «überlagernd» und auf dem Handy Seitenpanel von links mit Wischen.
 * - SideNavHeader, SideNavVersion, SideNavLanguage, SideNavUser: Teile für Kopf und Fuss (GUIDELINE §4.1, §4.2).
 * Speicher nur im Browser (`localStorage`, Schlüssel `eduksx:nav:*`), ohne Personenbezug.
 */

/* ---------- Daten ---------- */

export type NavLink = {
    id: string;
    label: string;
    href?: string;
    icon?: ReactNode;
    /** Dritte Ebene: Untereinträge (die Seitenleiste zeigt höchstens drei Ebenen) */
    items?: NavLink[];
    /** Noch nicht umgesetzt: sichtbar, gedämpft, mit «geplant» */
    planned?: boolean;
    /** Anzahl offener Einträge rechts, ab 100 «99+»; bei 0 steht nichts (#446) */
    count?: number;
    /** Text zur Anzahl für Bildschirmleser, Vorgabe «offen» («3 offen») */
    countLabel?: string;
    /** Öffnet ausserhalb des Moduls: neuer Tab oder neues Fenster */
    external?: 'tab' | 'window';
    /** Grösse des neuen Fensters in Prozent des Bildschirms (Vorgabe 80 × 80) */
    windowSize?: { width: number; height: number };
    /** Fachanwendung: klappt die Seitenleiste nach der Wahl am Bildschirm auf die Hauptmenüs ein */
    collapse?: boolean;
};

export type NavGroup = {
    id: string;
    label: string;
    /** Kurzwort für die eingeklappte Leiste (höchstens etwa 11 Zeichen); ohne Angabe wird `label` gekürzt (#362) */
    short?: string;
    icon?: ReactNode;
    /** Farbe des Hauptmenüs als CSS-Wert eines Tokens, z. B. `var(--chart-2)` – nie ein fester Farbwert */
    color?: string;
    href?: string;
    items?: NavLink[];
    /** Eigene Anzahl des Hauptmenüs; zugeklappt kommt die Summe seiner Seiten dazu (#446) */
    count?: number;
    countLabel?: string;
};

export type SideNavVariant = 'balken' | 'flaeche' | 'schlicht';

/* ---------- Speicher ---------- */

export const NAV_STORAGE_PREFIX = 'eduksx:nav:';
export const NAV_WIDTH_KEY = 'eduksx:nav:breite';
export const NAV_COLLAPSED_KEY = 'eduksx:nav:eingeklappt';
export const NAV_OVERLAY_KEY = 'eduksx:nav:ueberlagernd';
/** Breite der eingeklappten Leiste (px): mit Kurzwort bzw. nur Symbole (#362) */
const NAV_COLLAPSED_WIDTH = { text: 96, icons: 56 } as const;
export const NAV_WIDTH = { min: 200, max: 480, default: 256, step: 16 } as const;
/** «Bei schmalem Fenster»: unter dieser Breite (px) überlagernd */
export const NAV_OVERLAY_BREAKPOINT = 1280;

function lesen(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}
function schreiben(key: string, value: string | null) {
    try {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
    } catch {
        // Ohne Speicher gilt der Zustand nur bis zum Neuladen.
    }
}

type NavState = { offen: Record<string, boolean>; einzeln: boolean };

function navStateLesen(key: string | undefined): NavState {
    if (!key) return { offen: {}, einzeln: false };
    try {
        const raw = JSON.parse(lesen(NAV_STORAGE_PREFIX + key) ?? '{}') as Partial<NavState>;
        const offen = raw.offen && typeof raw.offen === 'object' ? Object.fromEntries(Object.entries(raw.offen).filter(([, v]) => typeof v === 'boolean')) : {};
        return { offen, einzeln: raw.einzeln === true };
    } catch {
        return { offen: {}, einzeln: false };
    }
}

/** Einstellung «Menü überlagernd» je Browser (in den Einstellungen › Darstellung anbieten). */
export type SidebarOverlay = 'aus' | 'schmal' | 'immer';
export const SIDEBAR_OVERLAY_LABELS: Record<SidebarOverlay, string> = texts({ aus: 'Aus', schmal: 'Bei schmalem Fenster', immer: 'Immer' });
const OVERLAY_EVENT = 'eduksx:nav-ueberlagernd';

export function sidebarOverlaySetting(): SidebarOverlay {
    const v = typeof window === 'undefined' ? null : lesen(NAV_OVERLAY_KEY);
    return v === 'schmal' || v === 'immer' ? v : 'aus';
}
export function setSidebarOverlay(value: SidebarOverlay) {
    schreiben(NAV_OVERLAY_KEY, value === 'aus' ? null : value);
    window.dispatchEvent(new Event(OVERLAY_EVENT));
}
function subscribeOverlay(cb: () => void) {
    if (typeof window === 'undefined') return () => undefined;
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia(`(max-width: ${NAV_OVERLAY_BREAKPOINT - 1}px)`) : undefined;
    window.addEventListener(OVERLAY_EVENT, cb);
    window.addEventListener('storage', cb);
    mq?.addEventListener('change', cb);
    return () => {
        window.removeEventListener(OVERLAY_EVENT, cb);
        window.removeEventListener('storage', cb);
        mq?.removeEventListener('change', cb);
    };
}
function overlayActive(): boolean {
    const s = sidebarOverlaySetting();
    if (s === 'immer') return true;
    return s === 'schmal' && typeof window.matchMedia === 'function' && window.matchMedia(`(max-width: ${NAV_OVERLAY_BREAKPOINT - 1}px)`).matches;
}
/** Gewählte Einstellung (für das Formular in den Einstellungen) */
export function useSidebarOverlaySetting(): SidebarOverlay {
    return useSyncExternalStore(subscribeOverlay, sidebarOverlaySetting, () => 'aus');
}
/** Ist das Menü gerade überlagernd? */
export function useSidebarOverlay(): boolean {
    return useSyncExternalStore(subscribeOverlay, overlayActive, () => false);
}

/** Breite begrenzen und auf ganze Pixel runden. */
export function clampNavWidth(px: number): number {
    return Math.round(Math.min(NAV_WIDTH.max, Math.max(NAV_WIDTH.min, px)));
}

/* ---------- Rahmen (Kontext) ---------- */

export type SidebarContextValue = {
    /** Am Bildschirm eingeklappt (ein Eintrag je Hauptmenü) */
    collapsed: boolean;
    setCollapsed: (v: boolean) => void;
    /** Eingeklappt: Kurzwort unter dem Symbol */
    collapsedText: boolean;
    /** Seitenleiste liegt im Seitenpanel (Handy oder «überlagernd») */
    sheet: boolean;
    /** Handy (ohne `desk`) */
    mobile: boolean;
    openSheet: boolean;
    setOpenSheet: (v: boolean) => void;
    /** Knopf «Menü ein-/ausblenden» und Ctrl/⌘ B */
    toggle: () => void;
    /** Nach der Wahl eines Eintrags (schliesst das Seitenpanel, klappt bei Fachanwendungen ein) */
    afterSelect: (link: NavLink | NavGroup) => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

/** Zustand des umgebenden `SidebarLayout` (oder `null` ausserhalb). */
export function useSidebar(): SidebarContextValue | null {
    return useContext(SidebarContext);
}

/* ---------- SideNav ---------- */

export type SideNavProps = {
    groups: NavGroup[];
    /** id des aktiven Eintrags (Haupt-, Unter- oder Untereintrag) */
    current?: string;
    /** `balken` (Vorgabe): Farbbalken links; `flaeche`: getönte Fläche mit farbigem Symbol; `schlicht`: ohne Farben je Gruppe, Untergruppen als Zwischentitel (#362) */
    variant?: SideNavVariant;
    /** Schlüssel des Moduls: merkt offen/zu und «Nur ein Menü offen» unter `eduksx:nav:<storageKey>` */
    storageKey?: string;
    /** Steuerung «Alle auf-/zuklappen» und «Nur ein Menü offen» (Vorgabe: bei mehr als einer aufklappbaren Gruppe) */
    controls?: boolean;
    /** Eingeklappt: ein Eintrag je Hauptmenü, die Seiten öffnen sich daneben; Vorgabe aus `SidebarLayout` */
    iconOnly?: boolean;
    /** Eingeklappt: Kurzwort unter dem Symbol (Vorgabe) oder nur Symbole; Vorgabe aus `SidebarLayout` */
    iconText?: boolean;
    /** Handy: nichts merken, beim Öffnen alles zu ausser der Gruppe der aktuellen Seite; Vorgabe aus `SidebarLayout` */
    mobile?: boolean;
    /** Nach der Wahl eines Eintrags (zusätzlich zum Rahmen) */
    onNavigate?: (link: NavLink | NavGroup) => void;
    label?: string;
    className?: string;
};

function enthaelt(link: NavLink, current?: string): boolean {
    return link.id === current || (link.items ?? []).some((i) => enthaelt(i, current));
}
function gruppeEnthaelt(g: NavGroup, current?: string): boolean {
    return g.id === current || (g.items ?? []).some((i) => enthaelt(i, current));
}
/** Anzahl eines Eintrags samt Unterseiten. Haben alle denselben Text, gilt er auch für die Summe, sonst «offen». */
function anzahlVon(eintrag: NavLink | NavGroup): { count: number; countLabel?: string } {
    const teile = [{ count: Math.max(0, eintrag.count ?? 0), countLabel: eintrag.countLabel }, ...(eintrag.items ?? []).map(anzahlVon)].filter((t) => t.count > 0);
    const text = teile[0]?.countLabel;
    return { count: teile.reduce((s, t) => s + t.count, 0), countLabel: teile.every((t) => t.countLabel === text) ? text : undefined };
}

/** Zahl rechts im Eintrag; Bildschirmleser lesen «, 3 offen» nach der Bezeichnung. */
function Anzahl({ count = 0, countLabel, klein = false }: { count?: number; countLabel?: string; /** eingeklappte Leiste: klein an der Ecke, das Symbol bleibt frei */ klein?: boolean }) {
    if (count <= 0) return null;
    return (
        <span data-edx="menue" data-slot="side-nav-count" className={klein ? 'absolute -top-1 -right-1' : 'inline-flex shrink-0'}>
            <span aria-hidden="true" className={cn('inline-flex items-center justify-center rounded-full bg-primary text-2xs font-semibold tabular-nums text-primary-foreground', klein ? 'h-4 min-w-4 px-1' : 'h-5 min-w-5 px-1.5')}>
                {countText(count)}
            </span>
            <span className="sr-only">
                , {count} {countLabel ?? tr('offen')}
            </span>
        </span>
    );
}

const ZIEL = 'focus-visible:outline-2 focus-visible:outline-ring';

export function SideNav({ groups, current, variant = 'balken', storageKey, controls, iconOnly: iconOnlyProp, iconText, mobile: mobileProp, onNavigate, label = tr('Hauptmenü'), className }: SideNavProps) {
    useUiLanguage();
    const rahmen = useSidebar();
    const schlicht = variant === 'schlicht';
    const mobile = mobileProp ?? rahmen?.mobile ?? false;
    const iconOnly = iconOnlyProp ?? (rahmen ? rahmen.collapsed && !rahmen.sheet : false);
    const merken = Boolean(storageKey) && !mobile;
    const [state, setState] = useState<NavState>(() => {
        const s = navStateLesen(storageKey);
        return mobile ? { offen: {}, einzeln: s.einzeln } : s;
    });

    const speichern = useCallback(
        (next: NavState) => {
            setState(next);
            if (storageKey) {
                // Am Bildschirm alles merken, auf dem Handy nur «Nur ein Menü offen»
                const alt = navStateLesen(storageKey);
                schreiben(NAV_STORAGE_PREFIX + storageKey, JSON.stringify(merken ? next : { offen: alt.offen, einzeln: next.einzeln }));
            }
        },
        [storageKey, merken],
    );

    const gruppenMitItems = groups.filter((g) => g.items?.length);
    const istOffen = (g: NavGroup) => state.offen[g.id] ?? gruppeEnthaelt(g, current);
    const unterOffen = (l: NavLink) => state.offen[`sub:${l.id}`] ?? enthaelt(l, current);
    const offeneGruppen = gruppenMitItems.filter(istOffen);

    const gruppeSetzen = (id: string, auf: boolean) => {
        const offen = { ...state.offen, [id]: auf };
        if (auf && state.einzeln) for (const g of gruppenMitItems) if (g.id !== id) offen[g.id] = false;
        speichern({ ...state, offen });
    };
    const alleSetzen = (auf: boolean) => {
        const offen = { ...state.offen };
        for (const g of gruppenMitItems) offen[g.id] = auf;
        speichern({ ...state, offen });
    };
    const einzelnSetzen = (an: boolean) => {
        const offen = { ...state.offen };
        if (an) {
            // nur die Gruppe der aktuellen Seite (sonst die erste offene) bleibt offen
            const bleibt = gruppenMitItems.find((g) => gruppeEnthaelt(g, current))?.id ?? offeneGruppen[0]?.id;
            for (const g of gruppenMitItems) offen[g.id] = g.id === bleibt;
        }
        speichern({ offen, einzeln: an });
    };

    const gewaehlt = (link: NavLink | NavGroup) => {
        onNavigate?.(link);
        rahmen?.afterSelect(link);
    };

    const zeigeSteuerung = (controls ?? gruppenMitItems.length > 1) && !iconOnly;
    const zuklappen = offeneGruppen.length > 0 || state.einzeln;
    const steuerTitel = zuklappen ? tr('Alle Menüs zuklappen') : tr('Alle Menüs aufklappen');

    if (iconOnly)
        return <EingeklapptesMenu groups={groups} current={current} variant={variant} text={iconText ?? rahmen?.collapsedText ?? true} label={label} onSelect={gewaehlt} className={className} />;

    return (
        <nav data-edx="menue" aria-label={label} data-slot="side-nav" data-variant={variant} className={cn('w-full text-sidebar-foreground', !rahmen && 'rounded-lg bg-sidebar p-2', className)}>
            {zeigeSteuerung && (
                <div data-edx="menue" data-slot="side-nav-controls" className="sticky -top-1 z-(--layer-raised) -mt-1 flex items-center gap-1 bg-sidebar px-1 py-1">
                    <IconButton
                        label={steuerTitel}
                        icon={zuklappen ? <ChevronsDownUpSymbol /> : <ChevronsUpDownSymbol />}
                        size="icon-xs"
                        disabled={zuklappen && offeneGruppen.length === 0}
                        onClick={() => alleSetzen(!zuklappen)}
                    />
                    <IconButton label={tr('Nur ein Menü offen')} icon={<ListCollapseSymbol />} size="icon-xs" pressed={state.einzeln} variant={state.einzeln ? 'default' : 'ghost'} onClick={() => einzelnSetzen(!state.einzeln)} />
                </div>
            )}
            <ul className="space-y-1">
                {groups.map((g) => {
                    const auf = istOffen(g);
                    const mitAktuell = gruppeEnthaelt(g, current);
                    const stil = { '--nav-farbe': g.color ?? 'var(--sidebar-border)', '--nav-symbol': schlicht ? 'var(--muted-foreground)' : (g.color ?? 'currentColor'), '--nav-punkt': schlicht ? 'var(--sidebar-primary)' : (g.color ?? 'currentColor') } as CSSProperties;
                    const kopf = cn(
                        'flex w-full items-center gap-2 text-left text-sm',
                        ZIEL,
                        variant === 'flaeche'
                            ? 'min-h-10 rounded-lg px-2.5 font-semibold bg-[color-mix(in_oklab,var(--nav-farbe)_14%,var(--sidebar))] hover:bg-[color-mix(in_oklab,var(--nav-farbe)_24%,var(--sidebar))] [:root[data-kontrast=an]_&]:border [:root[data-kontrast=an]_&]:border-sidebar-border [:root[data-kontrast=an]_&]:bg-sidebar [&>[data-symbol]_svg]:size-5'
                            : 'rounded-md px-2 py-2 font-medium hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                    );
                    const symbol = g.icon && (
                        <span aria-hidden="true" data-symbol="" className="inline-flex shrink-0 text-(--nav-symbol) [&_svg]:size-4 [:root[data-kontrast=an]_&]:text-sidebar-foreground">
                            {g.icon}
                        </span>
                    );
                    const balken = variant === 'balken' && <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-(--nav-farbe)" />;
                    return (
                        <li key={g.id} style={stil} data-gruppe={g.id}>
                            {g.items?.length ? (
                                <button type="button" aria-expanded={auf} onClick={() => gruppeSetzen(g.id, !auf)} className={cn(kopf, 'cursor-pointer', mitAktuell && 'text-foreground')}>
                                    {balken}
                                    {symbol}
                                    <span className="flex-1 truncate">{g.label}</span>
                                    <Anzahl {...(auf ? { count: g.count, countLabel: g.countLabel } : anzahlVon(g))} />
                                    {!auf && mitAktuell && (
                                        <span data-edx="menue" data-slot="side-nav-dot" className="inline-flex shrink-0 items-center">
                                            <span aria-hidden="true" className="size-2 rounded-full bg-(--nav-punkt) [:root[data-kontrast=an]_&]:bg-sidebar-foreground" />
                                            <span className="sr-only">{tr('(enthält die aktuelle Seite)')}</span>
                                        </span>
                                    )}
                                    <ChevronDownSymbol className={cn('size-4 shrink-0 opacity-70 transition-transform', auf && 'rotate-180')} />
                                </button>
                            ) : (
                                <a
                                    href={g.href}
                                    aria-current={g.id === current ? 'page' : undefined}
                                    onClick={() => gewaehlt(g)}
                                    className={cn(kopf, g.id === current && 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground')}
                                >
                                    {balken}
                                    {symbol}
                                    <span className="flex-1 truncate">{g.label}</span>
                                    <Anzahl count={g.count} countLabel={g.countLabel} />
                                </a>
                            )}
                            {g.items?.length && auf && schlicht ? (
                                <Seitenliste items={g.items} current={current} onSelect={gewaehlt} className="mt-1 mb-3 pl-6" />
                            ) : g.items?.length && auf ? (
                                <ul className={cn('mt-1 space-y-0.5', variant === 'flaeche' ? 'ml-1' : 'ml-4 border-l border-sidebar-border pl-2')}>
                                    {g.items.map((it) =>
                                        it.items?.length ? (
                                            <li key={it.id}>
                                                <button
                                                    type="button"
                                                    aria-expanded={unterOffen(it)}
                                                    onClick={() => speichern({ ...state, offen: { ...state.offen, [`sub:${it.id}`]: !unterOffen(it) } })}
                                                    className={cn('flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0', ZIEL, enthaelt(it, current) && 'text-foreground')}
                                                >
                                                    {it.icon && (
                                                        <span aria-hidden="true" className="inline-flex text-(--nav-symbol)">
                                                            {it.icon}
                                                        </span>
                                                    )}
                                                    <span className="flex-1 truncate">{it.label}</span>
                                                    <Anzahl {...(unterOffen(it) ? { count: it.count, countLabel: it.countLabel } : anzahlVon(it))} />
                                                    <ChevronDownSymbol className={cn('opacity-70 transition-transform', unterOffen(it) && 'rotate-180')} />
                                                </button>
                                                {unterOffen(it) && (
                                                    <ul className="mt-0.5 ml-4 space-y-0.5 border-l border-sidebar-border pl-2">
                                                        {it.items.map((u) => (
                                                            <li key={u.id}>
                                                                <EintragLink link={u} farbe={g.color} aktiv={u.id === current} onSelect={() => gewaehlt(u)} />
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </li>
                                        ) : (
                                            <li key={it.id}>
                                                <EintragLink link={it} farbe={g.color} aktiv={it.id === current} onSelect={() => gewaehlt(it)} />
                                            </li>
                                        ),
                                    )}
                                </ul>
                            ) : null}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

/**
 * Eingeklappte Seitenleiste (#362): ein Eintrag je Hauptmenü mit Symbol und Kurzwort. Ein Klick öffnet die Seiten des
 * Hauptmenüs daneben; Esc, Klick daneben, Verlassen mit Tab und die Wahl einer Seite schliessen.
 */
function EingeklapptesMenu({ groups, current, variant, text, label, onSelect, className }: { groups: NavGroup[]; current?: string; variant: SideNavVariant; text: boolean; label: string; onSelect: (link: NavLink | NavGroup) => void; className?: string }) {
    useUiLanguage();
    const [offen, setOffen] = useState<string | null>(null);
    const id = useId();
    const nav = useRef<HTMLElement>(null);
    const fenster = useRef<HTMLDivElement>(null);
    const [ort, setOrt] = useState<{ left: number; top: number } | null>(null);
    const knopf = useCallback((g: string) => [...(nav.current?.querySelectorAll<HTMLElement>('button[data-hauptmenue]') ?? [])].find((b) => b.dataset.hauptmenue === g), []);

    // Neben dem Eintrag, ganz im Fenster; fest positioniert, weil die Leiste selbst scrollt
    useLayoutEffect(() => {
        if (!offen) return;
        const setzen = () => {
            const b = knopf(offen)?.getBoundingClientRect();
            const h = fenster.current?.offsetHeight ?? 0;
            if (b) setOrt({ left: b.right + 10, top: Math.max(8, Math.min(b.top, window.innerHeight - h - 8)) });
        };
        setzen();
        window.addEventListener('resize', setzen);
        window.addEventListener('scroll', setzen, true);
        return () => {
            window.removeEventListener('resize', setzen);
            window.removeEventListener('scroll', setzen, true);
        };
    }, [offen, knopf]);

    useEffect(() => {
        if (!offen) return;
        const ziel = fenster.current?.querySelector<HTMLElement>('a[aria-current="page"]') ?? fenster.current?.querySelector<HTMLElement>('a[href]');
        ziel?.focus({ preventScroll: true });
        const taste = (e: globalThis.KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            knopf(offen)?.focus();
            setOffen(null);
        };
        const klick = (e: globalThis.MouseEvent) => {
            if (!nav.current?.contains(e.target as Node)) setOffen(null);
        };
        document.addEventListener('keydown', taste);
        document.addEventListener('mousedown', klick);
        return () => {
            document.removeEventListener('keydown', taste);
            document.removeEventListener('mousedown', klick);
        };
    }, [offen, knopf]);

    const schlicht = variant === 'schlicht';
    const flaeche = variant === 'flaeche';
    return (
        <nav
            ref={nav}
            data-edx="menue"
            aria-label={label}
            data-slot="side-nav"
            data-variant={variant}
            data-icon-only=""
            data-icon-text={text ? '' : undefined}
            onBlur={(e) => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOffen(null);
            }}
            className={cn('w-full text-sidebar-foreground', className)}
        >
            <ul className={cn('grid', flaeche ? 'gap-1.5' : 'gap-0.5')}>
                {groups.map((g) => {
                    const aktiv = gruppeEnthaelt(g, current);
                    const auf = offen === g.id;
                    const farbe = schlicht ? undefined : g.color;
                    const stil = { '--nav-farbe': farbe ?? (flaeche ? 'var(--sidebar-border)' : 'var(--sidebar-primary)'), '--nav-symbol': farbe ?? (aktiv ? 'currentColor' : 'var(--muted-foreground)') } as CSSProperties;
                    const kurz = g.short ?? g.label;
                    const klassen = cn(
                        'relative flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-xs [&_svg]:size-5 [&_svg]:shrink-0',
                        ZIEL,
                        text ? 'min-h-14 px-1' : 'h-11',
                        flaeche
                            ? 'bg-[color-mix(in_oklab,var(--nav-farbe)_14%,var(--sidebar))] hover:bg-[color-mix(in_oklab,var(--nav-farbe)_24%,var(--sidebar))] [:root[data-kontrast=an]_&]:border [:root[data-kontrast=an]_&]:border-sidebar-border [:root[data-kontrast=an]_&]:bg-sidebar'
                            : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                        !flaeche && !aktiv && 'text-muted-foreground',
                        !flaeche && auf && 'bg-sidebar-accent text-sidebar-accent-foreground',
                        aktiv && 'font-semibold shadow-[inset_3px_0_0_var(--nav-farbe)] [:root[data-kontrast=an]_&]:border-l-4 [:root[data-kontrast=an]_&]:border-l-sidebar-foreground',
                        aktiv && (flaeche ? 'bg-[color-mix(in_oklab,var(--nav-farbe)_30%,var(--sidebar))]' : 'bg-sidebar-accent text-sidebar-accent-foreground'),
                    );
                    const inhalt = (
                        <>
                            {variant === 'balken' && !aktiv && <span aria-hidden="true" style={{ backgroundColor: g.color ?? 'var(--sidebar-border)' }} className={cn('absolute h-6 w-1 rounded-full', text ? '-left-1' : 'left-0')} />}
                            <span aria-hidden="true" className="inline-flex text-(--nav-symbol) [:root[data-kontrast=an]_&]:text-current">
                                {g.icon ?? (text ? null : <span className="font-semibold">{g.label.slice(0, 2)}</span>)}
                            </span>
                            {text && <span className="max-w-full truncate">{kurz}</span>}
                            {/* Sichtbares Kurzwort bleibt Teil des Namens (WCAG 2.5.3) */}
                            {(!text || kurz !== g.label) && <span className="sr-only">{text ? ` – ${g.label}` : g.label}</span>}
                            <Anzahl {...anzahlVon(g)} klein />
                        </>
                    );
                    return (
                        <li key={g.id} style={stil} data-gruppe={g.id}>
                            {g.items?.length ? (
                                <>
                                    <button type="button" data-hauptmenue={g.id} data-aktiv={aktiv ? '' : undefined} title={g.label} aria-expanded={auf} aria-controls={auf ? id : undefined} onClick={() => setOffen(auf ? null : g.id)} className={klassen}>
                                        {inhalt}
                                        {aktiv && <span className="sr-only"> {tr('(enthält die aktuelle Seite)')}</span>}
                                    </button>
                                    {auf && (
                                        <div
                                            ref={fenster}
                                            id={id}
                                            data-edx="menue"
                                            data-slot="side-nav-flyout"
                                            style={{ left: ort?.left ?? 0, top: ort?.top ?? 0 }}
                                            className="fixed z-(--layer-dropdown) max-h-[calc(100dvh-1rem)] w-64 max-w-[calc(100vw-8rem)] overflow-y-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg"
                                        >
                                            <p className="px-2 pb-1.5 text-sm font-semibold">{g.label}</p>
                                            <Seitenliste
                                                items={g.items}
                                                current={current}
                                                farbe={farbe}
                                                label={g.label}
                                                onSelect={(l) => {
                                                    setOffen(null);
                                                    onSelect(l);
                                                }}
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <a
                                    href={g.href}
                                    title={g.label}
                                    aria-current={g.id === current ? 'page' : undefined}
                                    onClick={() => {
                                        setOffen(null);
                                        onSelect(g);
                                    }}
                                    className={klassen}
                                >
                                    {inhalt}
                                </a>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

/** Seiten eines Hauptmenüs, Untergruppen als Zwischentitel (Variante «Schlicht» und eingeklappte Leiste). */
function Seitenliste({ items, current, farbe, label, onSelect, className }: { items: NavLink[]; current?: string; farbe?: string; label?: string; onSelect: (link: NavLink) => void; className?: string }) {
    return (
        <ul aria-label={label} className={cn('space-y-0.5', className)}>
            {items.map((it) =>
                it.items?.length ? (
                    <li key={it.id} className="pt-2">
                        <p className="flex items-center gap-2 px-2 pb-1 text-xs font-medium text-muted-foreground">
                            <span className="flex-1">{it.label}</span>
                            <Anzahl count={it.count} countLabel={it.countLabel} />
                        </p>
                        <Seitenliste items={it.items} current={current} farbe={farbe} label={it.label} onSelect={onSelect} />
                    </li>
                ) : (
                    <li key={it.id}>
                        <EintragLink link={it} farbe={farbe} aktiv={it.id === current} onSelect={() => onSelect(it)} />
                    </li>
                ),
            )}
        </ul>
    );
}

/** Fenster für «neues Fenster» öffnen (Grösse in % des Bildschirms). */
function fensterOeffnen(e: MouseEvent<HTMLAnchorElement>, link: NavLink) {
    if (link.external !== 'window' || !link.href) return;
    e.preventDefault();
    const w = Math.round((window.screen.availWidth * (link.windowSize?.width ?? 80)) / 100);
    const h = Math.round((window.screen.availHeight * (link.windowSize?.height ?? 80)) / 100);
    window.open(link.href, '_blank', `popup,noopener,noreferrer,width=${w},height=${h}`);
}

function EintragLink({ link, farbe, aktiv, onSelect }: { link: NavLink; farbe?: string; aktiv: boolean; onSelect: () => void }) {
    useUiLanguage();
    const extern = link.external && link.href;
    const hinweis = link.external === 'window' ? tr('(öffnet in neuem Fenster)') : tr('(öffnet in neuem Tab)');
    const symbol = link.icon;
    return (
        <a
            href={link.href}
            aria-current={aktiv ? 'page' : undefined}
            target={extern ? '_blank' : undefined}
            rel={extern ? 'noopener noreferrer' : undefined}
            data-planned={link.planned ? '' : undefined}
            onClick={(e) => {
                fensterOeffnen(e, link);
                onSelect();
            }}
            style={{ '--nav-farbe': farbe ?? 'var(--sidebar-primary)', '--nav-symbol': farbe ?? 'currentColor' } as CSSProperties}
            className={cn(
                'flex w-full items-center gap-2 rounded-md text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0',
                ZIEL,
                'px-2 py-1.5',
                aktiv && 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-[inset_3px_0_0_var(--nav-farbe)] [:root[data-kontrast=an]_&]:border-l-4 [:root[data-kontrast=an]_&]:border-l-sidebar-foreground',
                link.planned && 'text-sidebar-foreground/70',
            )}
        >
            {symbol && (
                <span aria-hidden="true" className={cn('inline-flex shrink-0', !link.planned && 'text-(--nav-symbol) [:root[data-kontrast=an]_&]:text-current')}>
                    {symbol}
                </span>
            )}
            <span className="flex-1 truncate">{link.label}</span>
            <Anzahl count={link.count} countLabel={link.countLabel} />
            {link.planned && <span className="shrink-0 text-xs font-normal text-sidebar-foreground/70">{tr('geplant')}</span>}
            {extern && (
                <>
                    <ExternalLinkSymbol className="size-3 shrink-0 opacity-60" />
                    <span className="sr-only">{hinweis}</span>
                </>
            )}
        </a>
    );
}

/* ---------- Kopf und Fuss ---------- */

export type SideNavHeaderProps = {
    /** Wortmarke des Moduls oder Logo der Instanz (z. B. `<BrandWordmark …/>`) */
    brand: ReactNode;
    /** Modulschlüssel (Modulregister), z. B. «intranet»: Modul-Icon vor der Wortmarke in der gewählten Fassung (#361) */
    module?: string;
    /** Signet für die eingeklappte Leiste; Vorgabe mit `module` das Modul-Icon */
    mark?: ReactNode;
    /** Name der Organisation unter der Wortmarke */
    organization?: string;
    homeHref?: string;
    /** Rechts unter der Wortmarke, z. B. die Signatur «Developed by MarKusSXCH» */
    aside?: ReactNode;
    className?: string;
};

/** Kopf der Seitenleiste: Wortmarke (Link zur Startseite), Organisation, optional Signatur. */
export function SideNavHeader({ brand, module, mark, organization, homeHref = '/', aside, className }: SideNavHeaderProps) {
    useUiLanguage();
    const rahmen = useSidebar();
    const eingeklappt = rahmen ? rahmen.collapsed && !rahmen.sheet : false;
    const symbol = module !== undefined && <ModuleSymbol name={moduleSymbolName(module) ?? 'eduksx'} />;
    const signet = mark ?? symbol;
    if (eingeklappt)
        return (
            <div data-edx="menue" data-slot="side-nav-header" className={cn('flex justify-center p-2', className)}>
                {signet && (
                    <a href={homeHref} aria-label={tr('Zur Startseite')} className={cn('rounded-md', ZIEL)}>
                        {signet}
                    </a>
                )}
            </div>
        );
    return (
        <div data-edx="menue" data-slot="side-nav-header" className={cn('grid gap-1 px-3 pt-3 pb-2', className)}>
            <a href={homeHref} title={tr('Zur Startseite')} className={cn('block rounded-md p-1', ZIEL)}>
                {symbol ? (
                    <span className="flex items-center gap-2">
                        {symbol}
                        {brand}
                    </span>
                ) : (
                    brand
                )}
                <span className="sr-only"> {tr('– zur Startseite')}</span>
            </a>
            {(organization || aside) && (
                <div className="flex items-end justify-between gap-2 px-1 text-xs text-muted-foreground">
                    {organization && <span>{organization}</span>}
                    {aside && <span className="ml-auto text-right">{aside}</span>}
                </div>
            )}
        </div>
    );
}

export type SideNavVersionProps = {
    version: string;
    /** kurzer Commit */
    build?: string;
    /** Stufe als Text, z. B. «Developer Release», «Beta», «RC» (stabil: leer) */
    stage?: string;
    /** Tooltip zur Stufe, z. B. «12 Änderungen seit 0.8.0 – Ziel 0.9.0» */
    stageTitle?: string;
    /** Hinweis zum Betrieb, z. B. «Prototyp» */
    note?: ReactNode;
    /** Versionsseite des Moduls */
    href: string;
    current?: boolean;
    className?: string;
};

/** Version-Box im Fuss der Seitenleiste (GUIDELINE §4.1, zusätzlich zu `AppFooter`). */
export function SideNavVersion({ version, build, stage, stageTitle, note, href, current, className }: SideNavVersionProps) {
    useUiLanguage();
    const rahmen = useSidebar();
    if (rahmen && rahmen.collapsed && !rahmen.sheet) return null;
    return (
        <a
            data-edx="menue"
            href={href}
            data-slot="side-nav-version"
            title={tr('Versionen und Änderungen')}
            aria-current={current ? 'page' : undefined}
            onClick={() => rahmen?.afterSelect({ id: 'version', label: tr('Version') })}
            className={cn(
                'grid gap-0.5 rounded-md border border-dashed border-sidebar-border px-3 py-2 text-xs text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                ZIEL,
                current && 'bg-sidebar-accent text-sidebar-accent-foreground',
                className,
            )}
        >
            <span className="flex items-center gap-2">
                <TagSymbol className="size-3.5 shrink-0" />
                <span className="font-medium">{tr('Version')} {version}</span>
                {build && (
                    <span className="font-mono text-sidebar-foreground/70" translate="no">
                        {build}
                    </span>
                )}
            </span>
            {stage && (
                <span className="pl-5.5 font-medium text-sidebar-foreground" title={stageTitle}>
                    {stage}
                </span>
            )}
            {note && <span className="pl-5.5 text-sidebar-foreground/70">{note}</span>}
        </a>
    );
}

export type SideNavLanguageOption = { code: string; label: string; flag?: ReactNode };
export type SideNavLanguageProps = { languages: SideNavLanguageOption[]; value: string; onChange: (code: string) => void; label?: string; className?: string };

/** Kompakte Sprachwahl im Fuss der Seitenleiste (Sprachnamen in der eigenen Sprache). */
export function SideNavLanguage({ languages, value, onChange, label = tr('Sprache'), className }: SideNavLanguageProps) {
    useUiLanguage();
    const rahmen = useSidebar();
    if (rahmen && rahmen.collapsed && !rahmen.sheet) return null;
    const gewaehlt = languages.find((l) => l.code === value);
    return (
        <label data-edx="menue" data-slot="side-nav-language" className={cn('relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent has-focus-visible:outline-2 has-focus-visible:outline-ring', className)}>
            {gewaehlt?.flag && (
                <span aria-hidden="true" className="inline-flex shrink-0">
                    {gewaehlt.flag}
                </span>
            )}
            <span className="sr-only">{label}</span>
            <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-6 outline-none">
                {languages.map((l) => (
                    <option key={l.code} value={l.code} lang={l.code}>
                        {l.label}
                    </option>
                ))}
            </select>
            <ChevronDownSymbol className="pointer-events-none absolute right-2 size-4 opacity-70" />
        </label>
    );
}

export type SideNavUserProps = {
    name: string;
    /** Zweite Zeile im Knopf, z. B. E-Mail oder Rolle */
    detail?: string;
    /** Adresse des Profilbilds; fehlt es oder lädt es nicht, erscheinen die Initialen */
    image?: string;
    /** Vorgabe: aus dem Namen */
    initials?: string;
    /** Kopf des Menüs: E-Mail (Vorgabe `detail`) */
    email?: string;
    /** Kopf des Menüs: Rolle, z. B. «Lehrperson» */
    role?: string;
    items: MenuItem[];
    className?: string;
};

/** Person im Fuss der Seitenleiste: Profilbild oder Initialen, Name und Menü mit Kopf (Profil, Einstellungen, Abmelden). */
export function SideNavUser({ name, detail, image, initials, email = detail, role, items, className }: SideNavUserProps) {
    useUiLanguage();
    const rahmen = useSidebar();
    const eingeklappt = rahmen ? rahmen.collapsed && !rahmen.sheet : false;
    const avatar = (
        <span aria-hidden="true" className="inline-flex shrink-0 [&>span]:bg-sidebar-accent [&>span]:text-sm [&>span]:font-medium [&>span]:text-sidebar-accent-foreground">
            <Avatar name={name} src={image} initials={initials} />
        </span>
    );
    const kopf = (
        <div className="flex items-center gap-3">
            <span aria-hidden="true" className="inline-flex shrink-0">
                <Avatar name={name} src={image} initials={initials} size="lg" />
            </span>
            <span className="grid min-w-0">
                <span className="truncate font-medium">{name}</span>
                {email && <span className="truncate text-xs text-muted-foreground">{email}</span>}
                {role && <span className="truncate text-xs text-muted-foreground">{tr('Rolle:')} {role}</span>}
            </span>
        </div>
    );
    return (
        <div data-edx="menue" data-slot="side-nav-user" className={cn('[&_[data-slot=dropdown-menu]]:w-full [&_[data-slot=dropdown-menu]>div]:top-auto [&_[data-slot=dropdown-menu]>div]:bottom-full [&_[data-slot=dropdown-menu]>div]:mb-1', className)}>
            <DropdownMenu
                trigger={null}
                label={tr('Menü für {0}', name)}
                items={items}
                header={kopf}
                renderTrigger={(p) => (
                    <button
                        type="button"
                        {...p}
                        aria-label={eingeklappt ? tr('Menü für {0}', name) : undefined}
                        title={eingeklappt ? name : undefined}
                        className={cn('flex w-full cursor-pointer items-center gap-2 rounded-md p-1.5 text-left text-sm hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent', ZIEL, eingeklappt && 'justify-center')}
                    >
                        {avatar}
                        {!eingeklappt && (
                            <>
                                <span className="grid min-w-0 flex-1">
                                    <span className="truncate font-medium">{name}</span>
                                    {detail && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
                                </span>
                                <ChevronsUpDownSymbol className="size-4 shrink-0 opacity-70" />
                            </>
                        )}
                    </button>
                )}
            />
        </div>
    );
}

/* ---------- SidebarLayout ---------- */

export type SidebarLayoutProps = {
    /** Kopf der Seitenleiste (fest), z. B. `SideNavHeader` */
    header?: ReactNode;
    /** Menüs (scrollen), z. B. `SideNav` */
    nav: ReactNode;
    /** Fuss der Seitenleiste (fest): `SideNavVersion`, `SideNavLanguage`, `SideNavUser` */
    footer?: ReactNode;
    /** Kopfzeile über dem Inhalt (ohne Wortmarke, Sprache, Person; GUIDELINE §4.2). Der Knopf «Menü» steht davor. */
    topbar?: ReactNode;
    children: ReactNode;
    /** Zustand «eingeklappt» gesteuert statt gemerkt */
    collapsed?: boolean;
    /** Eingeklappt: Kurzwort unter dem Symbol (Vorgabe) oder mit `false` nur Symbole (#362) */
    collapsedText?: boolean;
    onCollapsedChange?: (v: boolean) => void;
    /** Für Tests und Testseite: Handy bzw. Desktop erzwingen */
    forceMode?: 'desk' | 'mobile';
    /** Titel des Seitenpanels auf dem Handy */
    sheetTitle?: string;
    /** Höhe der festen Seitenleiste (Vorgabe `100dvh`; unter einer festen Kopfzeile z. B. `calc(100dvh - 4rem)`) */
    height?: string;
    /** Abstand oben, an dem die Seitenleiste klebt (Vorgabe `0`; unter einer festen Kopfzeile deren Höhe) */
    top?: string;
    className?: string;
};

/** Knopf «Menü ein-/ausblenden» (in der Kopfzeile). */
export function SidebarTrigger({ className }: { className?: string }) {
    useUiLanguage();
    const r = useSidebar();
    if (!r) return null;
    const auf = r.sheet ? r.openSheet : !r.collapsed;
    return <IconButton data-edx="menue" label={r.sheet ? tr('Menü öffnen') : auf ? tr('Menü einklappen') : tr('Menü ausklappen')} icon={<PanelLeftSymbol />} size="icon-sm" aria-expanded={auf} onClick={r.toggle} className={className} />;
}

/** Wischen auf dem Handy: von links nach rechts öffnet, von rechts nach links schliesst. */
export function swipeDirection(dx: number, dy: number, ms: number): 'open' | 'close' | null {
    if (ms >= 700 || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) / 2) return null;
    return dx > 0 ? 'open' : 'close';
}

function blocktWischen(target: EventTarget | null): boolean {
    let el = target instanceof Element ? target : null;
    while (el && el !== document.body) {
        if (el.matches('input, textarea, select, [contenteditable="true"], [data-no-swipe]')) return true;
        if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
            const o = getComputedStyle(el).overflowX;
            if (o === 'auto' || o === 'scroll') return true;
        }
        el = el.parentElement;
    }
    return false;
}

export function SidebarLayout({ header, nav, footer, topbar, children, collapsed: collapsedProp, onCollapsedChange, collapsedText = true, forceMode, sheetTitle = tr('Menü'), height = '100dvh', top = '0', className }: SidebarLayoutProps) {
    useUiLanguage();
    const deskMedia = useDesk();
    const desk = forceMode ? forceMode === 'desk' : deskMedia;
    const overlay = useSidebarOverlay();
    const sheet = !desk || overlay;
    const [collapsedIntern, setCollapsedIntern] = useState(() => typeof window !== 'undefined' && lesen(NAV_COLLAPSED_KEY) === 'ja');
    const collapsed = collapsedProp ?? collapsedIntern;
    const setCollapsed = useCallback(
        (v: boolean) => {
            if (collapsedProp === undefined) {
                setCollapsedIntern(v);
                schreiben(NAV_COLLAPSED_KEY, v ? 'ja' : null);
            }
            onCollapsedChange?.(v);
        },
        [collapsedProp, onCollapsedChange],
    );
    const [openSheet, setOpenSheet] = useState(false);
    const [breite, setBreite] = useState<number>(() => {
        const v = Number(typeof window === 'undefined' ? NaN : lesen(NAV_WIDTH_KEY));
        return v >= NAV_WIDTH.min && v <= NAV_WIDTH.max ? v : NAV_WIDTH.default;
    });
    const breiteSetzen = (px: number | null) => {
        const v = px === null ? NAV_WIDTH.default : clampNavWidth(px);
        setBreite(v);
        schreiben(NAV_WIDTH_KEY, px === null ? null : String(v));
    };

    const toggle = useCallback(() => {
        if (sheet) setOpenSheet((o) => !o);
        else setCollapsed(!collapsed);
    }, [sheet, collapsed, setCollapsed]);

    // Ctrl/⌘ B blendet das Menü ein und aus (nicht in Eingabefeldern)
    useEffect(() => {
        const onKey = (e: globalThis.KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key?.toLowerCase() === 'b') {
                const t = e.target;
                if (t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]')) return;
                e.preventDefault();
                toggle();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [toggle]);

    // Wischen nur auf dem Handy
    useEffect(() => {
        if (desk) return;
        let start: { x: number; y: number; t: number } | null = null;
        const onStart = (e: TouchEvent) => {
            start = e.touches.length === 1 && !blocktWischen(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null;
        };
        const onEnd = (e: TouchEvent) => {
            if (!start) return;
            const t = e.changedTouches[0];
            const r = swipeDirection(t.clientX - start.x, t.clientY - start.y, Date.now() - start.t);
            start = null;
            if (r === 'open') setOpenSheet(true);
            else if (r === 'close') setOpenSheet(false);
        };
        document.addEventListener('touchstart', onStart, { passive: true });
        document.addEventListener('touchend', onEnd, { passive: true });
        return () => {
            document.removeEventListener('touchstart', onStart);
            document.removeEventListener('touchend', onEnd);
        };
    }, [desk]);

    const afterSelect = useCallback(
        (link: NavLink | NavGroup) => {
            if (sheet) setOpenSheet(false);
            else if ('collapse' in link && link.collapse) setCollapsed(true);
        },
        [sheet, setCollapsed],
    );

    const ctx = useMemo<SidebarContextValue>(() => ({ collapsed, setCollapsed, collapsedText, sheet, mobile: !desk, openSheet, setOpenSheet, toggle, afterSelect }), [collapsed, setCollapsed, collapsedText, sheet, desk, openSheet, toggle, afterSelect]);

    // Aktuelle Seite in der Seitenleiste sichtbar machen (nur die Leiste scrollt, nicht die Seite)
    const navRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const box = navRef.current;
        const el = box?.querySelector<HTMLElement>('[aria-current="page"], [data-aktiv]');
        if (!box || !el) return;
        const a = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - (b.height - a.height) / 2;
    });

    const inhalt = (
        <div className="flex h-full min-h-0 flex-col">
            {header && <div className="shrink-0">{header}</div>}
            <div ref={navRef} data-edx="menue" data-slot="sidebar-nav" className={cn('min-h-0 flex-1 overflow-y-auto', collapsed && !sheet ? 'px-1.5 py-1.5' : 'px-2 py-1')}>
                {nav}
            </div>
            {footer && <div className="grid shrink-0 gap-1 border-t border-sidebar-border p-2">{footer}</div>}
        </div>
    );

    const breitePx = collapsed ? (collapsedText ? NAV_COLLAPSED_WIDTH.text : NAV_COLLAPSED_WIDTH.icons) : breite;

    return (
        <SidebarContext.Provider value={ctx}>
            <div data-edx="menue" data-slot="sidebar-layout" data-mode={sheet ? 'sheet' : collapsed ? 'icons' : 'docked'} className={cn('flex min-h-0 w-full', className)}>
                {!sheet && (
                    <aside data-edx="menue" data-slot="sidebar" data-print="hide" aria-label={tr('Seitenleiste')} style={{ width: breitePx, height, top }} className="sticky top-0 flex shrink-0 flex-col has-data-[slot=side-nav-flyout]:z-(--layer-dropdown) border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
                        {inhalt}
                        {!collapsed && <Splitter breite={breite} onChange={breiteSetzen} />}
                    </aside>
                )}
                {sheet && (
                    <Sheet open={openSheet} onOpenChange={setOpenSheet} side="left" size="sm" title={sheetTitle} className="bg-sidebar p-0 text-sidebar-foreground">
                        {inhalt}
                    </Sheet>
                )}
                <div className="flex min-w-0 flex-1 flex-col">
                    {/* Breadcrumbs bleiben immer stehen (§2.17): die Leiste klebt unter der Kopfzeile, scrollt nie mit. */}
                    <div data-edx="menue" data-slot="sidebar-topbar" data-print="hide" role="region" aria-label={tr('Kopfleiste')} style={{ top }} className="sticky z-(--layer-raised) flex items-center gap-2 border-b border-border bg-background px-2 py-1.5">
                        <SidebarTrigger />
                        <div className="min-w-0 flex-1">{topbar}</div>
                    </div>
                    <div className="min-w-0 flex-1">{children}</div>
                </div>
            </div>
        </SidebarContext.Provider>
    );
}

function Splitter({ breite, onChange }: { breite: number; onChange: (px: number | null) => void }) {
    useUiLanguage();
    const start = useRef<{ x: number; w: number } | null>(null);
    const down = (e: PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        start.current = { x: e.clientX, w: breite };
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent<HTMLDivElement>) => {
        if (start.current) onChange(start.current.w + e.clientX - start.current.x);
    };
    const up = () => {
        start.current = null;
    };
    const key = (e: KeyboardEvent<HTMLDivElement>) => {
        const d = { ArrowLeft: -NAV_WIDTH.step, ArrowRight: NAV_WIDTH.step }[e.key];
        if (d) {
            e.preventDefault();
            onChange(breite + d);
        } else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            onChange(e.key === 'Home' ? NAV_WIDTH.min : NAV_WIDTH.max);
        }
    };
    return (
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label={tr('Breite der Seitenleiste')}
            aria-valuemin={NAV_WIDTH.min}
            aria-valuemax={NAV_WIDTH.max}
            aria-valuenow={breite}
            tabIndex={0}
            title={tr('Ziehen = Breite ändern, Doppelklick = Standardbreite')}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onDoubleClick={() => onChange(null)}
            onKeyDown={key}
            className="absolute inset-y-0 -right-1.5 z-(--layer-raised) w-3 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:bg-transparent hover:after:bg-ring focus-visible:outline-none focus-visible:after:bg-ring"
        />
    );
}
