import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Begriff» (Daten anzeigen, KONZEPT-BAUSTEINE 2.46): Begriff aus dem Glossar (EduKSX-Glossary), fein gepunktet
 * unterstrichen (Farben `term-underline`/`term-underline-hover` aus dem Theme). Beim Darüberfahren, Fokussieren
 * oder ersten Antippen ein Tooltip mit Abkürzung, Bezeichnung und Kurzbeschreibung; Klick (zweites Antippen) öffnet
 * den Eintrag. Mehrdeutige Abkürzungen zeigen alle Bedeutungen (Knopf mit Liste, Pfeil ab/Enter öffnet).
 * Im Code als `<Term>`, im Freitext automatisch mit `<TermText>` – nur in Anzeigen, nie in Eingabefeldern, Code oder
 * Links; der gespeicherte Text bleibt unverändert. Abschaltbar je Person (`eduksx:begriffe` = "aus"); dann und bei
 * unbekanntem Begriff erscheint normaler Text.
 */

export type TermEntry = { id: string; abk?: string; bez: string; kurz?: string; aliases?: string[]; historisch?: boolean };

export const TERM_STORAGE_KEY = 'eduksx:begriffe';

type GlossaryValue = { entries: TermEntry[]; href: (id: string) => string; enabled: boolean };
const GlossaryContext = createContext<GlossaryValue>({ entries: [], href: (id) => `#${id}`, enabled: false });

export function readTermHighlight(): boolean {
    try {
        return typeof window === 'undefined' || window.localStorage.getItem(TERM_STORAGE_KEY) !== 'aus';
    } catch {
        return true;
    }
}

export function writeTermHighlight(on: boolean) {
    try {
        if (on) window.localStorage.removeItem(TERM_STORAGE_KEY);
        else window.localStorage.setItem(TERM_STORAGE_KEY, 'aus');
        window.dispatchEvent(new StorageEvent('storage', { key: TERM_STORAGE_KEY }));
    } catch {
        /* ohne Speicher bleibt die Vorgabe */
    }
}

/** Einstellung «Begriffe hervorheben» lesen und mitverfolgen. */
export function useTermHighlight(): [boolean, (on: boolean) => void] {
    const [on, setOn] = useState(readTermHighlight);
    useEffect(() => {
        const sync = (e: StorageEvent) => {
            if (e.key === TERM_STORAGE_KEY || e.key === null) setOn(readTermHighlight());
        };
        window.addEventListener('storage', sync);
        return () => window.removeEventListener('storage', sync);
    }, []);
    return [on, (v) => { writeTermHighlight(v); setOn(v); }];
}

export function GlossaryProvider({ entries, href = (id) => `#${id}`, enabled, children }: { entries: TermEntry[]; href?: (id: string) => string; enabled?: boolean; children: ReactNode }) {
    const [highlight] = useTermHighlight();
    const value = useMemo(() => ({ entries, href, enabled: enabled ?? highlight }), [entries, href, enabled, highlight]);
    return <GlossaryContext.Provider value={value}>{children}</GlossaryContext.Provider>;
}

/** Alle Einträge zu einer Abkürzung oder einem Alias (gross/klein wird beachtet: «SL» ≠ «sl»). */
export function findTerms(entries: TermEntry[], key: string): TermEntry[] {
    return entries.filter((e) => e.abk === key || e.aliases?.includes(key));
}

function escapeRe(s: string) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Text in Abschnitte zerlegen: Zeichenketten und gefundene Begriffe (nur ganze Wörter, längste zuerst). */
export function splitTerms(text: string, entries: TermEntry[]): (string | { term: string })[] {
    const keys = Array.from(new Set(entries.flatMap((e) => [e.abk, ...(e.aliases ?? [])]).filter((k): k is string => !!k && k.length > 1))).sort((a, b) => b.length - a.length);
    if (keys.length === 0 || text === '') return [text];
    const re = new RegExp(`(?<![\\p{L}\\p{N}])(${keys.map(escapeRe).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
    const out: (string | { term: string })[] = [];
    let last = 0;
    for (const m of text.matchAll(re)) {
        const start = m.index ?? 0;
        if (start > last) out.push(text.slice(last, start));
        out.push({ term: m[1]! });
        last = start + m[1]!.length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

const WIDTH = 300;

export function Term({ id, match, children, className }: { id?: string; match?: string; children?: ReactNode; className?: string }) {
    const { entries: all, enabled, href } = useContext(GlossaryContext);
    const entries = id ? all.filter((e) => e.id === id) : findTerms(all, match ?? (typeof children === 'string' ? children : ''));
    const label = children ?? (entries[0] ? entries[0].abk || entries[0].bez : (match ?? id));
    if (!enabled || entries.length === 0) return <>{label}</>;
    return (
        <TermTrigger entries={entries} href={href} className={className}>
            {label}
        </TermTrigger>
    );
}

export function TermText({ text }: { text: string }) {
    const { entries, enabled } = useContext(GlossaryContext);
    if (!enabled) return <>{text}</>;
    return (
        <>
            {splitTerms(text, entries).map((p, i) =>
                typeof p === 'string' ? (
                    p
                ) : (
                    <Term key={i} match={p.term}>
                        {p.term}
                    </Term>
                ),
            )}
        </>
    );
}

function TermTrigger({ entries, href, children, className }: { entries: TermEntry[]; href: (id: string) => string; children: ReactNode; className?: string }) {
    useUiLanguage();
    const anchor = useRef<HTMLSpanElement>(null);
    const card = useRef<HTMLDivElement>(null);
    const timer = useRef<number | null>(null);
    const pointer = useRef('mouse');
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ top: 0, left: 0 });
    const cardId = useId();
    const single = entries.length === 1;

    const later = (fn: () => void, ms: number) => {
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(fn, ms);
    };
    const show = () => later(() => setOpen(true), 300);
    const hide = () => later(() => setOpen(false), 150);
    const close = () => {
        if (timer.current) window.clearTimeout(timer.current);
        setOpen(false);
    };
    // Zeitgeber beim Entfernen stoppen, sonst setzt er den Zustand nach dem Abbau (z. B. Testumgebung schon weg).
    useEffect(
        () => () => {
            if (timer.current) window.clearTimeout(timer.current);
        },
        [],
    );

    useLayoutEffect(() => {
        if (!open || !anchor.current) return;
        const r = anchor.current.getBoundingClientRect();
        const height = card.current?.offsetHeight ?? 120;
        const below = r.bottom + 6 + height <= window.innerHeight;
        setPos({ top: below ? r.bottom + 6 : Math.max(8, r.top - 6 - height), left: Math.min(Math.max(8, r.left), window.innerWidth - WIDTH - 8) });
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: globalThis.KeyboardEvent) => {
            if (e.key === 'Escape') {
                close();
                anchor.current?.querySelector<HTMLElement>('a, button')?.focus();
            }
        };
        const onOutside = (e: globalThis.PointerEvent) => {
            const t = e.target as Node;
            if (!anchor.current?.contains(t) && !card.current?.contains(t)) close();
        };
        const onScroll = () => close();
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onOutside);
        window.addEventListener('scroll', onScroll, true);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onOutside);
            window.removeEventListener('scroll', onScroll, true);
        };
    }, [open]);

    const onClick = (e: MouseEvent) => {
        // erstes Antippen zeigt den Tooltip, das zweite folgt dem Link
        if (!single || (pointer.current === 'touch' && !open)) {
            e.preventDefault();
            if (timer.current) window.clearTimeout(timer.current);
            setOpen(single ? true : !open);
        }
    };
    const onKeyDown = (e: KeyboardEvent) => {
        if (!single && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen(true);
            window.setTimeout(() => card.current?.querySelector('a')?.focus(), 0);
        }
    };
    const classes = cn(
        'cursor-help rounded-sm text-inherit underline decoration-term-underline decoration-dotted decoration-[1.5px] underline-offset-[3px] hover:decoration-term-underline-hover focus-visible:decoration-term-underline-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
        className,
    );
    const handlers = { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide, onPointerDown: (e: PointerEvent) => (pointer.current = e.pointerType), onClick };

    return (
        <span data-edx="begriff" ref={anchor} data-slot="term">
            {single ? (
                <a href={href(entries[0]!.id)} className={classes} aria-describedby={open ? cardId : undefined} data-term={entries[0]!.id} {...handlers}>
                    {children}
                </a>
            ) : (
                <button type="button" className={cn(classes, 'inline border-0 bg-transparent p-0 font-[inherit]')} aria-expanded={open} aria-controls={open ? cardId : undefined} data-term={entries.map((e) => e.id).join(' ')} onKeyDown={onKeyDown} {...handlers}>
                    {children}
                </button>
            )}
            {open &&
                createPortal(
                    <div
                        ref={card}
                        id={cardId}
                        role={single ? 'tooltip' : 'group'}
                        aria-label={single ? undefined : tr('Mehrere Bedeutungen')}
                        onMouseEnter={() => later(() => setOpen(true), 0)}
                        onMouseLeave={hide}
                        onFocus={() => later(() => setOpen(true), 0)}
                        onBlur={hide}
                        style={{ top: pos.top, left: pos.left, width: WIDTH }}
                        className="fixed z-(--layer-tooltip) grid gap-3 rounded-md border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md"
                    >
                        {!single && <p className="text-xs text-muted-foreground">{tr('Mehrere Bedeutungen')}</p>}
                        {entries.map((e) => (
                            <div key={e.id} className="grid gap-1">
                                <p>
                                    {e.abk && (
                                        <span className="font-semibold" translate="no">
                                            {e.abk}
                                        </span>
                                    )}
                                    {e.abk && ' – '}
                                    <span translate="no">{e.bez}</span>
                                    {e.historisch && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{tr('historisch')}</span>}
                                </p>
                                {e.kurz && <p className="text-muted-foreground">{e.kurz}</p>}
                                <a href={href(e.id)} className="w-fit text-xs text-link underline-offset-2 hover:underline focus-visible:underline">
                                    {tr('Im Glossar öffnen')}
                                </a>
                            </div>
                        ))}
                    </div>,
                    document.body,
                )}
        </span>
    );
}
