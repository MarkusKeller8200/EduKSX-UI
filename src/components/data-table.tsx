import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ValueBadge, type ValueColor } from './badge';
import { Button } from './button';
import { Checkbox } from './field';
import { Popover } from './popover';
import { ArrowDownSymbol, ArrowUpSymbol, ChevronsUpDownSymbol, ColumnsSymbol, DownloadSymbol, SearchSymbol, UndoSymbol } from './symbols';

/*
 * Baustein «Tabellen», Teil «Bearbeitbare Tabelle» (Daten anzeigen, KONZEPT-BAUSTEINE 2.4a). Grundlage: Personenliste.
 * - Suche über alle sichtbaren Spalten, Filter je Spalte (Text enthält; Zahl auch «>5», «<=3»; Auswahl genau).
 * - Sortierung per Klick im Spaltenkopf (auf, ab, aus); Umschalt+Klick fügt eine Stufe hinzu (höchstens drei).
 * - Spalten ein-/ausblenden («Spalten»), gespeicherte Ansichten (Spalten, Sortierung, Filter).
 * - Auswahl je Zeile und «alle sichtbaren»; Export der sichtbaren Zeilen und Spalten als CSV (Semikolon, UTF-8 mit BOM).
 * - Bearbeiten wie in Excel: Zelle mit Maus oder Pfeiltasten wählen, Enter/F2 oder direkt lostippen bearbeitet,
 *   Enter speichert und geht nach unten, Tab nach rechts, Esc bricht ab, Entf leert, Ctrl/⌘ Z macht rückgängig.
 * Kopfzeile bleibt beim Scrollen stehen; zu breite Tabellen scrollen in ihrem Bereich. Kurze Listen ohne Bearbeiten:
 * einfache `Table`. Noch nicht enthalten (folgt nach Bedarf): Kopieren/Einfügen aus Excel, Gruppieren, Spalten
 * verschieben/fixieren/Breite, Kontextmenü, Editoren für Mehrfachauswahl und Datum.
 */

export type DataColumnType = 'text' | 'number' | 'select';

export type DataColumn<T> = {
    key: keyof T & string;
    label: string;
    type?: DataColumnType;
    /** Werte für Auswahl-Spalten (Filter und Bearbeiten) */
    options?: string[];
    /** Farbe je Wert aus dem Farbkonzept (Auswahl-Spalten) */
    colors?: Record<string, ValueColor>;
    editable?: boolean;
    /** in der Vorgabe ausgeblendet */
    hidden?: boolean;
};

export type DataRow = { id: string } & Record<string, unknown>;
export type SortRule = { key: string; dir: 'asc' | 'desc' };
export type DataView = { id: string; label: string; columns?: string[]; sort?: SortRule[]; filters?: Record<string, string> };

export function cellText(v: unknown): string {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return v.toLocaleString('de-CH');
    return String(v);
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
        for (const c of columns) if (filters[c.key] && !matchesFilter(r[c.key], filters[c.key]!, c.type)) return false;
        if (q === '') return true;
        return columns.some((c) => norm(cellText(r[c.key])).includes(q));
    });
}

export function sortRows<T extends DataRow>(rows: T[], rules: SortRule[]): T[] {
    if (rules.length === 0) return rows;
    return [...rows].sort((a, b) => {
        for (const { key, dir } of rules) {
            const x = a[key];
            const y = b[key];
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
    const head = columns.map((c) => csvCell(c.label)).join(';');
    const body = rows.map((r) => columns.map((c) => csvCell(r[c.key] === null || r[c.key] === undefined ? '' : String(r[c.key]))).join(';'));
    return [head, ...body].join('\r\n');
}

function coerce(raw: string, type: DataColumnType = 'text'): unknown {
    if (type !== 'number') return raw;
    const t = raw.trim().replace(/'/g, '').replace(',', '.');
    if (t === '') return null;
    const n = Number(t);
    return Number.isNaN(n) ? raw : n;
}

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
    className?: string;
};

export function DataTable<T extends DataRow>({ caption, columns, rows, onRowsChange, views = [], selectable = false, selected: selectedProp, onSelectedChange, exportName = 'tabelle', toolbar, className }: DataTableProps<T>) {
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [sort, setSort] = useState<SortRule[]>([]);
    const [visible, setVisible] = useState<string[]>(columns.filter((c) => !c.hidden).map((c) => c.key));
    const [view, setView] = useState('');
    const [selOwn, setSelOwn] = useState<string[]>([]);
    const selected = selectedProp ?? selOwn;
    const setSelected = (ids: string[]) => (onSelectedChange ? onSelectedChange(ids) : setSelOwn(ids));
    const [active, setActive] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
    const [editing, setEditing] = useState<{ value: string } | null>(null);
    const [undo, setUndo] = useState<Change[]>([]);
    const tableRef = useRef<HTMLTableElement>(null);

    const cols = columns.filter((c) => visible.includes(c.key));
    const shown = useMemo(() => sortRows(filterRows(rows, cols, search, filters), sort), [rows, cols, search, filters, sort]);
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
        const col = cols[c]!;
        const canEdit = editable && col.editable !== false;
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
        const blob = new Blob(['﻿' + toCsv(shown, cols)], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${exportName}.csv`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    const allShownSelected = shown.length > 0 && shown.every((r) => selected.includes(r.id));
    const someSelected = shown.some((r) => selected.includes(r.id));
    const SORT_ARIA = { asc: 'ascending', desc: 'descending' } as const;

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
                    {shown.length === rows.length ? `${rows.length} Zeilen` : `${shown.length} von ${rows.length} Zeilen`}
                    {selectable && selected.length > 0 && `, ${selected.length} ausgewählt`}
                </p>
            </div>
            <div className="relative max-h-[32rem] overflow-auto rounded-md border border-border [scrollbar-width:thin]" role="region" aria-label={caption} tabIndex={-1}>
                <table ref={tableRef} role={editable ? 'grid' : undefined} aria-rowcount={rows.length + 2} className="w-full border-collapse text-sm">
                    <caption className="sr-only">
                        {caption}
                        {editable && '. Zelle mit Pfeiltasten wählen, Enter bearbeitet, Esc bricht ab.'}
                    </caption>
                    <thead className="sticky top-0 z-(--layer-raised) bg-background shadow-[0_1px_0_var(--color-border)]">
                        <tr>
                            {selectable && (
                                <th scope="col" className="w-10 px-2">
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
                            {cols.map((c) => {
                                const rule = sort.find((s) => s.key === c.key);
                                const level = sort.length > 1 && rule ? sort.indexOf(rule) + 1 : undefined;
                                const Icon = rule?.dir === 'asc' ? ArrowUpSymbol : rule?.dir === 'desc' ? ArrowDownSymbol : ChevronsUpDownSymbol;
                                return (
                                    <th key={c.key} scope="col" aria-sort={rule ? SORT_ARIA[rule.dir] : 'none'} className={cn('h-10 px-2 font-medium whitespace-nowrap', c.type === 'number' ? 'text-right' : 'text-left')}>
                                        <button
                                            type="button"
                                            onClick={(e: MouseEvent) => setSort(nextSort(sort, c.key, e.shiftKey))}
                                            title="Klick sortiert, Umschalt+Klick fügt eine Stufe hinzu"
                                            className={cn('-mx-1 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring', c.type === 'number' && 'flex-row-reverse')}
                                        >
                                            {c.label}
                                            <Icon className={cn('size-4', rule ? 'text-foreground' : 'text-muted-foreground')} />
                                            {level && <span className="text-2xs text-muted-foreground tabular-nums">{level}</span>}
                                        </button>
                                    </th>
                                );
                            })}
                        </tr>
                        <tr>
                            {selectable && <td />}
                            {cols.map((c) => (
                                <td key={c.key} className="px-2 pb-2">
                                    {c.type === 'select' ? (
                                        <select
                                            aria-label={`Filter ${c.label}`}
                                            value={filters[c.key] ?? ''}
                                            onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })}
                                            className="h-8 w-full min-w-24 rounded-md border border-input bg-background px-1.5 text-xs font-normal focus-visible:outline-2 focus-visible:outline-ring"
                                        >
                                            <option value="">Alle</option>
                                            {c.options?.map((o) => (
                                                <option key={o}>{o}</option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            aria-label={`Filter ${c.label}`}
                                            value={filters[c.key] ?? ''}
                                            onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })}
                                            placeholder={c.type === 'number' ? 'z. B. >5' : 'Filter'}
                                            className={cn('h-8 w-full min-w-20 rounded-md border border-input bg-background px-1.5 text-xs font-normal focus-visible:outline-2 focus-visible:outline-ring', c.type === 'number' && 'text-right')}
                                        />
                                    )}
                                </td>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {shown.length === 0 && (
                            <tr data-edx="tabellen" data-slot="table-empty">
                                <td colSpan={cols.length + (selectable ? 1 : 0)} className="p-6 text-center text-muted-foreground">
                                    Keine Zeilen für diese Suche oder Filter.
                                </td>
                            </tr>
                        )}
                        {shown.map((row, r) => {
                            const isSel = selected.includes(row.id);
                            return (
                                <tr key={row.id} aria-selected={selectable ? isSel : undefined} className={cn('border-t border-border', isSel && 'bg-accent/60')}>
                                    {selectable && (
                                        <td className="px-2">
                                            <input
                                                type="checkbox"
                                                aria-label={`Zeile ${cellText(row[cols[0]!.key])} auswählen`}
                                                checked={isSel}
                                                onChange={() => setSelected(isSel ? selected.filter((id) => id !== row.id) : [...selected, row.id])}
                                                className="size-4 accent-[var(--color-primary)]"
                                            />
                                        </td>
                                    )}
                                    {cols.map((col, c) => {
                                        const isActive = active.r === r && active.c === c;
                                        const isEditing = isActive && editing !== null;
                                        const v = row[col.key];
                                        return (
                                            <td
                                                key={col.key}
                                                data-cell={`${r}-${c}`}
                                                role={editable ? 'gridcell' : undefined}
                                                tabIndex={editable ? (isActive ? 0 : -1) : undefined}
                                                onClick={() => editable && setActive({ r, c })}
                                                onDoubleClick={() => editable && col.editable !== false && setEditing({ value: v === null || v === undefined ? '' : String(v) })}
                                                onKeyDown={editable && !isEditing ? (e) => onCellKey(e, r, c) : undefined}
                                                className={cn('h-9 px-2 whitespace-nowrap', col.type === 'number' && 'text-right tabular-nums', editable && 'focus:outline-2 focus:-outline-offset-2 focus:outline-ring', isEditing && 'p-0')}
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
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
