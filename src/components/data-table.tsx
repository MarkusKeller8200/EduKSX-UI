import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useHandy } from '../lib/use-handy';
import { ValueBadge, type ValueColor } from './badge';
import { Button } from './button';
import { Checkbox } from './field';
import { Popover } from './popover';
import { Sheet } from './sheet';
import { ArrowDownSymbol, ArrowUpSymbol, ChevronDownSymbol, ChevronsUpDownSymbol, ColumnsSymbol, DownloadSymbol, ListCollapseSymbol, SearchSymbol, SlidersSymbol, UndoSymbol } from './symbols';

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
 * - Auf dem Handy (#304) erscheint jede Zeile als Karte, die Werkzeuge liegen hinter einem Knopf. Bearbeitbare Tabellen
 *   bleiben Tabelle. Karten oder Liste gibt es auch auf dem PC (`layout`, #312).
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
    /** Breite in px als Richtwert: Bei wenig Platz wird die Spalte schmaler, höchstens bis zu ihrem Inhalt; ohne Angabe nach Inhalt */
    width?: number;
    /** Auf der Karte und in der Liste: Titel, Feld (Vorgabe) oder weglassen. Ohne Angabe ist die linke stehende bzw. erste Spalte der Titel. */
    card?: 'title' | 'field' | 'hidden';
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
/** Karten und Liste auf dem Handy wachsen mit der Seite: so viele Einträge je «Weitere anzeigen». */
const HANDY_SCHRITT = 25;
const KASTEN = '#auswahl';
const LEER = 'Keine Zeilen für diese Suche oder Filter.';
const FELD = 'rounded-md border border-input bg-background focus-visible:outline-2 focus-visible:outline-ring';
/** Beschriftung, die bei wenig Platz nur noch für Bildschirmleser da ist */
const BESCHRIFTUNG = 'group-data-kompakt/leiste:sr-only';

type Gemerkt = { widths: Record<string, number>; sort: SortRule[]; group?: string };

function gemerktLesen(key: string | undefined): Gemerkt {
    const leer: Gemerkt = { widths: {}, sort: [] };
    if (!key || typeof window === 'undefined') return leer;
    try {
        const roh = JSON.parse(window.localStorage.getItem(`eduksx:tabelle:${key}`) ?? '{}') as Partial<Gemerkt> | null;
        return {
            widths: Object.fromEntries(Object.entries(roh?.widths ?? {}).filter(([, w]) => typeof w === 'number' && Number.isFinite(w)).map(([k, w]) => [k, w === 0 ? 0 : breite(w)])),
            sort: Array.isArray(roh?.sort) ? roh.sort.filter((x) => typeof x?.key === 'string' && (x.dir === 'asc' || x.dir === 'desc')).slice(0, 3) : [],
            group: typeof roh?.group === 'string' ? roh.group : undefined,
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

export type DataTableLayout = 'table' | 'list' | 'cards';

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
    /** `false` blendet den Export aus, z. B. bei Listen mit Personendaten */
    exportable?: boolean;
    /** Eigene Filter direkt nach der Suche; auf dem Handy hinter «Anzeige» */
    toolbarStart?: ReactNode;
    /** Eigene Knöpfe am Ende der Werkzeugleiste; auf dem Handy hinter «Anzeige» */
    toolbar?: ReactNode;
    /** Darstellung: Tabelle (Vorgabe), Liste (eine Zeile je Eintrag) oder Karten */
    layout?: DataTableLayout;
    /** Auf dem Handy statt der Tabelle: Karten (Vorgabe, ausser bei bearbeitbaren Tabellen) oder weiterhin die Tabelle */
    mobileLayout?: DataTableLayout;
    /** Eigener Inhalt der Karte; ohne Angabe aus den Spalten (`card`) */
    renderCard?: (row: T) => ReactNode;
    /** Eigener Inhalt der Zeile in der Liste; ohne Angabe aus den Spalten (`card`) */
    renderItem?: (row: T) => ReactNode;
    /** Sortierung von aussen, z. B. aus einem Ansichtsmenü; ohne Angabe verwaltet die Tabelle sie selbst */
    sort?: SortRule[];
    onSortChange?: (sort: SortRule[]) => void;
    /** `area` (Vorgabe): eigener Bereich, höchstens 32 rem hoch; `page`: wächst mit der Seite, ohne zweiten Scrollbalken; der Kopf klebt unter `--kopf-hoehe` bzw. `--tabelle-oben` */
    scroll?: 'area' | 'page';
    /** Spalten, nach denen sich gruppieren lässt (Auswahl «Gruppieren» in der Werkzeugleiste) */
    groupKeys?: string[];
    defaultGroupBy?: string;
    /** Gruppen sind anfangs eingeklappt */
    groupsCollapsed?: boolean;
    /** Spaltenbreite einstellen: am Kopf ziehen, Pfeiltasten, Doppelklick passt an den Inhalt an */
    resizable?: boolean;
    /** Merkt Breiten, Sortierung und die Spalte der Gruppierung im Browser, je Tabelle ein eigener Name */
    storageKey?: string;
    className?: string;
};

export function DataTable<T extends DataRow>({
    caption,
    columns,
    rows,
    onRowsChange,
    views = [],
    selectable = false,
    selected: selectedProp,
    onSelectedChange,
    exportName = 'tabelle',
    exportable = true,
    toolbarStart,
    toolbar,
    layout = 'table',
    mobileLayout,
    renderCard,
    renderItem,
    sort: sortProp,
    onSortChange,
    scroll = 'area',
    groupKeys = [],
    defaultGroupBy = '',
    groupsCollapsed = false,
    resizable = false,
    storageKey,
    className,
}: DataTableProps<T>) {
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState<Record<string, string>>({});
    const [sortOwn, setSortOwn] = useState<SortRule[]>(() => gemerktLesen(storageKey).sort.filter((x) => columns.some((c) => c.key === x.key)));
    const sort = sortProp ?? sortOwn;
    const setSort = (neu: SortRule[]) => {
        if (sortProp === undefined) setSortOwn(neu);
        onSortChange?.(neu);
    };
    const [widths, setWidths] = useState<Record<string, number>>(() => gemerktLesen(storageKey).widths);
    const [groupBy, setGroupBy] = useState(() => {
        const g = gemerktLesen(storageKey).group;
        return g !== undefined && (g === '' || groupKeys.includes(g)) ? g : defaultGroupBy;
    });
    // Gruppen, die vom Anfangszustand abweichen; nie im Browser gemerkt, die Namen können Personendaten sein
    const [umgeklappt, setUmgeklappt] = useState<string[]>([]);
    const istZu = (key: string) => umgeklappt.includes(key) !== groupsCollapsed;
    const umklappen = (key: string) => setUmgeklappt((alt) => (alt.includes(key) ? alt.filter((k) => k !== key) : [...alt, key]));
    const gruppierenNach = (key: string) => {
        setGroupBy(key);
        setUmgeklappt([]);
    };
    const [anzeige, setAnzeige] = useState(false);
    const handy = useHandy();
    const darstellung: DataTableLayout = handy && layout === 'table' ? (mobileLayout ?? (onRowsChange ? 'table' : 'cards')) : layout;
    const leiste = useRef<HTMLDivElement>(null);
    const bereich = useRef<HTMLDivElement>(null);
    const [breiter, setBreiter] = useState(false);
    const [masse, setMasse] = useState<Record<string, number>>({});
    const [grenze, setGrenze] = useState(ERSTE_ZEILEN);
    const [handyGrenze, setHandyGrenze] = useState(HANDY_SCHRITT);
    const stapel = useRef<HTMLDivElement>(null);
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
    const shown = useMemo(() => (gruppen ? gruppen.flatMap((g) => (istZu(g.key) ? [] : g.rows)) : gefiltert), [gruppen, gefiltert, umgeklappt, groupsCollapsed]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (grenze >= shown.length) return;
        const t = window.setTimeout(() => setGrenze((n) => n * 3), 30);
        return () => window.clearTimeout(t);
    }, [grenze, shown.length]);

    useEffect(() => {
        if (!storageKey) return;
        try {
            const key = `eduksx:tabelle:${storageKey}`;
            const gruppe = groupBy === defaultGroupBy ? undefined : groupBy;
            if (sortOwn.length === 0 && Object.keys(widths).length === 0 && gruppe === undefined) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, JSON.stringify({ widths, sort: sortOwn, group: gruppe }));
        } catch {
            /* ohne Speicher */
        }
    }, [storageKey, sortOwn, widths, groupBy, defaultGroupBy]);

    // Reicht die Breite nicht für alle Beschriftungen, zeigt die Werkzeugleiste nur Symbole; erst danach bricht sie um
    useLayoutEffect(() => {
        const el = leiste.current;
        if (!el || handy) return;
        const pruefen = () => {
            el.removeAttribute('data-kompakt');
            const kinder = Array.from(el.children) as HTMLElement[];
            const unten = (kinder[0]?.offsetTop ?? 0) + (kinder[0]?.offsetHeight ?? 0);
            if (kinder.some((k) => k.offsetHeight > 0 && k.offsetTop >= unten)) el.setAttribute('data-kompakt', '');
        };
        pruefen();
        if (typeof ResizeObserver === 'undefined') return;
        let zuletzt = el.offsetWidth;
        const ro = new ResizeObserver(() => {
            if (el.offsetWidth === zuletzt) return;
            zuletzt = el.offsetWidth;
            pruefen();
        });
        ro.observe(el);
        return () => ro.disconnect();
    });

    // `scroll="page"`: Der Kopf klebt unter der Kopfzeile, solange nichts seitlich scrollen muss
    useLayoutEffect(() => {
        const el = bereich.current;
        const table = tableRef.current;
        if (scroll !== 'page' || !el || !table) return;
        const pruefen = () => setBreiter(table.offsetWidth > el.clientWidth + 1);
        pruefen();
        if (typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(pruefen);
        ro.observe(el);
        ro.observe(table);
        return () => ro.disconnect();
    }, [scroll, darstellung]);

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
    }, [messen, cols, selectable, darstellung]);

    const eigeneBreite = (c: DataColumn<T>) => widths[c.key] ?? c.width ?? 0;
    /** Von Hand gezogene Breiten gelten genau, `width` ist nur ein Richtwert */
    const festeBreiten = cols.some((c) => (widths[c.key] ?? 0) > 0);
    /** Beim ersten Verstellen behalten alle Spalten ihre jetzige Breite, damit nichts springt. */
    const breiteSetzen = (key: string, px: number) => setWidths((alt) => ({ ...(festeBreiten ? {} : Object.fromEntries(cols.filter((c) => masse[c.key]).map((c) => [c.key, masse[c.key]!]))), ...alt, [key]: px === 0 ? 0 : breite(px) }));

    const linksFest = cols.some((c) => c.pin === 'left');
    const stand = (c: DataColumn<T>, i: number): { style: CSSProperties; className: string } => {
        const w = eigeneBreite(c);
        const style: CSSProperties = w > 0 ? { width: w, minWidth: festeBreiten ? w : undefined, maxWidth: w } : {};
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
                            className="block size-4 accent-[var(--color-primary)]"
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
                            ) : (
                                zelle(row, col)
                            )}
                        </td>
                    );
                })}
            </tr>
        );
    };

    const filterFeld = (c: DataColumn<T>, klassen: string) =>
        c.type === 'select' ? (
            <select aria-label={`Filter ${c.label}`} value={filters[c.key] ?? ''} onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })} className={cn('w-full', FELD, klassen)}>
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
                className={cn('w-full', FELD, klassen, c.type === 'number' && !handy && 'text-right')}
            />
        );

    const gruppenKnopf = (g: RowGroup<T>, klassen?: string) => (
        <button
            type="button"
            aria-expanded={!istZu(g.key)}
            onClick={() => umklappen(g.key)}
            className={cn('inline-flex min-h-6 items-center gap-1.5 rounded-sm px-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring', klassen)}
        >
            <ChevronDownSymbol className={cn('size-4 transition-transform', istZu(g.key) && '-rotate-90')} />
            {g.label}{' '}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {g.rows.length} {g.rows.length === 1 ? 'Zeile' : 'Zeilen'}
            </span>
        </button>
    );

    const alleWaehlen = () => setSelected(allShownSelected ? selected.filter((id) => !shown.some((r) => r.id === id)) : Array.from(new Set([...selected, ...shown.map((r) => r.id)])));
    const alleKasten = (
        <input
            type="checkbox"
            aria-label="Alle sichtbaren Zeilen auswählen"
            checked={allShownSelected}
            ref={(el) => {
                if (el) el.indeterminate = someSelected && !allShownSelected;
            }}
            onChange={alleWaehlen}
            className="block size-4 accent-[var(--color-primary)]"
        />
    );

    // Karten und Liste: Titel, Felder und Knöpfe aus den sichtbaren Spalten
    const inhaltSpalten = cols.filter((c) => !c.action && c.card !== 'hidden');
    const titelSpalte = inhaltSpalten.find((c) => c.card === 'title') ?? inhaltSpalten[0];
    const feldSpalten = inhaltSpalten.filter((c) => c !== titelSpalte);
    const knopfSpalten = cols.filter((c) => c.action && c.card !== 'hidden');
    const zelle = (row: T, col: DataColumn<T>): ReactNode => {
        if (col.cell) return col.cell(row);
        const v = wert(row, col);
        return col.colors && typeof v === 'string' && v ? <ValueBadge color={col.colors[v] ?? 'slate'}>{v}</ValueBadge> : cellText(v);
    };
    /** Leere Felder fallen weg; bei eigenem Inhalt entscheidet die Anwendung. */
    const gefuellt = (row: T) => feldSpalten.filter((c) => c.cell || cellText(wert(row, c)) !== '');

    const eintrag = (row: T) => {
        const isSel = selected.includes(row.id);
        const karte = darstellung === 'cards';
        const eigen = karte ? renderCard : renderItem;
        const felder = gefuellt(row);
        const knoepfe = knopfSpalten.length > 0 && (
            <div className="-my-1 flex shrink-0 items-center gap-1">
                {knopfSpalten.map((c) => (
                    <Fragment key={c.key}>{zelle(row, c)}</Fragment>
                ))}
            </div>
        );
        return (
            <li
                key={row.id}
                data-edx="tabellen"
                data-slot={karte ? 'data-card' : 'data-item'}
                data-selected={isSel || undefined}
                tabIndex={handy ? -1 : undefined}
                className={cn('flex min-w-0 gap-3 border-border', karte ? 'items-start rounded-md border bg-card p-3 text-card-foreground' : 'items-center border-t px-3 py-2 first:border-t-0', isSel && 'bg-accent/60')}
            >
                {selectable && (
                    <label className="-m-1 flex shrink-0 p-1.5">
                        <input
                            type="checkbox"
                            aria-label={`Zeile ${titelSpalte ? cellText(wert(row, titelSpalte)) : row.id} auswählen`}
                            checked={isSel}
                            onChange={() => setSelected(isSel ? selected.filter((id) => id !== row.id) : [...selected, row.id])}
                            className="size-4 accent-[var(--color-primary)]"
                        />
                    </label>
                )}
                {eigen ? (
                    <div className="min-w-0 flex-1">{eigen(row)}</div>
                ) : (
                    <div className={cn('min-w-0 flex-1 text-sm', !karte && 'flex items-center gap-3')}>
                        {karte ? (
                            <>
                                <div className="flex items-start gap-2">
                                    <div className="min-w-0 flex-1 font-medium wrap-anywhere">{titelSpalte && zelle(row, titelSpalte)}</div>
                                    {knoepfe}
                                </div>
                                {felder.length > 0 && (
                                    <dl className="mt-1.5 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-3 gap-y-1">
                                        {felder.map((c) => (
                                            <Fragment key={c.key}>
                                                <dt className="text-muted-foreground wrap-break-word">{c.label}</dt>
                                                <dd className="wrap-anywhere tabular-nums">{zelle(row, c)}</dd>
                                            </Fragment>
                                        ))}
                                    </dl>
                                )}
                            </>
                        ) : (
                            <>
                                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-0.5">
                                    <div className="font-medium wrap-anywhere">{titelSpalte && zelle(row, titelSpalte)}</div>
                                    {felder.map((c) => (
                                        <div key={c.key} className="text-muted-foreground tabular-nums wrap-anywhere">
                                            <span className={c.type === 'number' ? undefined : 'sr-only'}>{c.label}: </span>
                                            {zelle(row, c)}
                                        </div>
                                    ))}
                                </div>
                                {knoepfe}
                            </>
                        )}
                    </div>
                )}
            </li>
        );
    };

    const eintraege = (liste: T[], name: string) => (
        <ul role="list" aria-label={name} className={darstellung === 'cards' ? 'grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(17rem,1fr))]' : 'rounded-md border border-border'}>
            {liste.map(eintrag)}
        </ul>
    );

    const bis = handy ? Math.min(grenze, handyGrenze) : grenze;
    const rest = handy ? shown.length - handyGrenze : 0;
    const weitere = () => {
        const ab = handyGrenze;
        setHandyGrenze(ab + HANDY_SCHRITT);
        // Fokus auf den ersten neuen Eintrag, damit Tastatur und Bildschirmleser dort weiterfahren
        window.setTimeout(() => stapel.current?.querySelectorAll<HTMLElement>('[data-slot="data-card"], [data-slot="data-item"]')[ab]?.focus());
    };

    const ohneTabelle = (
        <div ref={stapel} className={cn('grid gap-3', scroll === 'area' && !handy && 'max-h-[32rem] overflow-y-auto p-0.5 [scrollbar-width:thin]')} role="region" aria-label={caption} tabIndex={scroll === 'area' && !handy ? 0 : -1}>
            {selectable && shown.length > 0 && (
                <label className="flex min-h-6 w-fit items-center gap-2 text-sm">
                    {alleKasten}
                    Alle auswählen
                </label>
            )}
            {gefiltert.length === 0 && (
                <p data-edx="tabellen" data-slot="table-empty" className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
                    {LEER}
                </p>
            )}
            {gruppen
                ? gruppen.map((g, i) => {
                      const ab = gruppen.slice(0, i).reduce((n, x) => n + (istZu(x.key) ? 0 : x.rows.length), 0);
                      if (handy && shown.length > bis && ab >= bis) return null;
                      return (
                          <div key={g.key} data-edx="tabellen" data-slot="table-group" className="grid gap-2">
                              <div className="rounded-md bg-muted px-2 py-1.5 text-sm font-medium">{gruppenKnopf(g)}</div>
                              {!istZu(g.key) && bis > ab && eintraege(g.rows.slice(0, bis - ab), g.label)}
                          </div>
                      );
                  })
                : shown.length > 0 && eintraege(shown.slice(0, bis), caption)}
            {rest > 0 && (
                <Button variant="outline" onClick={weitere}>
                    Weitere {Math.min(rest, HANDY_SCHRITT)} von {rest} anzeigen
                </Button>
            )}
        </div>
    );

    const suche = (
        <label className={cn('relative flex-1', handy ? 'min-w-0' : 'min-w-40 max-w-xs')}>
            <span className="sr-only">In der Tabelle suchen</span>
            <SearchSymbol className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Suchen …" className={cn('h-9 w-full pr-3 pl-8 text-sm focus-visible:outline-offset-1', FELD)} />
        </label>
    );
    const ansichtWahl = (
        <select aria-label="Ansicht" value={view} onChange={(e) => applyView(e.target.value)} className={cn('h-9 px-2 text-sm', FELD, handy && 'w-full')}>
            <option value="">Vorgabe</option>
            {views.map((v) => (
                <option key={v.id} value={v.id}>
                    {v.label}
                </option>
            ))}
        </select>
    );
    const gruppenWahl = (
        <select aria-label="Gruppieren" value={groupBy} onChange={(e) => gruppierenNach(e.target.value)} className={cn('h-9 px-2 text-sm', FELD, handy ? 'w-full' : 'max-w-40')}>
            <option value="">Ohne</option>
            {columns
                .filter((c) => groupKeys.includes(c.key))
                .map((c) => (
                    <option key={c.key} value={c.key}>
                        {c.label}
                    </option>
                ))}
        </select>
    );
    const spaltenWahl = (
        <>
            <fieldset className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">{darstellung === 'table' ? 'Sichtbare Spalten' : 'Sichtbare Felder'}</legend>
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
            {resizable && darstellung === 'table' && !handy && (
                <Button variant="ghost" size="sm" className="mt-2" disabled={Object.keys(widths).length === 0} onClick={() => setWidths({})}>
                    Breiten zurücksetzen
                </Button>
            )}
        </>
    );
    const exportKnopf = exportable && (
        <Button variant="outline" size="sm" onClick={exportCsv} title="Als CSV exportieren">
            <DownloadSymbol /> <span className={BESCHRIFTUNG}>Export</span>
        </Button>
    );
    const rueckgaengigKnopf = editable && (
        <Button variant="ghost" size="sm" onClick={doUndo} disabled={undo.length === 0} aria-keyshortcuts="Control+Z" title="Rückgängig">
            <UndoSymbol /> <span className={BESCHRIFTUNG}>Rückgängig</span>
        </Button>
    );
    const anzahl = (
        <p className={cn('text-xs whitespace-nowrap text-muted-foreground tabular-nums', !handy && 'ml-auto')} aria-live="polite">
            {gefiltert.length === rows.length ? `${rows.length} Zeilen` : `${gefiltert.length} von ${rows.length} Zeilen`}
            {selectable && selected.length > 0 && `, ${selected.length} ausgewählt`}
        </p>
    );

    // Ohne Spaltenköpfe (Karten, Liste, Handy) stehen Sortieren und Filter in diesem Bereich
    const sortierbar = columns.filter((c) => !c.action);
    const erste = sort[0];
    const aktiveFilter = columns.filter((c) => (filters[c.key] ?? '').trim() !== '').length;
    const mitAnzeige = handy || darstellung !== 'table';
    const anzeigeKnopf = mitAnzeige && (
        <Button variant="outline" size={handy ? 'default' : 'sm'} aria-haspopup="dialog" aria-expanded={anzeige} onClick={() => setAnzeige(true)} className={handy ? 'px-3' : undefined}>
            <SlidersSymbol /> Anzeige
            {aktiveFilter > 0 && (
                <span className="tabular-nums">
                    ({aktiveFilter} <span className="sr-only">Filter aktiv</span>)
                </span>
            )}
        </Button>
    );
    const beschriftet = (titel: string, feld: ReactNode) => (
        <div className="grid gap-1 text-sm">
            <span aria-hidden="true" className="font-medium">
                {titel}
            </span>
            {feld}
        </div>
    );
    const anzeigeInhalt = (
        <div className="grid gap-5">
            {handy && toolbarStart !== undefined && <div className="flex flex-wrap items-center gap-2">{toolbarStart}</div>}
            {handy && views.length > 0 && beschriftet('Ansicht', ansichtWahl)}
            {beschriftet(
                'Sortieren',
                <span className="flex gap-2">
                    <select aria-label="Sortieren nach" value={erste?.key ?? ''} onChange={(e) => setSort(e.target.value ? [{ key: e.target.value, dir: erste?.dir ?? 'asc' }] : [])} className={cn('h-9 min-w-0 flex-1 px-2 text-sm', FELD)}>
                        <option value="">Ohne</option>
                        {sortierbar.map((c) => (
                            <option key={c.key} value={c.key}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                    <Button variant="outline" disabled={!erste} onClick={() => erste && setSort([{ key: erste.key, dir: erste.dir === 'asc' ? 'desc' : 'asc' }, ...sort.slice(1)])}>
                        {erste?.dir === 'desc' ? <ArrowDownSymbol /> : <ArrowUpSymbol />}
                        {erste?.dir === 'desc' ? 'Absteigend' : 'Aufsteigend'}
                    </Button>
                </span>,
            )}
            {handy && groupKeys.length > 0 && beschriftet('Gruppieren', gruppenWahl)}
            <fieldset className="grid gap-3">
                <legend className="mb-1 text-sm font-medium">Filter</legend>
                {cols
                    .filter((c) => !c.action)
                    .map((c) => (
                        <div key={c.key} className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-2 text-sm">
                            <span aria-hidden="true" className="text-muted-foreground wrap-anywhere">
                                {c.label}
                            </span>
                            {filterFeld(c, 'h-9 px-2 text-sm')}
                        </div>
                    ))}
                <Button variant="ghost" size="sm" className="w-fit" disabled={aktiveFilter === 0} onClick={() => setFilters({})}>
                    Filter leeren
                </Button>
            </fieldset>
            {handy && spaltenWahl}
            {handy && (exportable || editable || toolbar !== undefined) && (
                <div className="flex flex-wrap items-center gap-2">
                    {exportKnopf}
                    {rueckgaengigKnopf}
                    {toolbar}
                </div>
            )}
        </div>
    );

    return (
        <div data-edx="tabellen" data-slot="data-table" data-layout={darstellung} data-empty={shown.length === 0 || undefined} className={cn('grid grid-cols-[minmax(0,1fr)] gap-3', className)}>
            {handy ? (
                <div className="grid gap-2">
                    <div className="flex items-center gap-2">
                        {suche}
                        {anzeigeKnopf}
                    </div>
                    {anzahl}
                </div>
            ) : (
                <div ref={leiste} data-edx="tabellen" data-slot="data-table-toolbar" className="group/leiste flex flex-wrap items-center gap-2">
                    {suche}
                    {toolbarStart}
                    {views.length > 0 && (
                        <span className="flex items-center gap-2 text-sm" title="Ansicht">
                            <span aria-hidden="true" className={cn('text-muted-foreground', BESCHRIFTUNG)}>
                                Ansicht
                            </span>
                            {ansichtWahl}
                        </span>
                    )}
                    {groupKeys.length > 0 && (
                        <span className="flex items-center gap-2 text-sm" title="Gruppieren">
                            <span aria-hidden="true" className={cn('text-muted-foreground', BESCHRIFTUNG)}>
                                Gruppieren
                            </span>
                            <ListCollapseSymbol className="hidden size-4 text-muted-foreground group-data-kompakt/leiste:block" />
                            {gruppenWahl}
                        </span>
                    )}
                    {anzeigeKnopf}
                    <Popover
                        label="Spalten"
                        align="end"
                        trigger={
                            <Button variant="outline" size="sm" title={darstellung === 'table' ? 'Spalten' : 'Felder'}>
                                <ColumnsSymbol /> <span className={BESCHRIFTUNG}>{darstellung === 'table' ? 'Spalten' : 'Felder'}</span>
                            </Button>
                        }
                    >
                        {spaltenWahl}
                    </Popover>
                    {exportKnopf}
                    {rueckgaengigKnopf}
                    {toolbar}
                    {anzahl}
                </div>
            )}
            {mitAnzeige && (
                <Sheet open={anzeige} onOpenChange={setAnzeige} title="Anzeige" side={handy ? 'bottom' : 'right'} size="sm">
                    {anzeigeInhalt}
                </Sheet>
            )}
            {darstellung !== 'table' ? (
                ohneTabelle
            ) : (
                <div
                    ref={bereich}
                    className={cn('relative rounded-md border border-border [container-type:inline-size] [scrollbar-width:thin]', scroll === 'area' ? 'max-h-[32rem] overflow-auto' : breiter ? 'overflow-x-auto' : 'overflow-x-clip')}
                    role="region"
                    aria-label={caption}
                    tabIndex={-1}
                >
                <table ref={tableRef} role={editable ? 'grid' : undefined} aria-rowcount={rows.length + (handy ? 1 : 2)} className={cn('border-collapse text-sm', festeBreiten ? 'w-max' : 'w-full')}>
                    <caption className="sr-only">
                        {caption}
                        {editable && '. Zelle mit Pfeiltasten wählen, Enter bearbeitet, Esc bricht ab.'}
                    </caption>
                    <thead className={cn('sticky z-(--layer-raised) bg-background shadow-[0_1px_0_var(--color-border)]', scroll === 'page' && !breiter ? 'top-(--tabelle-oben,var(--kopf-hoehe,0px))' : 'top-0')}>
                        <tr>
                            {selectable && (
                                <th scope="col" data-spalte={KASTEN} className={cn('w-10 px-2', linksFest && 'sticky left-0 bg-background')}>
                                    {alleKasten}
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
                        {!handy && (
                            <tr>
                                {selectable && <td className={linksFest ? 'sticky left-0 bg-background' : undefined} />}
                                {cols.map((c, i) => (
                                    <td key={c.key} style={stand(c, i).style} className={cn('px-2 pb-2', c.pin && 'bg-background', stand(c, i).className)}>
                                        {c.action ? null : filterFeld(c, cn('h-8 px-1.5 text-xs font-normal', eigeneBreite(c) > 0 ? 'min-w-0' : c.type === 'select' ? 'min-w-24' : 'min-w-20'))}
                                    </td>
                                ))}
                            </tr>
                        )}
                    </thead>
                    <tbody>
                        {gefiltert.length === 0 && (
                            <tr data-edx="tabellen" data-slot="table-empty">
                                <td colSpan={cols.length + (selectable ? 1 : 0)} className="p-0">
                                    {/* so breit wie der sichtbare Bereich, damit der Hinweis nie daneben steht */}
                                    <div className="sticky left-0 w-[100cqw] max-w-full p-6 text-center text-muted-foreground">{LEER}</div>
                                </td>
                            </tr>
                        )}
                        {gruppen
                            ? gruppen.map((g, i) => {
                                  const offen = !istZu(g.key);
                                  const ab = gruppen.slice(0, i).reduce((n, x) => n + (istZu(x.key) ? 0 : x.rows.length), 0);
                                  return (
                                      <Fragment key={g.key}>
                                          <tr data-edx="tabellen" data-slot="table-group" className="border-t border-border bg-muted">
                                              <td colSpan={cols.length + (selectable ? 1 : 0)} role={editable ? 'gridcell' : undefined} className="h-9 px-2 text-left font-medium">
                                                  {gruppenKnopf(g, 'sticky left-2')}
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
            )}
        </div>
    );
}
