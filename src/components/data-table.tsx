import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ValueBadge, type ValueColor } from './badge';
import { Button } from './button';
import { Checkbox } from './field';
import { Popover } from './popover';
import { ArrowDownSymbol, ArrowUpSymbol, ChevronDownSymbol, ChevronsUpDownSymbol, ColumnsSymbol, DownloadSymbol, SearchSymbol, UndoSymbol } from './symbols';

/*
 * Baustein «Tabellen», Teil «Bearbeitbare Tabelle» (Daten anzeigen, KONZEPT-BAUSTEINE 2.4a). Grundlage: Personenliste.
 * - Suche über alle sichtbaren Spalten, Filter je Spalte (Text enthält; Zahl auch «>5», «<=3»; Auswahl genau).
 * - Sortierung per Klick im Spaltenkopf (auf, ab, aus); Umschalt+Klick fügt eine Stufe hinzu (höchstens drei).
 * - Spalten ein-/ausblenden («Spalten»), gespeicherte Ansichten (Spalten, Sortierung, Filter).
 * - Auswahl je Zeile und «alle sichtbaren»; Export der sichtbaren Zeilen und Spalten als CSV (Semikolon, UTF-8 mit BOM).
 * - Bearbeiten wie in Excel: Zelle mit Maus oder Pfeiltasten wählen, Enter/F2 oder direkt lostippen bearbeitet,
 *   Enter speichert und geht nach unten, Tab nach rechts, Esc bricht ab, Entf leert, Ctrl/⌘ Z macht rückgängig.
 * Kopfzeile bleibt beim Scrollen stehen; zu breite Tabellen scrollen in ihrem Bereich. Kurze Listen ohne Bearbeiten:
 * einfache `Table`.
 * - Nach Bedarf (#274): Gruppen (`groupKeys`), Spaltenbreiten (`resizable`), Merken (`storageKey`), stehende Spalten
 *   (`pin`), freier Zellinhalt (`cell`, `sortValue`), viele Zeilen in Schritten.
 * Noch nicht enthalten (folgt nach Bedarf): Kopieren/Einfügen aus Excel, Spalten verschieben, Kontextmenü, Editoren für Mehrfachauswahl und Datum.
 */

export type DataColumnType = 'text' | 'number' | 'select';

export type DataColumn<T> = {
    /** Feld der Zeile; für Spalten ohne eigenes Feld (z. B. «Aktionen») ein freier Name */
    key: (keyof T & string) | (string & {});
    label: string;
    type?: DataColumnType;
    /** Werte für Auswahl-Spalten (Filter und Bearbeiten) */
    options?: string[];
    /** Farbe je Wert aus dem Farbkonzept (Auswahl-Spalten) */
    colors?: Record<string, ValueColor>;
    editable?: boolean;
    /** in der Vorgabe ausgeblendet */
    hidden?: boolean;
    /** Freier Inhalt der Zelle: Links, Labels, Knöpfe */
    cell?: (row: T) => ReactNode;
    /** Wert zum Sortieren; ohne Feld in der Zeile auch für Suche, Filter, Gruppen und Export */
    sortValue?: (row: T) => string | number | null | undefined;
    /** Spalte nur mit Knöpfen: ohne Sortieren, Filter, Suche und Export */
    action?: boolean;
    /** Bleibt beim seitlichen Scrollen stehen; auf dem Handy nur die linke */
    pin?: 'left' | 'right';
    /** Breite in px als Vorgabe; ohne Angabe nach Inhalt */
    width?: number;
};

export type DataRow = { id: string } & Record<string, unknown>;
export type SortRule = { key: string; dir: 'asc' | 'desc' };
export type DataView = { id: string; label: string; columns?: string[]; sort?: SortRule[]; filters?: Record<string, string> };

export function cellText(v: unknown): string {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return v.toLocaleString('de-CH');
    return String(v);
}

/** Wert einer Zelle für Suche, Filter, Gruppen und Export. */
function wert<T extends DataRow>(row: T, c: DataColumn<T>): unknown {
    return c.key in row || !c.sortValue ? row[c.key] : c.sortValue(row);
}

function norm(s: string) {
    return s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('de-CH');
}

/** Ein Spaltenfilter: Text enthält (ohne Akzente, Gross/Klein egal), Zahl auch mit Vergleich, Auswahl genau. */
export function matchesFilter(value: unknown, filter: string, type: DataColumnType = 'text'): boolean {
    const f = filter.trim();
    if (f === '') return true;
    if (type === 'number') {
        const m = /^(<=|>=|<|>|=)?\s*(-?[\d']+(?:[.,]\d+)?)$/.exec(f);
        const n = typeof value === 'number' ? value : Number(value);
        if (m && !Number.isNaN(n)) {
            const target = Number(m[2]!.replace(/'/g, '').replace(',', '.'));
            switch (m[1]) {
                case '<': return n < target;
                case '<=': return n <= target;
                case '>': return n > target;
                case '>=': return n >= target;
                default: return n === target;
            }
        }
    }
    if (type === 'select') return cellText(value) === f;
    return norm(cellText(value)).includes(norm(f));
}

export function filterRows<T extends DataRow>(rows: T[], columns: DataColumn<T>[], search: string, filters: Record<string, string>): T[] {
    const q = norm(search.trim());
    return rows.filter((r) => {
        for (const c of columns) if (filters[c.key] && !matchesFilter(wert(r, c), filters[c.key]!, c.type)) return false;
        if (q === '') return true;
        return columns.some((c) => !c.action && norm(cellText(wert(r, c))).includes(q));
    });
}

export function sortRows<T extends DataRow>(rows: T[], rules: SortRule[], columns: DataColumn<T>[] = []): T[] {
    if (rules.length === 0) return rows;
    const nach = new Map(columns.map((c) => [c.key as string, c.sortValue]));
    return [...rows].sort((a, b) => {
        for (const { key, dir } of rules) {
            const eigen = nach.get(key);
            const x = eigen ? eigen(a) : a[key];
            const y = eigen ? eigen(b) : b[key];
            const c = typeof x === 'number' && typeof y === 'number' ? x - y : cellText(x).localeCompare(cellText(y), 'de-CH', { numeric: true, sensitivity: 'base' });
            if (c !== 0) return dir === 'asc' ? c : -c;
        }
        return 0;
    });
}

/** Klick im Spaltenkopf: auf → ab → aus. Mit Umschalt als weitere Stufe (höchstens drei). */
export function nextSort(rules: SortRule[], key: string, add: boolean): SortRule[] {
    const cur = rules.find((r) => r.key === key);
    const nextDir: SortRule['dir'] | null = !cur ? 'asc' : cur.dir === 'asc' ? 'desc' : null;
    if (!add) return nextDir ? [{ key, dir: nextDir }] : [];
    const others = rules.filter((r) => r.key !== key);
    if (!nextDir) return others;
    const list = cur ? rules.map((r) => (r.key === key ? { key, dir: nextDir } : r)) : [...others, { key, dir: nextDir }];
    return list.slice(0, 3);
}

function csvCell(s: string) {
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV für Excel (Semikolon, Zahlen ohne Tausendertrennzeichen). */
export function toCsv<T extends DataRow>(rows: T[], columns: DataColumn<T>[]): string {
    const mit = columns.filter((c) => !c.action);
    const head = mit.map((c) => csvCell(c.label)).join(';');
    const body = rows.map((r) => mit.map((c) => csvCell(String(wert(r, c) ?? ''))).join(';'));
    return [head, ...body].join('\r\n');
}

export type RowGroup<T> = { key: string; label: string; rows: T[] };

/** Zeilen je Wert einer Spalte; Gruppen nach Name (absteigend, wenn die Spalte so sortiert ist), Reihenfolge der Zeilen bleibt. */
export function groupRows<T extends DataRow>(rows: T[], column: DataColumn<T>, dir: SortRule['dir'] = 'asc'): RowGroup<T>[] {
    const map = new Map<string, T[]>();
    for (const row of rows) {
        const k = cellText(wert(row, column));
        const liste = map.get(k);
        if (liste) liste.push(row);
        else map.set(k, [row]);
    }
    const v = dir === 'asc' ? 1 : -1;
    return [...map]
        .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : v * a.localeCompare(b, 'de-CH', { numeric: true, sensitivity: 'base' })))
        .map(([key, liste]) => ({ key, label: key || `Ohne ${column.label}`, rows: liste }));
}

export const COLUMN_WIDTH = { min: 56, max: 800, step: 16 } as const;
const breite = (px: number) => Math.round(Math.min(COLUMN_WIDTH.max, Math.max(COLUMN_WIDTH.min, px)));
/** So viele Zeilen erscheinen sofort, der Rest folgt in Schritten. */
const ERSTE_ZEILEN = 80;
const KASTEN = '#auswahl';

type Gemerkt = { widths: Record<string, number>; sort: SortRule[] };

function gemerktLesen(key: string | undefined): Gemerkt {
    const leer: Gemerkt = { widths: {}, sort: [] };
    if (!key || typeof window === 'undefined') return leer;
    try {
        const roh = JSON.parse(window.localStorage.getItem(`eduksx:tabelle:${key}`) ?? '{}') as Partial<Gemerkt> | null;
        return {
            widths: Object.fromEntries(Object.entries(roh?.widths ?? {}).filter(([, w]) => typeof w === 'number' && Number.isFinite(w)).map(([k, w]) => [k, w === 0 ? 0 : breite(w)])),
            sort: Array.isArray(roh?.sort) ? roh.sort.filter((x) => typeof x?.key === 'string' && (x.dir === 'asc' || x.dir === 'desc')).slice(0, 3) : [],
        };
    } catch {
        return leer;
    }
}

function coerce(raw: string, type: DataColumnType = 'text'): unknown {
    if (type !== 'number') return raw;
    const t = raw.trim().replace(/'/g, '').replace(',', '.');
    if (t === '') return null;
    const n = Number(t);
    return Number.isNaN(n) ? raw : n;
}

/** Deckender Ton der ausgewählten Zeile für stehende Spalten (sonst schiene der Inhalt darunter durch) */
const AUSGEWAEHLT = 'bg-[color-mix(in_srgb,var(--color-accent)_60%,var(--color-background))]';

type Change = { id: string; key: string; before: unknown; after: unknown };

export type DataTableProps<T extends DataRow> = {
    caption: string;
    columns: DataColumn<T>[];
    rows: T[];
    onRowsChange?: (rows: T[]) => void;
    views?: DataView[];
    selectable?: boolean;
    selected?: string[];
    onSelectedChange?: (ids: string[]) => void;
    /** Dateiname für den Export ohne Endung */
    exportName?: string;
    toolbar?: ReactNode;
    /** Spalten, nach denen sich gruppieren lässt (Auswahl «Gruppieren» in der Werkzeugleiste) */
    groupKeys?: string[];
    defaultGroupBy?: string;
    /** Spaltenbreite einstellen: am Kopf ziehen, Pfeiltasten, Doppelklick passt an den Inhalt an */
    resizable?: boolean;
    /** Merkt Breiten und Sortierung im Browser, je Tabelle ein eigener Name */
    storageKey?: string;
    className?: string;
};

export function DataTable<T extends DataRow>({ caption, columns, rows, onRowsChange, views = [], selectable = false, selected: selectedProp, onSelectedChange, exportName = 'tabelle', toolbar, groupKeys = [], defaultGroupBy = '', resizable = false, storageKey, className }: DataTableProps<T>) {
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [sort, setSort] = useState<SortRule[]>(() => gemerktLesen(storageKey).sort.filter((x) => columns.some((c) => c.key === x.key)));
    const [widths, setWidths] = useState<Record<string, number>>(() => gemerktLesen(storageKey).widths);
    const [groupBy, setGroupBy] = useState(defaultGroupBy);
    const [zu, setZu] = useState<string[]>([]);
    const [masse, setMasse] = useState<Record<string, number>>({});
    const [grenze, setGrenze] = useState(ERSTE_ZEILEN);
    const [visible, setVisible] = useState<string[]>(columns.filter((c) => !c.hidden).map((c) => c.key));
    const [view, setView] = useState('');
    const [selOwn, setSelOwn] = useState<string[]>([]);
    const selected = selectedProp ?? selOwn;
    const setSelected = (ids: string[]) => (onSelectedChange ? onSelectedChange(ids) : setSelOwn(ids));
    const [active, setActive] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
    const [editing, setEditing] = useState<{ value: string } | null>(null);
    const [undo, setUndo] = useState<Change[]>([]);
    const tableRef = useRef<HTMLTableElement>(null);

    const cols = useMemo(() => {
        const an = columns.filter((c) => visible.includes(c.key));
        return [...an.filter((c) => c.pin === 'left'), ...an.filter((c) => !c.pin), ...an.filter((c) => c.pin === 'right')];
    }, [columns, visible]);
    const gefiltert = useMemo(() => sortRows(filterRows(rows, cols, search, filters), sort, columns), [rows, cols, columns, search, filters, sort]);
    const gruppenSpalte = columns.find((c) => c.key === groupBy);
    const gruppen = useMemo(() => (gruppenSpalte ? groupRows(gefiltert, gruppenSpalte, sort.find((x) => x.key === gruppenSpalte.key)?.dir) : null), [gefiltert, gruppenSpalte, sort]);
    // Sichtbare Zeilen in der Reihenfolge der Anzeige, ohne zugeklappte Gruppen
    const shown = useMemo(() => (gruppen ? gruppen.flatMap((g) => (zu.includes(g.key) ? [] : g.rows)) : gefiltert), [gruppen, gefiltert, zu]);

    useEffect(() => {
        if (grenze >= shown.length) return;
        const t = window.setTimeout(() => setGrenze((n) => n * 3), 30);
        return () => window.clearTimeout(t);
    }, [grenze, shown.length]);

    useEffect(() => {
        if (!storageKey) return;
        try {
            const key = `eduksx:tabelle:${storageKey}`;
            if (sort.length === 0 && Object.keys(widths).length === 0) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, JSON.stringify({ widths, sort }));
        } catch {
            /* ohne Speicher */
        }
    }, [storageKey, sort, widths]);

    // Gemessene Breiten: für den Abstand stehender Spalten und den Wert der Splitter
    const messen = resizable || cols.some((c) => c.pin);
    useLayoutEffect(() => {
        const table = tableRef.current;
        if (!messen || !table) return;
        const lesen = () => {
            const neu = Object.fromEntries(Array.from(table.querySelectorAll<HTMLElement>('thead th[data-spalte]'), (th) => [th.dataset.spalte!, Math.round(th.getBoundingClientRect().width)]));
            setMasse((alt) => (Object.keys(neu).length === Object.keys(alt).length && Object.entries(neu).every(([k, w]) => alt[k] === w) ? alt : neu));
        };
        lesen();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(lesen);
        table.querySelectorAll('thead th[data-spalte]').forEach((th) => ro.observe(th));
        return () => ro.disconnect();
    }, [messen, cols, selectable]);

    const eigeneBreite = (c: DataColumn<T>) => widths[c.key] ?? c.width ?? 0;
    const festeBreiten = cols.some((c) => eigeneBreite(c) > 0);
    /** Beim ersten Verstellen behalten alle Spalten ihre jetzige Breite, damit nichts springt. */
    const breiteSetzen = (key: string, px: number) => setWidths((alt) => ({ ...(festeBreiten ? {} : Object.fromEntries(cols.filter((c) => masse[c.key]).map((c) => [c.key, masse[c.key]!]))), ...alt, [key]: px === 0 ? 0 : breite(px) }));

    const linksFest = cols.some((c) => c.pin === 'left');
    const stand = (c: DataColumn<T>, i: number): { style: CSSProperties; className: string } => {
        const w = eigeneBreite(c);
        const style: CSSProperties = w > 0 ? { width: w, minWidth: w, maxWidth: w } : {};
        let className = w > 0 ? 'overflow-hidden text-ellipsis' : '';
        if (c.pin === 'left') {
            style.left = (selectable ? (masse[KASTEN] ?? 0) : 0) + cols.slice(0, i).reduce((n, x) => n + (masse[x.key] ?? 0), 0);
            className = cn(className, 'sticky', cols[i + 1]?.pin !== 'left' && 'shadow-[1px_0_0_var(--color-border)]');
        } else if (c.pin === 'right') {
            style.right = cols.slice(i + 1).reduce((n, x) => n + (masse[x.key] ?? 0), 0);
            className = cn(className, 'desk:sticky', cols[i - 1]?.pin !== 'right' && 'desk:shadow-[-1px_0_0_var(--color-border)]');
        }
        return { style, className };
    };

    const ziehen = (e: PointerEvent<HTMLElement>, key: string) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const el = e.currentTarget;
        const start = e.clientX;
        const von = masse[key] ?? COLUMN_WIDTH.min;
        el.focus();
        el.setPointerCapture?.(e.pointerId);
        const bewegen = (x: globalThis.PointerEvent) => breiteSetzen(key, von + x.clientX - start);
        const ende = () => {
            el.removeEventListener('pointermove', bewegen);
            el.removeEventListener('pointerup', ende);
            el.removeEventListener('pointercancel', ende);
        };
        el.addEventListener('pointermove', bewegen);
        el.addEventListener('pointerup', ende);
        el.addEventListener('pointercancel', ende);
    };

    const splitterTaste = (e: KeyboardEvent<HTMLElement>, key: string) => {
        const jetzt = widths[key] || masse[key] || COLUMN_WIDTH.min;
        const schritt = COLUMN_WIDTH.step * (e.shiftKey ? 4 : 1);
        if (e.key === 'ArrowRight') breiteSetzen(key, jetzt + schritt);
        else if (e.key === 'ArrowLeft') breiteSetzen(key, jetzt - schritt);
        else if (e.key === 'Enter') breiteSetzen(key, 0);
        else return;
        e.preventDefault();
    };

    const editable = Boolean(onRowsChange);

    const applyView = (id: string) => {
        setView(id);
        const v = views.find((x) => x.id === id);
        if (!v) {
            setVisible(columns.filter((c) => !c.hidden).map((c) => c.key));
            setSort([]);
            setFilters({});
            return;
        }
        setVisible(v.columns ?? columns.map((c) => c.key));
        setSort(v.sort ?? []);
        setFilters(v.filters ?? {});
    };

    const focusCell = (r: number, c: number) => {
        const rr = Math.max(0, Math.min(r, shown.length - 1));
        const cc = Math.max(0, Math.min(c, cols.length - 1));
        setActive({ r: rr, c: cc });
        if (rr >= grenze) setGrenze(rr + ERSTE_ZEILEN);
        window.setTimeout(() => tableRef.current?.querySelector<HTMLElement>(`[data-cell="${rr}-${cc}"]`)?.focus(), 0);
    };

    const commit = (r: number, c: number, raw: string) => {
        const row = shown[r];
        const col = cols[c];
        if (!row || !col || !onRowsChange) return;
        const after = coerce(raw, col.type);
        const before = row[col.key];
        if (after === before) return;
        setUndo((u) => [...u.slice(-49), { id: row.id, key: col.key, before, after }]);
        onRowsChange(rows.map((x) => (x.id === row.id ? { ...x, [col.key]: after } : x)));
    };

    const doUndo = () => {
        const last = undo[undo.length - 1];
        if (!last || !onRowsChange) return;
        setUndo(undo.slice(0, -1));
        onRowsChange(rows.map((x) => (x.id === last.id ? { ...x, [last.key]: last.before } : x)));
    };

    const onCellKey = (e: KeyboardEvent<HTMLTableCellElement>, r: number, c: number) => {
        // Tasten in Links und Knöpfen der Zelle gehören diesen
        if (e.target !== e.currentTarget) return;
        const col = cols[c]!;
        const canEdit = editable && col.editable !== false && !col.action;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            doUndo();
            return;
        }
        switch (e.key) {
            case 'ArrowDown': e.preventDefault(); focusCell(r + 1, c); return;
            case 'ArrowUp': e.preventDefault(); focusCell(r - 1, c); return;
            case 'ArrowRight': e.preventDefault(); focusCell(r, c + 1); return;
            case 'ArrowLeft': e.preventDefault(); focusCell(r, c - 1); return;
            case 'Home': e.preventDefault(); focusCell(e.ctrlKey ? 0 : r, 0); return;
            case 'End': e.preventDefault(); focusCell(e.ctrlKey ? shown.length - 1 : r, cols.length - 1); return;
            case 'Enter':
            case 'F2':
                if (canEdit) {
                    e.preventDefault();
                    setEditing({ value: shown[r]![col.key] === null || shown[r]![col.key] === undefined ? '' : String(shown[r]![col.key]) });
                }
                return;
            case 'Delete':
            case 'Backspace':
                if (canEdit) {
                    e.preventDefault();
                    commit(r, c, '');
                }
                return;
        }
        if (canEdit && col.type !== 'select' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setEditing({ value: e.key });
        }
    };

    const onEditorKey = (e: KeyboardEvent<HTMLInputElement | HTMLSelectElement>, r: number, c: number) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            setEditing(null);
            focusCell(r, c);
        } else if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            commit(r, c, (e.currentTarget as HTMLInputElement).value);
            setEditing(null);
            if (e.key === 'Enter') focusCell(r + (e.shiftKey ? -1 : 1), c);
            else focusCell(r, c + (e.shiftKey ? -1 : 1));
        }
    };

    const exportCsv = () => {
        const blob = new Blob(['﻿' + toCsv(gefiltert, cols)], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${exportName}.csv`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    const allShownSelected = shown.length > 0 && shown.every((r) => selected.includes(r.id));
    const someSelected = shown.some((r) => selected.includes(r.id));
    const SORT_ARIA = { asc: 'ascending', desc: 'descending' } as const;

    const zeile = (row: T, r: number) => {
        const isSel = selected.includes(row.id);
        return (
            <tr key={row.id} aria-selected={selectable ? isSel : undefined} className={cn('border-t border-border', isSel && 'bg-accent/60')}>
                {selectable && (
                    <td className={cn('px-2', linksFest && 'sticky left-0', linksFest && (isSel ? AUSGEWAEHLT : 'bg-background'))}>
                        <input
                            type="checkbox"
                            aria-label={`Zeile ${cellText(wert(row, cols[0]!))} auswählen`}
                            checked={isSel}
                            onChange={() => setSelected(isSel ? selected.filter((id) => id !== row.id) : [...selected, row.id])}
                            className="size-4 accent-[var(--color-primary)]"
                        />
                    </td>
                )}
                {cols.map((col, c) => {
                    const isActive = active.r === r && active.c === c;
                    const isEditing = isActive && editing !== null;
                    const v = wert(row, col);
                const fest = stand(col, c);
                    return (
                        <td
                            key={col.key}
                            data-cell={`${r}-${c}`}
                            role={editable ? 'gridcell' : undefined}
                            tabIndex={editable ? (isActive ? 0 : -1) : undefined}
                            onClick={() => editable && setActive({ r, c })}
                            onDoubleClick={() => editable && col.editable !== false && !col.action && setEditing({ value: v === null || v === undefined ? '' : String(v) })}
                            onKeyDown={editable && !isEditing ? (e) => onCellKey(e, r, c) : undefined}
                            className={cn('h-9 px-2 whitespace-nowrap', col.type === 'number' && 'text-right tabular-nums', editable && 'focus:outline-2 focus:-outline-offset-2 focus:outline-ring', isEditing && 'p-0', fest.className, col.pin && (isSel ? AUSGEWAEHLT : 'bg-background'))}
                                    style={fest.style}
                                    title={!col.cell && eigeneBreite(col) > 0 ? cellText(v) || undefined : undefined}
                        >
                            {isEditing ? (
                                col.type === 'select' ? (
                                    <select
                                        autoFocus
                                        aria-label={col.label}
                                        defaultValue={editing!.value}
                                        onKeyDown={(e) => onEditorKey(e, r, c)}
                                        onBlur={(e) => {
                                            commit(r, c, e.target.value);
                                            setEditing(null);
                                        }}
                                        className="h-9 w-full border-0 bg-background px-2 text-sm outline-2 -outline-offset-2 outline-ring"
                                    >
                                        {col.options?.map((o) => (
                                            <option key={o}>{o}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        autoFocus
                                        aria-label={col.label}
                                        defaultValue={editing!.value}
                                        inputMode={col.type === 'number' ? 'decimal' : undefined}
                                        onKeyDown={(e) => onEditorKey(e, r, c)}
                                        onBlur={(e) => {
                                            commit(r, c, e.target.value);
                                            setEditing(null);
                                        }}
                                        className={cn('h-9 w-full min-w-24 border-0 bg-background px-2 text-sm outline-2 -outline-offset-2 outline-ring', col.type === 'number' && 'text-right')}
                                    />
                                )
                            ) : col.cell ? (
                                        col.cell(row)
                                    ) : col.colors && typeof v === 'string' && v ? (
                                <ValueBadge color={col.colors[v] ?? 'slate'}>{v}</ValueBadge>
                            ) : (
                                cellText(v)
                            )}
                        </td>
                    );
                })}
            </tr>
        );
    };

    return (
        <div data-edx="tabellen" data-slot="data-table" data-empty={shown.length === 0 || undefined} className={cn('grid gap-3', className)}>
            <div className="flex flex-wrap items-center gap-2">
                <label className="relative min-w-48 flex-1 sm:max-w-xs">
                    <span className="sr-only">In der Tabelle suchen</span>
                    <SearchSymbol className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Suchen …"
                        className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-8 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                    />
                </label>
                {views.length > 0 && (
                    <label className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">Ansicht</span>
                        <select value={view} onChange={(e) => applyView(e.target.value)} className="h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring">
                            <option value="">Vorgabe</option>
                            {views.map((v) => (
                                <option key={v.id} value={v.id}>
                                    {v.label}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {groupKeys.length > 0 && (
                    <label className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">Gruppieren</span>
                        <select
                            value={groupBy}
                            onChange={(e) => {
                                setGroupBy(e.target.value);
                                setZu([]);
                            }}
                            className="h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <option value="">Ohne</option>
                            {columns
                                .filter((c) => groupKeys.includes(c.key))
                                .map((c) => (
                                    <option key={c.key} value={c.key}>
                                        {c.label}
                                    </option>
                                ))}
                        </select>
                    </label>
                )}
                <Popover
                    label="Spalten"
                    align="end"
                    trigger={
                        <Button variant="outline" size="sm">
                            <ColumnsSymbol /> Spalten
                        </Button>
                    }
                >
                    <fieldset className="grid gap-2">
                        <legend className="mb-1 text-sm font-medium">Sichtbare Spalten</legend>
                        {columns.map((c) => (
                            <Checkbox
                                key={c.key}
                                label={c.label}
                                checked={visible.includes(c.key)}
                                disabled={visible.length === 1 && visible.includes(c.key)}
                                onChange={(e) => setVisible(e.target.checked ? columns.map((x) => x.key).filter((k) => k === c.key || visible.includes(k)) : visible.filter((k) => k !== c.key))}
                            />
                        ))}
                    </fieldset>
                    {resizable && (
                        <Button variant="ghost" size="sm" className="mt-2" disabled={Object.keys(widths).length === 0} onClick={() => setWidths({})}>
                            Breiten zurücksetzen
                        </Button>
                    )}
                </Popover>
                <Button variant="outline" size="sm" onClick={exportCsv}>
                    <DownloadSymbol /> Export
                </Button>
                {editable && (
                    <Button variant="ghost" size="sm" onClick={doUndo} disabled={undo.length === 0} aria-keyshortcuts="Control+Z">
                        <UndoSymbol /> Rückgängig
                    </Button>
                )}
                {toolbar}
                <p className="ml-auto text-xs text-muted-foreground tabular-nums" aria-live="polite">
                    {gefiltert.length === rows.length ? `${rows.length} Zeilen` : `${gefiltert.length} von ${rows.length} Zeilen`}
                    {selectable && selected.length > 0 && `, ${selected.length} ausgewählt`}
                </p>
            </div>
            <div className="relative max-h-[32rem] overflow-auto rounded-md border border-border [scrollbar-width:thin]" role="region" aria-label={caption} tabIndex={-1}>
                <table ref={tableRef} role={editable ? 'grid' : undefined} aria-rowcount={rows.length + 2} className={cn('border-collapse text-sm', festeBreiten ? 'w-max' : 'w-full')}>
                    <caption className="sr-only">
                        {caption}
                        {editable && '. Zelle mit Pfeiltasten wählen, Enter bearbeitet, Esc bricht ab.'}
                    </caption>
                    <thead className="sticky top-0 z-(--layer-raised) bg-background shadow-[0_1px_0_var(--color-border)]">
                        <tr>
                            {selectable && (
                                <th scope="col" data-spalte={KASTEN} className={cn('w-10 px-2', linksFest && 'sticky left-0 bg-background')}>
                                    <input
                                        type="checkbox"
                                        aria-label="Alle sichtbaren Zeilen auswählen"
                                        checked={allShownSelected}
                                        ref={(el) => {
                                            if (el) el.indeterminate = someSelected && !allShownSelected;
                                        }}
                                        onChange={() => setSelected(allShownSelected ? selected.filter((id) => !shown.some((r) => r.id === id)) : Array.from(new Set([...selected, ...shown.map((r) => r.id)])))}
                                        className="size-4 accent-[var(--color-primary)]"
                                    />
                                </th>
                            )}
                            {cols.map((c, i) => {
                                const fest = stand(c, i);
                                const rule = sort.find((s) => s.key === c.key);
                                const level = sort.length > 1 && rule ? sort.indexOf(rule) + 1 : undefined;
                                const Icon = rule?.dir === 'asc' ? ArrowUpSymbol : rule?.dir === 'desc' ? ArrowDownSymbol : ChevronsUpDownSymbol;
                                return (
                                    <th
                                        key={c.key}
                                        scope="col"
                                        data-spalte={c.key}
                                        aria-sort={c.action ? undefined : rule ? SORT_ARIA[rule.dir] : 'none'}
                                        style={fest.style}
                                        className={cn('h-10 px-2 font-medium whitespace-nowrap', c.type === 'number' ? 'text-right' : 'text-left', resizable && !c.pin && 'relative', c.pin && 'z-(--layer-raised) bg-background', fest.className)}
                                    >
                                        {c.action ? c.label : <button
                                            type="button"
                                            onClick={(e: MouseEvent) => setSort(nextSort(sort, c.key, e.shiftKey))}
                                            title="Klick sortiert, Umschalt+Klick fügt eine Stufe hinzu"
                                            className={cn('-mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring', c.type === 'number' && 'flex-row-reverse')}
                                        >
                                            {c.label}
                                            <Icon className={cn('size-4', rule ? 'text-foreground' : 'text-muted-foreground')} />
                                            {level && <span className="text-2xs text-muted-foreground tabular-nums">{level}</span>}
                                        </button>}
                                        {resizable && !c.action && (
                                            <span
                                                role="separator"
                                                aria-orientation="vertical"
                                                aria-label={`Breite der Spalte ${c.label}`}
                                                aria-valuemin={COLUMN_WIDTH.min}
                                                aria-valuemax={COLUMN_WIDTH.max}
                                                aria-valuenow={breite(widths[c.key] || masse[c.key] || COLUMN_WIDTH.min)}
                                                aria-valuetext={`${widths[c.key] || masse[c.key] || COLUMN_WIDTH.min} Pixel`}
                                                tabIndex={0}
                                                title="Ziehen oder Pfeiltasten ändern die Breite, Doppelklick oder Enter passt an den Inhalt an"
                                                onPointerDown={(e) => ziehen(e, c.key)}
                                                onDoubleClick={() => breiteSetzen(c.key, 0)}
                                                onKeyDown={(e) => splitterTaste(e, c.key)}
                                                className="absolute inset-y-0 right-0 flex w-2 cursor-col-resize touch-none items-center justify-end after:h-5 after:w-px after:bg-border hover:after:w-0.5 hover:after:bg-ring focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                                            />
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                        <tr>
                            {selectable && <td className={linksFest ? 'sticky left-0 bg-background' : undefined} />}
                            {cols.map((c, i) => (
                                <td key={c.key} style={stand(c, i).style} className={cn('px-2 pb-2', c.pin && 'bg-background', stand(c, i).className)}>
                                    {c.action ? null : c.type === 'select' ? (
                                        <select
                                            aria-label={`Filter ${c.label}`}
                                            value={filters[c.key] ?? ''}
                                            onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })}
                                            className={cn('h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs font-normal focus-visible:outline-2 focus-visible:outline-ring', eigeneBreite(c) > 0 ? 'min-w-0' : 'min-w-24')}
                                        >
                                            <option value="">Alle</option>
                                            {c.options?.map((o) => (
                                                <option key={o}>{o}</option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            aria-label={`Filter ${c.label}`}
                                            size={1}
                                            value={filters[c.key] ?? ''}
                                            onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })}
                                            placeholder={c.type === 'number' ? 'z. B. >5' : 'Filter'}
                                            className={cn('h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs font-normal focus-visible:outline-2 focus-visible:outline-ring', eigeneBreite(c) > 0 ? 'min-w-0' : 'min-w-20', c.type === 'number' && 'text-right')}
                                        />
                                    )}
                                </td>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {gefiltert.length === 0 && (
                            <tr data-edx="tabellen" data-slot="table-empty">
                                <td colSpan={cols.length + (selectable ? 1 : 0)} className="p-6 text-center text-muted-foreground">
                                    Keine Zeilen für diese Suche oder Filter.
                                </td>
                            </tr>
                        )}
                        {gruppen
                            ? gruppen.map((g, i) => {
                                  const offen = !zu.includes(g.key);
                                  const ab = gruppen.slice(0, i).reduce((n, x) => n + (zu.includes(x.key) ? 0 : x.rows.length), 0);
                                  return (
                                      <Fragment key={g.key}>
                                          <tr data-edx="tabellen" data-slot="table-group" className="border-t border-border bg-muted">
                                              <td colSpan={cols.length + (selectable ? 1 : 0)} role={editable ? 'gridcell' : undefined} className="h-9 px-2 text-left font-medium">
                                                  <button
                                                      type="button"
                                                      aria-expanded={offen}
                                                      onClick={() => setZu(offen ? [...zu, g.key] : zu.filter((k) => k !== g.key))}
                                                      className="sticky left-2 inline-flex min-h-6 items-center gap-1.5 rounded-sm px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                                                  >
                                                      <ChevronDownSymbol className={cn('size-4 transition-transform', !offen && '-rotate-90')} />
                                                      {g.label}{' '}
                                                      <span className="text-xs font-normal text-muted-foreground tabular-nums">
                                                          {g.rows.length} {g.rows.length === 1 ? 'Zeile' : 'Zeilen'}
                                                      </span>
                                                  </button>
                                              </td>
                                          </tr>
                                          {offen && g.rows.slice(0, Math.max(0, grenze - ab)).map((row, n) => zeile(row, ab + n))}
                                      </Fragment>
                                  );
                              })
                            : shown.slice(0, grenze).map(zeile)}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
