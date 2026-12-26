import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button, IconButton } from './button';
import { LayoutGridSymbol, MinusSymbol, MoveDiagonal2Symbol, MoveSymbol, XSymbol } from './symbols';
import type { ViewWidth } from './view-width-toggle';
import { tr, useUiLanguage } from '../lib/i18n';

/**
 * Arbeitsfläche (DS24, KONZEPT-OBERFLAECHE §3.7, #111): verschiebbare und vergrösserbare Fenster, Taskleiste und
 * «Anordnen» – optional, **nur auf dem Desktop (`desk`) in den Ansichten Breit und Voll**. Sonst zeigt der Baustein
 * `fallback` (im Modul: Tabs §3.5 und Detailspalte §3.6) bzw. die Inhalte der Fenster untereinander.
 *
 * Ganz per Tastatur: Taskleiste mit Tab erreichbar, `Alt+Bild↓` / `Alt+Bild↑` wechselt das Fenster, der Griff
 * «verschieben» bzw. «Grösse ändern» reagiert auf die Pfeiltasten (mit Shift in grösseren Schritten), × schliesst.
 * Fenster haben einen Titel und die Rolle `dialog`, sind aber nicht modal (`aria-modal="false"`).
 */

/** Gleiche Bedingung wie die CSS-Variante `desk` (KONZEPT-TOKENS 4.2): ab 640 px, ausser Handy quer. */
export const DESK_MEDIA_QUERY = '(min-width: 40rem) and (pointer: fine), (min-width: 40rem) and (min-height: 501px)';

function subscribeDesk(cb: () => void) {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
    const mq = window.matchMedia(DESK_MEDIA_QUERY);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
}
function deskSnapshot() {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(DESK_MEDIA_QUERY).matches;
}

/** Desktop-Bedienung aktiv (Gegenstück in JS zur Variante `desk`). Ohne `matchMedia` (Server, Tests): `false`. */
export function useDesk(): boolean {
    return useSyncExternalStore(subscribeDesk, deskSnapshot, () => false);
}

/** Ansichten, in denen die Arbeitsfläche angeboten wird (DS24). */
export const WORKSPACE_VIEWS: ViewWidth[] = ['wide', 'full'];

/** Arbeitsfläche nur auf dem Desktop und in den Ansichten Breit oder Voll. */
export function workspaceAvailable(view: ViewWidth, desk: boolean): boolean {
    return desk && WORKSPACE_VIEWS.includes(view);
}

export type WorkspaceWindow = {
    id: string;
    title: string;
    children: ReactNode;
    /** Startlage und -grösse in px (sonst gestaffelt) */
    x?: number;
    y?: number;
    width?: number;
    height?: number;
};

export type WorkspaceProps = {
    /** Gewählte Ansicht der Person (`useViewWidth`) */
    view: ViewWidth;
    windows: WorkspaceWindow[];
    /** Name der Arbeitsfläche für Bildschirmleser */
    label?: string;
    /** Ersatz in schmalen Ansichten und auf Handy/Tablet ohne `desk` (Tabs, Detailspalte) */
    fallback?: ReactNode;
    /** Fenster geschlossen (×) */
    onClose?: (id: string) => void;
    /** Desktop-Erkennung überschreiben (Tests, Vorschau); Vorgabe `useDesk()` */
    desk?: boolean;
    /** Höhe der Fläche (CSS), Vorgabe 36rem */
    height?: string;
    className?: string;
};

type Layout = { x: number; y: number; w: number; h: number; minimized: boolean };

export const WORKSPACE_MIN_WIDTH = 240;
export const WORKSPACE_MIN_HEIGHT = 160;
const STEP = 16;
const STEP_LARGE = 64;
const FALLBACK_AREA = { w: 960, h: 576 };

function startLayout(win: WorkspaceWindow, index: number): Layout {
    return {
        x: win.x ?? 24 + index * 32,
        y: win.y ?? 24 + index * 32,
        w: Math.max(WORKSPACE_MIN_WIDTH, win.width ?? 360),
        h: Math.max(WORKSPACE_MIN_HEIGHT, win.height ?? 240),
        minimized: false,
    };
}

/** Fenster in ein Raster anordnen (Spalten = aufgerundete Wurzel der Anzahl). */
export function arrangeWindows(count: number, area: { w: number; h: number }, gap = 12): Array<Pick<Layout, 'x' | 'y' | 'w' | 'h'>> {
    if (count <= 0) return [];
    const cols = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / cols);
    const w = Math.max(WORKSPACE_MIN_WIDTH, Math.floor((area.w - gap * (cols + 1)) / cols));
    const h = Math.max(WORKSPACE_MIN_HEIGHT, Math.floor((area.h - gap * (rows + 1)) / rows));
    return Array.from({ length: count }, (_, i) => ({ x: gap + (i % cols) * (w + gap), y: gap + Math.floor(i / cols) * (h + gap), w, h }));
}

/** Arbeitsfläche mit Fenstern und Taskleiste; ausserhalb von Breit/Voll auf dem Desktop der Ersatz. */
export function Workspace({ view, windows, label = tr('Arbeitsfläche'), fallback, onClose, desk, height = '36rem', className }: WorkspaceProps) {
    useUiLanguage();
    const detected = useDesk();
    const available = workspaceAvailable(view, desk ?? detected);
    if (!available) {
        return (
            <div data-edx="arbeitsflaeche" data-slot="workspace-fallback" className={className}>
                {fallback ?? (
                    <div className="space-y-4">
                        {windows.map((w) => (
                            <section key={w.id} aria-label={w.title} className="rounded-lg border border-border bg-card p-4 text-card-foreground">
                                <h3 className="mb-2 text-sm font-semibold">{w.title}</h3>
                                <div className="text-sm">{w.children}</div>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        );
    }
    return <WindowArea windows={windows} label={label} onClose={onClose} height={height} className={className} />;
}

function WindowArea({ windows, label, onClose, height, className }: { windows: WorkspaceWindow[]; label: string; onClose?: (id: string) => void; height: string; className?: string }) {
    useUiLanguage();
    const baseId = useId();
    const areaRef = useRef<HTMLDivElement>(null);
    const winRefs = useRef(new Map<string, HTMLDivElement>());
    const [layouts, setLayouts] = useState<Record<string, Layout>>({});
    const [closed, setClosed] = useState<string[]>([]);
    const [order, setOrder] = useState<string[]>(() => windows.map((w) => w.id));
    const [announce, setAnnounce] = useState('');
    const pendingFocus = useRef<string | null>(null);

    const open = windows.filter((w) => !closed.includes(w.id));
    const layoutOf = (id: string): Layout => {
        const i = windows.findIndex((w) => w.id === id);
        return layouts[id] ?? startLayout(windows[i], Math.max(0, i));
    };
    // Reihenfolge der Stapelung: zuletzt aktiviertes Fenster oben; neue Fenster kommen oben dazu.
    const stack = [...order.filter((id) => open.some((w) => w.id === id)), ...open.map((w) => w.id).filter((id) => !order.includes(id))];
    const visible = stack.filter((id) => !layoutOf(id).minimized);
    const activeId = visible[visible.length - 1];

    const area = () => {
        const el = areaRef.current;
        const w = el?.clientWidth ?? 0;
        const h = el?.clientHeight ?? 0;
        return w > 0 && h > 0 ? { w, h } : FALLBACK_AREA;
    };
    const clamp = (l: Layout): Layout => {
        const a = area();
        const w = Math.min(Math.max(WORKSPACE_MIN_WIDTH, l.w), a.w);
        const h = Math.min(Math.max(WORKSPACE_MIN_HEIGHT, l.h), a.h);
        return { ...l, w, h, x: Math.min(Math.max(0, l.x), a.w - w), y: Math.min(Math.max(0, l.y), a.h - h) };
    };
    const update = (id: string, change: (l: Layout) => Layout) => setLayouts((prev) => ({ ...prev, [id]: clamp(change(prev[id] ?? layoutOf(id))) }));

    const activate = useCallback((id: string, focus = false) => {
        setOrder((prev) => [...prev.filter((x) => x !== id), id]);
        if (focus) pendingFocus.current = id;
    }, []);

    useEffect(() => {
        const id = pendingFocus.current;
        if (!id) return;
        pendingFocus.current = null;
        winRefs.current.get(id)?.focus();
    });

    const title = (id: string) => windows.find((w) => w.id === id)?.title ?? id;

    const close = (id: string) => {
        setClosed((prev) => [...prev, id]);
        setAnnounce(tr('Fenster «{0}» geschlossen', title(id)));
        const next = visible.filter((x) => x !== id);
        if (next.length) pendingFocus.current = next[next.length - 1];
        onClose?.(id);
    };
    const minimize = (id: string) => {
        update(id, (l) => ({ ...l, minimized: true }));
        setAnnounce(tr('Fenster «{0}» minimiert', title(id)));
        const next = visible.filter((x) => x !== id);
        if (next.length) pendingFocus.current = next[next.length - 1];
    };
    const restore = (id: string) => {
        update(id, (l) => ({ ...l, minimized: false }));
        activate(id, true);
    };
    const onTaskbar = (id: string) => {
        const l = layoutOf(id);
        if (l.minimized) restore(id);
        else if (id === activeId) minimize(id);
        else activate(id, true);
    };
    const arrange = () => {
        const ids = stack.filter((id) => !layoutOf(id).minimized);
        const cells = arrangeWindows(ids.length, area());
        setLayouts((prev) => {
            const next = { ...prev };
            ids.forEach((id, i) => {
                next[id] = { ...(prev[id] ?? layoutOf(id)), ...cells[i], minimized: false };
            });
            return next;
        });
        setAnnounce(tr('{0} Fenster angeordnet', ids.length));
    };

    /** Alt+Bild↓ / Alt+Bild↑: nächstes bzw. voriges sichtbares Fenster. */
    const onAreaKey = (e: KeyboardEvent) => {
        if (!e.altKey || (e.key !== 'PageDown' && e.key !== 'PageUp') || visible.length === 0) return;
        e.preventDefault();
        const ids = [...visible].sort();
        const i = activeId ? ids.indexOf(activeId) : -1;
        const next = ids[(i + (e.key === 'PageDown' ? 1 : ids.length - 1)) % ids.length];
        activate(next, true);
        setAnnounce(tr('Fenster «{0}»', title(next)));
    };

    const arrowDelta = (e: KeyboardEvent): [number, number] | null => {
        const s = e.shiftKey ? STEP_LARGE : STEP;
        if (e.key === 'ArrowLeft') return [-s, 0];
        if (e.key === 'ArrowRight') return [s, 0];
        if (e.key === 'ArrowUp') return [0, -s];
        if (e.key === 'ArrowDown') return [0, s];
        return null;
    };
    const onMoveKey = (id: string, e: KeyboardEvent) => {
        const d = arrowDelta(e);
        if (!d) return;
        e.preventDefault();
        const l = clamp({ ...layoutOf(id), x: layoutOf(id).x + d[0], y: layoutOf(id).y + d[1] });
        update(id, () => l);
        setAnnounce(tr('«{0}» links {1}, oben {2}', title(id), l.x, l.y));
    };
    const onResizeKey = (id: string, e: KeyboardEvent) => {
        const d = arrowDelta(e);
        if (!d) return;
        e.preventDefault();
        const l = clamp({ ...layoutOf(id), w: layoutOf(id).w + d[0], h: layoutOf(id).h + d[1] });
        update(id, () => l);
        setAnnounce(tr('«{0}» {1} × {2} Pixel', title(id), l.w, l.h));
    };

    /** Ziehen mit Maus, Stift oder Finger: kind «move» verschiebt, «resize» ändert die Grösse. */
    const startDrag = (id: string, kind: 'move' | 'resize', e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0) return;
        if (kind === 'move' && (e.target as HTMLElement).closest('button')) return;
        e.preventDefault();
        activate(id);
        const start = layoutOf(id);
        const sx = e.clientX;
        const sy = e.clientY;
        const target = e.currentTarget;
        target.setPointerCapture?.(e.pointerId);
        const move = (ev: globalThis.PointerEvent) => {
            const dx = ev.clientX - sx;
            const dy = ev.clientY - sy;
            update(id, () => (kind === 'move' ? { ...start, x: start.x + dx, y: start.y + dy } : { ...start, w: start.w + dx, h: start.h + dy }));
        };
        const end = () => {
            target.removeEventListener('pointermove', move);
            target.removeEventListener('pointerup', end);
            target.removeEventListener('pointercancel', end);
        };
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', end);
        target.addEventListener('pointercancel', end);
    };

    const hintId = `${baseId}-hinweis`;
    return (
        <div data-edx="arbeitsflaeche" data-slot="workspace" className={cn('flex flex-col overflow-hidden rounded-lg border border-border bg-muted/40', className)}>
            <div ref={areaRef} role="region" aria-label={label} aria-describedby={hintId} onKeyDown={onAreaKey} className="relative shrink-0 overflow-hidden" style={{ height }}>
                <p id={hintId} className="sr-only">
                    {tr('Alt+Bild ab und Alt+Bild auf wechseln das Fenster. Griffe «verschieben» und «Grösse ändern» mit den Pfeiltasten bedienen, mit Shift in grösseren Schritten.')}
                </p>
                {open.map((w) => {
                    const l = layoutOf(w.id);
                    if (l.minimized) return null;
                    const titleId = `${baseId}-${w.id}-titel`;
                    const active = w.id === activeId;
                    return (
                        <div
                            key={w.id}
                            ref={(el) => {
                                if (el) winRefs.current.set(w.id, el);
                                else winRefs.current.delete(w.id);
                            }}
                            role="dialog"
                            aria-modal="false"
                            aria-labelledby={titleId}
                            tabIndex={-1}
                            data-edx="arbeitsflaeche"
                            data-slot="workspace-window"
                            data-aktiv={active ? 'an' : undefined}
                            onFocusCapture={() => !active && activate(w.id)}
                            onPointerDownCapture={() => !active && activate(w.id)}
                            className={cn(
                                'absolute flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-md outline-none',
                                active ? 'border-ring shadow-lg' : 'border-border',
                                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                            )}
                            style={{ left: l.x, top: l.y, width: l.w, height: l.h, zIndex: 1 + stack.indexOf(w.id) }}
                        >
                            <div
                                className={cn('flex shrink-0 cursor-move items-center gap-1 border-b border-border py-1 pr-1 pl-1 select-none', active ? 'bg-secondary text-secondary-foreground' : 'bg-muted text-muted-foreground')}
                                onPointerDown={(e) => startDrag(w.id, 'move', e)}
                            >
                                <IconButton label={tr('«{0}» verschieben (Pfeiltasten)', w.title)} icon={<MoveSymbol />} size="icon-xs" tooltipSide="bottom" onKeyDown={(e) => onMoveKey(w.id, e)} />
                                <h3 id={titleId} className="min-w-0 flex-1 truncate text-sm font-semibold">
                                    {w.title}
                                    {active && <span className="sr-only"> {tr('(aktiv)')}</span>}
                                </h3>
                                <IconButton label={tr('«{0}» minimieren', w.title)} icon={<MinusSymbol />} size="icon-xs" tooltipSide="bottom" onClick={() => minimize(w.id)} />
                                <IconButton label={tr('«{0}» schliessen', w.title)} icon={<XSymbol />} size="icon-xs" tooltipSide="bottom" onClick={() => close(w.id)} />
                            </div>
                            <div className="min-h-0 flex-1 overflow-auto p-3 text-sm">{w.children}</div>
                            <div className="absolute right-0 bottom-0" onPointerDown={(e) => startDrag(w.id, 'resize', e)}>
                                <IconButton
                                    label={tr('Grösse von «{0}» ändern (Pfeiltasten)', w.title)}
                                    icon={<MoveDiagonal2Symbol />}
                                    size="icon-xs"
                                    className="cursor-nwse-resize"
                                    onKeyDown={(e) => onResizeKey(w.id, e)}
                                />
                            </div>
                        </div>
                    );
                })}
                {open.length === 0 && <p className="p-4 text-sm text-muted-foreground">{tr('Keine Fenster offen.')}</p>}
            </div>
            <div role="group" aria-label={tr('Taskleiste')} data-edx="arbeitsflaeche" data-slot="workspace-taskbar" className="flex flex-wrap items-center gap-1 border-t border-border bg-background p-1">
                {stack.length > 0 &&
                    [...open].map((w) => {
                        const l = layoutOf(w.id);
                        return (
                            <Button
                                key={w.id}
                                size="sm"
                                variant={w.id === activeId ? 'secondary' : 'ghost'}
                                aria-pressed={!l.minimized}
                                className={cn(w.id === activeId && 'font-semibold')}
                                onClick={() => onTaskbar(w.id)}
                            >
                                {w.title}
                                {l.minimized && <span className="text-xs text-muted-foreground">{tr('(minimiert)')}</span>}
                            </Button>
                        );
                    })}
                <span className="flex-1" />
                <Button size="sm" variant="outline" onClick={arrange} disabled={visible.length === 0}>
                    <LayoutGridSymbol />
                    {tr('Anordnen')}
                </Button>
            </div>
            <p aria-live="polite" className="sr-only">
                {announce}
            </p>
        </div>
    );
}
