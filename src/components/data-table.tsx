import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useHandy } from '../lib/use-handy';
import { Alert } from './alert';
import { ValueBadge, type ValueColor } from './badge';
import { Button, IconButton } from './button';
import { DateEditor, FilterBuilder, MultiEditor, ViewManager } from './data-table-parts';
import { applyConditions, isComplete, parseCell, parseTsv, plainText, toTsv, type FilterCondition, type FilterLogic } from './data-table-tools';
import { Checkbox } from './field';
import { Skeleton } from './loading';
import { ContextMenu, type MenuItem } from './menu';
import { Pagination } from './pagination';
import { Popover } from './popover';
import { Sheet } from './sheet';
import { ArrowDownSymbol, ArrowUpSymbol, BookmarkPlusSymbol, ChevronDownSymbol, ChevronsUpDownSymbol, ColumnsSymbol, CopySymbol, DownloadSymbol, EyeOffSymbol, ListCollapseSymbol, ListFilterSymbol, PinSymbol, PlusSymbol, RedoSymbol, RefreshSymbol, SearchSymbol, SlidersSymbol, UndoSymbol } from './symbols';
import { tr, tx, useUiLanguage } from '../lib/i18n';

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
 * - Bereiche (#382): Umschalt+Pfeile, Umschalt+Klick oder Ziehen; Ctrl/⌘ C und V auch von und nach Excel, Ctrl D füllt nach
 *   unten, Entf leert, Ctrl Y wiederholt. Typen `date` und `multi`. Nach Bedarf: Spalten verschieben und fixieren
 *   (`reorderable`), neue Zeile (`createRow`), Filter mit Bedingungen (`filterBuilder`), eigene Ansichten (`onViewsChange`),
 *   eigene Einträge im Kontextmenü (`rowMenu`). Laden, Fehler und Seite für Seite vom Server (#389): `loading`, `error`,
 *   `server`. Rechenteil in data-table-tools.ts, Editoren und Fenster in data-table-parts.tsx.
 */

/** `date`: JJJJ-MM-TT; `multi`: Liste von Werten aus `options` */
export type DataColumnType = 'text' | 'number' | 'select' | 'multi' | 'date';

export type DataColumn<T> = {
    /** Feld der Zeile; für Spalten ohne eigenes Feld (z. B. «Aktionen») ein freier Name */
    key: (keyof T & string) | (string & {});
    label: string;
    type?: DataColumnType;
    /** Werte für Auswahl-Spalten, auch Mehrfachauswahl (Filter und Bearbeiten) */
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
    /** Lange Texte brechen in der Zelle um, statt die Spalte zu verbreitern oder mit «…» zu enden; am besten mit `width` */
    wrap?: boolean;
    /** Auf der Karte und in der Liste: Titel, Feld (Vorgabe) oder weglassen. Ohne Angabe ist die linke stehende bzw. erste Spalte der Titel. */
    card?: 'title' | 'field' | 'hidden';
};

export type DataRow = { id: string } & Record<string, unknown>;
export type SortRule = { key: string; dir: 'asc' | 'desc' };
export type DataView = {
    id: string;
    label: string;
    columns?: string[];
    sort?: SortRule[];
    filters?: Record<string, string>;
    /** Reihenfolge aller Spalten (`reorderable`) */
    order?: string[];
    /** Von Hand fixierte (`left`, `right`) oder gelöste (`null`) Spalten */
    pins?: Record<string, 'left' | 'right' | null>;
    group?: string;
    conditions?: FilterCondition[];
    logic?: FilterLogic;
    /** Von der Person gespeichert, sie kann die Ansicht löschen */
    own?: boolean;
};

export function cellText(v: unknown, type?: DataColumnType): string {
    if (v === null || v === undefined) return '';
    if (Array.isArray(v)) return v.join(', ');
    if (type === 'date') return plainText(v, type);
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
    if (type === 'multi' && Array.isArray(value)) return value.includes(f);
    if (type === 'select') return cellText(value) === f;
    return norm(cellText(value, type)).includes(norm(f));
}

export function filterRows<T extends DataRow>(rows: T[], columns: DataColumn<T>[], search: string, filters: Record<string, string>): T[] {
    const q = norm(search.trim());
    return rows.filter((r) => {
        for (const c of columns) if (filters[c.key] && !matchesFilter(wert(r, c), filters[c.key]!, c.type)) return false;
        if (q === '') return true;
        return columns.some((c) => !c.action && norm(cellText(wert(r, c), c.type)).includes(q));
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
    const body = rows.map((r) => mit.map((c) => csvCell(plainText(wert(r, c), c.type))).join(';'));
    return [head, ...body].join('\r\n');
}

export type RowGroup<T> = { key: string; label: string; rows: T[] };

/** Zeilen je Wert einer Spalte; Gruppen nach Name (absteigend, wenn die Spalte so sortiert ist), Reihenfolge der Zeilen bleibt. */
export function groupRows<T extends DataRow>(rows: T[], column: DataColumn<T>, dir: SortRule['dir'] = 'asc'): RowGroup<T>[] {
    const map = new Map<string, T[]>();
    for (const row of rows) {
        const k = cellText(wert(row, column), column.type);
        const liste = map.get(k);
        if (liste) liste.push(row);
        else map.set(k, [row]);
    }
    const v = dir === 'asc' ? 1 : -1;
    return [...map]
        .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : v * a.localeCompare(b, 'de-CH', { numeric: true, sensitivity: 'base' })))
        .map(([key, liste]) => ({ key, label: key || tr('Ohne {0}', column.label), rows: liste }));
}

/** Gruppe von aussen: Titel, Zeilen (`id`) und Reihenfolge bestimmt das Modul; eine Zeile darf in mehreren Gruppen stehen. */
export type DataTableGroup = { key: string; label: string; rowIds: string[] };

/** Ordnet sichtbare Zeilen den Gruppen von aussen zu; leere Gruppen fallen weg, Zeilen ohne Gruppe stehen am Schluss. */
export function assignGroups<T extends DataRow>(rows: T[], groups: DataTableGroup[]): RowGroup<T>[] {
    const zugeteilt = new Set(groups.flatMap((g) => g.rowIds));
    const alle = groups.map((g) => {
        const ids = new Set(g.rowIds);
        return { key: g.key, label: g.label, rows: rows.filter((x) => ids.has(x.id)) };
    });
    return [...alle, { key: '', label: tr('Ohne Gruppe'), rows: rows.filter((x) => !zugeteilt.has(x.id)) }].filter((g) => g.rows.length > 0);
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

type Pins = NonNullable<DataView['pins']>;
type Gemerkt = { widths: Record<string, number>; sort: SortRule[]; group?: string; order: string[]; pins: Pins };

function gemerktLesen(key: string | undefined): Gemerkt {
    const leer: Gemerkt = { widths: {}, sort: [], order: [], pins: {} };
    if (!key || typeof window === 'undefined') return leer;
    try {
        const roh = JSON.parse(window.localStorage.getItem(`eduksx:tabelle:${key}`) ?? '{}') as Partial<Gemerkt> | null;
        return {
            widths: Object.fromEntries(Object.entries(roh?.widths ?? {}).filter(([, w]) => typeof w === 'number' && Number.isFinite(w)).map(([k, w]) => [k, w === 0 ? 0 : breite(w)])),
            sort: Array.isArray(roh?.sort) ? roh.sort.filter((x) => typeof x?.key === 'string' && (x.dir === 'asc' || x.dir === 'desc')).slice(0, 3) : [],
            group: typeof roh?.group === 'string' ? roh.group : undefined,
            order: Array.isArray(roh?.order) ? roh.order.filter((k) => typeof k === 'string') : [],
            pins: Object.fromEntries(Object.entries(roh?.pins ?? {}).filter(([, p]) => p === 'left' || p === 'right' || p === null)),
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
/** Ein Schritt für Rückgängig und Wiederholen: geänderte Zellen und angefügte Zeilen */
type Schritt<T> = { changes: Change[]; added: T[] };
type Stelle = { r: number; c: number };

/** Spalten in eigener Reihenfolge; neue Spalten bleiben hinter ihrer Vorgängerin aus der Vorgabe. */
export function orderColumns<C extends { key: string }>(columns: C[], order: string[]): C[] {
    const liste = order.flatMap((k) => columns.find((c) => c.key === k) ?? []);
    columns.forEach((c, i) => {
        if (order.includes(c.key)) return;
        const vor = i === 0 ? -1 : liste.indexOf(columns[i - 1]!);
        liste.splice(vor + 1, 0, c);
    });
    return liste;
}

export type DataTableLayout = 'table' | 'list' | 'cards';

/** Was die Tabelle mit `server` vom Modul braucht. Filtertexte wie eingegeben, z. B. «>5» oder «03.2027». */
export type DataTableQuery = {
    /** Seite ab 1 */
    page: number;
    pageSize: number;
    search: string;
    /** Filter je Spalte, nur gesetzte */
    filters: Record<string, string>;
    sort: SortRule[];
    /** Vollständige Bedingungen aus `filterBuilder` */
    conditions: FilterCondition[];
    logic: FilterLogic;
};

export type DataTableServer = {
    /** Anzahl Treffer über alle Seiten */
    total: number;
    /** Zeilen je Seite (Vorgabe 50) */
    pageSize?: number;
    /** Beim Start und bei jeder Änderung. Das Modul verwirft Antworten, die von einer neueren Anfrage überholt sind. */
    onQuery: (query: DataTableQuery) => void;
};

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
    /** `false` blendet das Suchfeld aus, z. B. wenn die Seite ein eigenes hat (`search`) */
    searchable?: boolean;
    /** Suchtext von aussen; ohne Angabe verwaltet die Tabelle ihn selbst */
    search?: string;
    onSearchChange?: (search: string) => void;
    /** `false` blendet die Filter je Spalte aus */
    filterable?: boolean;
    /** `false` blendet «Spalten» aus */
    columnPicker?: boolean;
    /** Meldet alle Zeilen nach Suche und Filter in der angezeigten Reihenfolge, je Zeile einmal, auch aus zugeklappten Gruppen; z. B. für einen eigenen Export */
    onVisibleRowsChange?: (rows: T[]) => void;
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
    /** Fertige Gruppen von aussen, statt `groupKeys`: eigene Reihenfolge, eine Zeile darf in mehreren Gruppen stehen */
    groups?: DataTableGroup[];
    /** Gruppen sind anfangs eingeklappt */
    groupsCollapsed?: boolean;
    /** Spaltenbreite einstellen: am Kopf ziehen, Pfeiltasten, Doppelklick passt an den Inhalt an */
    resizable?: boolean;
    /** Merkt Breiten, Sortierung und die Spalte der Gruppierung im Browser, je Tabelle ein eigener Name */
    storageKey?: string;
    /** Spalten verschieben und fixieren: Kopf ziehen, Alt+Pfeil links/rechts, Kontextmenü oder «Spalten» */
    reorderable?: boolean;
    /** Liefert eine leere Zeile mit eigener `id`; zeigt «Neue Zeile» und erlaubt, unten mehr Zeilen einzufügen, als da sind */
    createRow?: () => T;
    /** Knopf «Filter» mit Bedingungen (leer, zwischen, diese Woche …), verknüpft mit UND oder ODER */
    filterBuilder?: boolean;
    /** Eigene Ansichten speichern und löschen; das Modul legt sie ab und gibt sie über `views` zurück. Filter können Personendaten enthalten. */
    onViewsChange?: (views: DataView[]) => void;
    /** Weitere Einträge im Kontextmenü einer Zeile; dieselben Aktionen immer auch sichtbar anbieten, z. B. mit `MoreMenu` */
    rowMenu?: (row: T) => MenuItem[];
    /** Daten werden geladen: Platzhalter, solange keine Zeilen da sind; sonst bleiben die Zeilen stehen */
    loading?: boolean;
    /** Fehler beim Laden, in Worten für die Person; schon geladene Zeilen bleiben sichtbar */
    error?: ReactNode;
    /** «Nochmals versuchen» bei `error`; mit `server` ohne Angabe die letzte Anfrage */
    onRetry?: () => void;
    /**
     * Seite für Seite vom Server: `rows` ist nur die sichtbare Seite, Suche, Filter und Sortierung laufen auf dem Server.
     * Ohne Gruppen (auch ohne `groups`) und Export, weil beides alle Zeilen braucht.
     */
    server?: DataTableServer;
    /** Die Seite schränkt `rows` selbst schon ein (eigene Filter, `toolbarStart`, Kennzahlen); mit `onResetFilters` erscheint bei null Treffern der Knopf zum Zurücksetzen (#450) */
    filtered?: boolean;
    /** «Suche und Filter zurücksetzen»: setzt die eigenen Filter der Seite zurück; die der Tabelle und `search` (über `onSearchChange`) setzt sie selbst zurück */
    onResetFilters?: () => void;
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
    exportable: exportableProp = true,
    searchable = true,
    search: searchProp,
    onSearchChange,
    filterable = true,
    columnPicker = true,
    onVisibleRowsChange,
    toolbarStart,
    toolbar,
    layout = 'table',
    mobileLayout,
    renderCard,
    renderItem,
    sort: sortProp,
    onSortChange,
    scroll = 'area',
    groupKeys: groupKeysProp = [],
    defaultGroupBy = '',
    groups: groupsProp,
    groupsCollapsed = false,
    resizable = false,
    storageKey,
    reorderable = false,
    createRow,
    filterBuilder = false,
    onViewsChange,
    rowMenu,
    loading = false,
    error,
    onRetry,
    server,
    filtered = false,
    onResetFilters,
    className,
}: DataTableProps<T>) {
    const sprache = useUiLanguage();
    const exportable = exportableProp && !server;
    const groups = server ? undefined : groupsProp;
    const groupKeys = server || groups ? [] : groupKeysProp;
    const [searchOwn, setSearchOwn] = useState('');
    const search = searchProp ?? searchOwn;
    const setSearch = (neu: string) => {
        if (searchProp === undefined) setSearchOwn(neu);
        if (neu !== search) onSearchChange?.(neu);
    };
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
    const [active, setActive] = useState<Stelle>({ r: 0, c: 0 });
    // Gegenüberliegende Ecke des gewählten Bereichs; ohne sie ist nur die aktive Zelle gewählt
    const [ende, setEnde] = useState<Stelle | null>(null);
    const zieht = useRef(false);
    const [order, setOrder] = useState<string[]>(() => (reorderable ? gemerktLesen(storageKey).order : []));
    const [pins, setPins] = useState<Pins>(() => (reorderable ? gemerktLesen(storageKey).pins : {}));
    const [zug, setZug] = useState<{ key: string; ziel?: string; nach?: boolean } | null>(null);
    const [conditions, setConditions] = useState<FilterCondition[]>([]);
    const [logic, setLogic] = useState<FilterLogic>('and');
    const [ansage, setAnsage] = useState('');
    // Grösse des Bereichs steht nur, solange er gewählt ist
    const meldung = ansage || (ende ? tr('{0} × {1} Zellen gewählt', Math.abs(ende.r - active.r) + 1, Math.abs(ende.c - active.c) + 1) : '');
    const [menueZiel, setMenueZiel] = useState<Stelle | { spalte: string } | null>(null);
    const neueId = useRef<string | null>(null);
    const [editing, setEditing] = useState<{ value: string } | null>(null);
    const [undo, setUndo] = useState<Schritt<T>[]>([]);
    const [redo, setRedo] = useState<Schritt<T>[]>([]);
    const tableRef = useRef<HTMLTableElement>(null);

    const geordnet = useMemo(() => orderColumns(columns, order).map((c) => (c.key in pins ? { ...c, pin: pins[c.key] ?? undefined } : c)), [columns, order, pins]);
    const cols = useMemo(() => {
        const an = geordnet.filter((c) => visible.includes(c.key));
        return [...an.filter((c) => c.pin === 'left'), ...an.filter((c) => !c.pin), ...an.filter((c) => c.pin === 'right')];
    }, [geordnet, visible]);
    const vomServer = server !== undefined;
    const gefiltert = useMemo(
        () => (vomServer ? rows : sortRows(applyConditions(filterRows(rows, cols, search, filters), columns, conditions, logic), sort, columns)),
        [vomServer, rows, cols, columns, search, filters, conditions, logic, sort],
    );
    // Anfrage an den Server: Tippen wartet kurz, jede neue Auswahl beginnt auf Seite 1
    const [seite, setSeite] = useState({ kriterien: '', page: 1 });
    const pageSize = server?.pageSize ?? 50;
    const kriterien = JSON.stringify({
        search: search.trim(),
        filters: Object.fromEntries(Object.entries(filters).filter(([, v]) => v.trim() !== '')),
        sort,
        conditions: conditions.filter(isComplete),
        logic,
    } satisfies Omit<DataTableQuery, 'page' | 'pageSize'>);
    const page = seite.kriterien === kriterien ? seite.page : 1;
    const seiten = Math.max(1, Math.ceil((server?.total ?? 0) / pageSize));
    const anfragen = () => server?.onQuery({ ...(JSON.parse(kriterien) as Omit<DataTableQuery, 'page' | 'pageSize'>), page, pageSize });
    const anfrage = useRef(anfragen);
    useEffect(() => {
        anfrage.current = anfragen;
    });
    const getippt = `${search}|${JSON.stringify(filters)}|${JSON.stringify(conditions)}`;
    const zuletztGetippt = useRef(getippt);
    useEffect(() => {
        if (!vomServer) return;
        const warten = zuletztGetippt.current !== getippt;
        zuletztGetippt.current = getippt;
        if (!warten) return anfrage.current();
        const t = window.setTimeout(() => anfrage.current(), 300);
        return () => window.clearTimeout(t);
    }, [vomServer, kriterien, page, pageSize]); // eslint-disable-line react-hooks/exhaustive-deps
    const nochmals = onRetry ?? (server ? anfragen : undefined);
    const fehler = error ? (
        <Alert
            variant="destructive"
            announce
            title={tr('Die Daten konnten nicht geladen werden')}
            action={
                nochmals && (
                    <Button variant="outline" size="sm" onClick={nochmals} disabled={loading}>
                        <RefreshSymbol /> {tr('Nochmals versuchen')}
                    </Button>
                )
            }
        >
            {error}
        </Alert>
    ) : null;
    // Null Treffer: Der Knopf erscheint nur, wenn etwas zurückzusetzen ist (#450)
    const suchtSelbst = search.trim() !== '' && (searchProp === undefined || onSearchChange !== undefined);
    const eingeschraenkt = search.trim() !== '' || Object.values(filters).some((v) => v.trim() !== '') || conditions.some(isComplete) || filtered;
    const ruecksetzbar = suchtSelbst || Object.values(filters).some((v) => v.trim() !== '') || conditions.some(isComplete) || (filtered && onResetFilters !== undefined);
    const huelle = useRef<HTMLDivElement>(null);
    const zuruecksetzen = () => {
        // Der Knopf verschwindet mit der leeren Zeile; das Suchfeld bleibt, sonst die Tabelle selbst
        const ziel = huelle.current?.querySelector<HTMLElement>('input[type="search"]') ?? huelle.current;
        if (ziel === huelle.current) ziel?.setAttribute('tabindex', '-1');
        ziel?.focus();
        setSearch('');
        setFilters({});
        setConditions([]);
        onResetFilters?.();
        setAnsage(tr('Suche und Filter zurückgesetzt'));
    };
    const leer = (
        <>
            {eingeschraenkt ? tr(LEER) : tr('Keine Einträge.')}
            {ruecksetzbar && (
                <div className="mt-3">
                    <Button variant="outline" size="sm" onClick={zuruecksetzen}>
                        {tr('Suche und Filter zurücksetzen')}
                    </Button>
                </div>
            )}
        </>
    );
    const ersteLadung = loading && rows.length === 0;
    const gruppenSpalte = server || groups ? undefined : columns.find((c) => c.key === groupBy);
    const gruppen = useMemo(
        () => (groups ? assignGroups(gefiltert, groups) : gruppenSpalte ? groupRows(gefiltert, gruppenSpalte, sort.find((x) => x.key === gruppenSpalte.key)?.dir) : null),
        [gefiltert, groups, gruppenSpalte, sort, sprache], // eslint-disable-line react-hooks/exhaustive-deps -- Gruppennamen folgen der Sprache
    );
    // Nur melden, wenn sich Zeilen oder Reihenfolge ändern, sonst dreht sich ein Modul im Kreis, das den Wert speichert
    const gemeldet = useRef<T[] | null>(null);
    useEffect(() => {
        if (!onVisibleRowsChange) return;
        const neu = gruppen ? [...new Set(gruppen.flatMap((g) => g.rows))] : gefiltert;
        const alt = gemeldet.current;
        if (alt && alt.length === neu.length && alt.every((x, i) => x === neu[i])) return;
        gemeldet.current = neu;
        onVisibleRowsChange(neu);
    });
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
            if (sortOwn.length === 0 && Object.keys(widths).length === 0 && gruppe === undefined && order.length === 0 && Object.keys(pins).length === 0) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, JSON.stringify({ widths, sort: sortOwn, group: gruppe, order: order.length ? order : undefined, pins: Object.keys(pins).length ? pins : undefined }));
        } catch {
            /* ohne Speicher */
        }
    }, [storageKey, sortOwn, widths, groupBy, defaultGroupBy, order, pins]);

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
            setConditions([]);
            setOrder([]);
            setPins({});
            return;
        }
        setVisible(v.columns ?? columns.map((c) => c.key));
        setSort(v.sort ?? []);
        setFilters(v.filters ?? {});
        setConditions(v.conditions ?? []);
        setLogic(v.logic ?? 'and');
        setOrder(v.order ?? []);
        setPins(v.pins ?? {});
        if (v.group !== undefined) gruppierenNach(v.group);
    };

    const ansichtSpeichern = (label: string) => {
        const alt = views.find((v) => v.own && v.label === label);
        const neu: DataView = {
            id: alt?.id ?? `eigen-${Date.now().toString(36)}`,
            label,
            own: true,
            columns: visible,
            sort,
            filters,
            conditions: conditions.filter(isComplete),
            logic,
            order,
            pins,
            group: groupKeys.length > 0 ? groupBy : undefined,
        };
        onViewsChange?.(alt ? views.map((v) => (v.id === alt.id ? neu : v)) : [...views, neu]);
        setView(neu.id);
        setAnsage(tr('Ansicht «{0}» gespeichert', label));
    };
    const ansichtLoeschen = (id: string) => {
        onViewsChange?.(views.filter((v) => v.id !== id));
        if (view === id) applyView('');
    };

    /** Verschiebt eine Spalte vor oder hinter eine andere sichtbare Spalte im selben Bereich (stehend links, frei, stehend rechts). */
    const spalteSetzen = (key: string, ziel: string, nach: boolean) => {
        const von = cols.find((c) => c.key === key);
        const zu = cols.find((c) => c.key === ziel);
        if (!von || !zu || key === ziel || von.pin !== zu.pin) return;
        const liste = geordnet.map((c) => c.key as string).filter((k) => k !== key);
        liste.splice(liste.indexOf(ziel) + (nach ? 1 : 0), 0, key);
        setOrder(liste);
        const nr = cols.map((c) => c.key).filter((k) => k !== key).indexOf(ziel) + (nach ? 2 : 1);
        setAnsage(tr('Spalte {0} an Stelle {1} von {2}', von.label, nr, cols.length));
    };
    const nachbar = (key: string, schritt: -1 | 1) => {
        const i = cols.findIndex((c) => c.key === key);
        const n = cols[i + schritt];
        return i >= 0 && n && n.pin === cols[i]!.pin ? n.key : undefined;
    };
    const spalteSchieben = (key: string, schritt: -1 | 1) => {
        const ziel = nachbar(key, schritt);
        if (ziel) spalteSetzen(key, ziel, schritt === 1);
    };
    const fixieren = (key: string, pin: 'left' | 'right' | null) => {
        setPins({ ...pins, [key]: pin });
        setAnsage(tr('Spalte {0} {1}', columns.find((c) => c.key === key)?.label ?? '', pin ? 'fixiert' : tr('gelöst')));
    };

    const focusCell = (r: number, c: number) => {
        const rr = Math.max(0, Math.min(r, shown.length - 1));
        const cc = Math.max(0, Math.min(c, cols.length - 1));
        setActive({ r: rr, c: cc });
        setEnde(null);
        if (rr >= grenze) setGrenze(rr + ERSTE_ZEILEN);
        window.setTimeout(() => tableRef.current?.querySelector<HTMLElement>(`[data-cell="${rr}-${cc}"]`)?.focus(), 0);
    };

    const bereichVon = ende ?? active;
    const auswahl = { r0: Math.min(active.r, bereichVon.r), r1: Math.min(shown.length - 1, Math.max(active.r, bereichVon.r)), c0: Math.min(active.c, bereichVon.c), c1: Math.min(cols.length - 1, Math.max(active.c, bereichVon.c)) };
    const imBereich = (r: number, c: number) => ende !== null && r >= auswahl.r0 && r <= auswahl.r1 && c >= auswahl.c0 && c <= auswahl.c1;
    const bereichBis = (r: number, c: number) => {
        const ziel = { r: Math.max(0, Math.min(r, shown.length - 1)), c: Math.max(0, Math.min(c, cols.length - 1)) };
        setEnde(ziel);
        if (ziel.r >= grenze) setGrenze(ziel.r + ERSTE_ZEILEN);
        setAnsage('');
        window.setTimeout(() => tableRef.current?.querySelector<HTMLElement>(`[data-cell="${ziel.r}-${ziel.c}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }), 0);
    };
    // Andere Zeilen oder Spalten: der alte Bereich träfe andere Zellen
    useEffect(() => setEnde(null), [search, filters, conditions, logic, sort, groupBy, order, pins, visible]);

    const darf = (col: DataColumn<T>) => editable && col.editable !== false && !col.action;

    /** Einziger Weg, Zeilen zu ändern: ein Schritt für Rückgängig, auch bei vielen Zellen. */
    const anwenden = (changes: Change[], added: T[] = []) => {
        if (!onRowsChange || (changes.length === 0 && added.length === 0)) return;
        setUndo((u) => [...u.slice(-49), { changes, added }]);
        setRedo([]);
        onRowsChange([...mitWerten(rows, changes, 'after'), ...added]);
    };
    const mitWerten = (liste: T[], changes: Change[], welcher: 'before' | 'after') => {
        const je = new Map<string, Record<string, unknown>>();
        for (const x of changes) je.set(x.id, { ...je.get(x.id), [x.key]: x[welcher] });
        return liste.map((x) => (je.has(x.id) ? { ...x, ...je.get(x.id) } : x));
    };
    const aenderung = (row: T, col: DataColumn<T>, after: unknown): Change[] => {
        const before = row[col.key];
        return after === before || plainText(after) === plainText(before) ? [] : [{ id: row.id, key: col.key, before, after }];
    };

    const commit = (r: number, c: number, raw: string) => {
        const row = shown[r];
        const col = cols[c];
        if (!row || !col || !onRowsChange) return;
        const after = col.type === 'date' || col.type === 'multi' ? parseCell(raw, col) : coerce(raw, col.type);
        if (after === undefined) return setAnsage(tr('«{0}» passt nicht in {1} und wurde nicht übernommen', raw, col.label));
        setAnsage('');
        anwenden(aenderung(row, col, after));
    };

    const leeren = () => {
        const changes: Change[] = [];
        for (let r = auswahl.r0; r <= auswahl.r1; r++) for (let c = auswahl.c0; c <= auswahl.c1; c++) if (darf(cols[c]!)) changes.push(...aenderung(shown[r]!, cols[c]!, cols[c]!.type === 'date' || cols[c]!.type === 'multi' ? parseCell('', cols[c]!) : coerce('', cols[c]!.type)));
        anwenden(changes);
    };

    const bereichText = () => toTsv(shown.slice(auswahl.r0, auswahl.r1 + 1).map((row) => cols.slice(auswahl.c0, auswahl.c1 + 1).map((col) => (col.action ? '' : plainText(wert(row, col), col.type)))));

    /** Setzt Text aus der Zwischenablage ab der oberen linken Ecke ein; passt er mehrfach in den Bereich, füllt er ihn aus. */
    const einfuegen = (text: string) => {
        const quelle = parseTsv(text);
        const hoehe = quelle.length;
        const breit = Math.max(...quelle.map((z) => z.length));
        const zeilen = auswahl.r1 - auswahl.r0 + 1;
        const spalten = auswahl.c1 - auswahl.c0 + 1;
        const h = zeilen % hoehe === 0 ? zeilen : hoehe;
        const b = spalten % breit === 0 ? spalten : breit;
        const changes: Change[] = [];
        const neue: T[] = [];
        let falsch = 0;
        let gesperrt = 0;
        for (let i = 0; i < h; i++) {
            let row: T | undefined = shown[auswahl.r0 + i];
            const neu = !row && createRow ? createRow() : undefined;
            if (neu) neue.push(neu);
            row ??= neu;
            for (let j = 0; j < b; j++) {
                const col = cols[auswahl.c0 + j];
                const roh = quelle[i % hoehe]![j % breit];
                if (roh === undefined) continue;
                if (!row || !col || !darf(col)) {
                    gesperrt++;
                    continue;
                }
                const after = parseCell(roh, col);
                if (after === undefined) falsch++;
                else if (neu) (neu as Record<string, unknown>)[col.key] = after;
                else changes.push(...aenderung(row, col, after));
            }
        }
        anwenden(changes, neue);
        if (h > 1 || b > 1) setEnde({ r: Math.min(shown.length - 1, auswahl.r0 + h - 1), c: Math.min(cols.length - 1, auswahl.c0 + b - 1) });
        if (active.r !== auswahl.r0 || active.c !== auswahl.c0) setActive({ r: auswahl.r0, c: auswahl.c0 });
        setAnsage(
            [tr('{0} {1} eingefügt', h * b - falsch - gesperrt, h * b - falsch - gesperrt === 1 ? tr('Wert') : tr('Werte')), falsch > 0 && tr('{0} {1} nicht zur Spalte', falsch, falsch === 1 ? tr('passt') : tr('passen')), gesperrt > 0 && tr('{0} ohne bearbeitbare Zelle', gesperrt)].filter(Boolean).join(', '),
        );
    };

    /** Nur wenn eine Zelle den Fokus hat; in Feldern und bei markiertem Text gilt der Browser */
    const zelleHatFokus = (ziel: EventTarget | null) => editable && !editing && ziel instanceof HTMLElement && ziel.dataset.cell !== undefined;
    type Ablage = { target: EventTarget | null; clipboardData: DataTransfer | null; preventDefault: () => void };
    const kopieren = (e: Ablage, ziel = e.target) => {
        if (!zelleHatFokus(ziel) || !e.clipboardData) return;
        e.preventDefault();
        e.clipboardData.setData('text/plain', bereichText());
        setAnsage(tr('Kopiert'));
    };
    const eingefuegt = (e: Ablage, ziel = e.target) => {
        if (!zelleHatFokus(ziel) || !e.clipboardData) return;
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        if (text) einfuegen(text);
    };
    // Firefox meldet Kopieren und Einfügen nicht an der Zelle mit dem Fokus, sondern am `body` (#398)
    const ablage = useRef({ kopieren, eingefuegt });
    useEffect(() => {
        ablage.current = { kopieren, eingefuegt };
    });
    useEffect(() => {
        if (!editable) return;
        const amBody = (e: globalThis.ClipboardEvent) => {
            const zelle = document.activeElement;
            if (e.target !== document.body || !tableRef.current?.contains(zelle) || !(window.getSelection()?.isCollapsed ?? true)) return;
            if (e.type === 'copy') ablage.current.kopieren(e, zelle);
            else ablage.current.eingefuegt(e, zelle);
        };
        document.addEventListener('copy', amBody);
        document.addEventListener('paste', amBody);
        return () => {
            document.removeEventListener('copy', amBody);
            document.removeEventListener('paste', amBody);
        };
    }, [editable]);

    const nachUnten = () => {
        const changes: Change[] = [];
        for (let c = auswahl.c0; c <= auswahl.c1; c++) if (darf(cols[c]!)) for (let r = auswahl.r0 + 1; r <= auswahl.r1; r++) changes.push(...aenderung(shown[r]!, cols[c]!, shown[auswahl.r0]![cols[c]!.key]));
        anwenden(changes);
    };

    const doUndo = () => {
        const last = undo[undo.length - 1];
        if (!last || !onRowsChange) return;
        setUndo(undo.slice(0, -1));
        setRedo([...redo, last]);
        const weg = new Set(last.added.map((x) => x.id));
        onRowsChange(mitWerten(rows, last.changes, 'before').filter((x) => !weg.has(x.id)));
    };
    const doRedo = () => {
        const next = redo[redo.length - 1];
        if (!next || !onRowsChange) return;
        setRedo(redo.slice(0, -1));
        setUndo([...undo, next]);
        onRowsChange([...mitWerten(rows, next.changes, 'after'), ...next.added]);
    };

    const neueZeile = () => {
        if (!createRow) return;
        const row = createRow();
        neueId.current = row.id;
        // sonst wäre die leere Zeile gleich wieder weggefiltert
        setSearch('');
        setFilters({});
        setConditions([]);
        anwenden([], [row]);
        setAnsage(tr('Neue Zeile angefügt'));
    };
    useEffect(() => {
        const r = neueId.current ? shown.findIndex((x) => x.id === neueId.current) : -1;
        if (r < 0) return;
        neueId.current = null;
        focusCell(r, Math.max(0, cols.findIndex((c) => darf(c))));
    }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps

    const zellText = (r: number, c: number) => plainText(shown[r]?.[cols[c]!.key], cols[c]!.type);

    // Kontextmenü: Einträge zur Zelle bzw. Spalte, auf die gezeigt wurde. Alles gibt es auch per Taste oder Knopf.
    const mitMenue = editable || reorderable || rowMenu !== undefined;
    const menueEintraege = (): MenuItem[] => {
        if (!menueZiel) return [];
        if ('spalte' in menueZiel) {
            const key = menueZiel.spalte;
            const col = cols.find((c) => c.key === key);
            if (!col) return [];
            return [
                ...(col.action
                    ? []
                    : [
                          { id: 'auf', label: tr('Aufsteigend sortieren'), icon: <ArrowUpSymbol />, onSelect: () => setSort([{ key, dir: 'asc' }]) },
                          { id: 'ab', label: tr('Absteigend sortieren'), icon: <ArrowDownSymbol />, onSelect: () => setSort([{ key, dir: 'desc' }]) },
                      ]),
                { id: 'links', label: tr('Nach links verschieben'), shortcut: 'Alt+←', separatorBefore: !col.action, disabled: !nachbar(key, -1), onSelect: () => spalteSchieben(key, -1) },
                { id: 'rechts', label: tr('Nach rechts verschieben'), shortcut: 'Alt+→', disabled: !nachbar(key, 1), onSelect: () => spalteSchieben(key, 1) },
                ...(col.pin ? [{ id: 'loesen', label: tr('Fixierung lösen'), icon: <PinSymbol />, onSelect: () => fixieren(key, null) }] : [
                    { id: 'fix-links', label: tr('Links fixieren'), icon: <PinSymbol />, onSelect: () => fixieren(key, 'left') },
                    { id: 'fix-rechts', label: tr('Rechts fixieren'), onSelect: () => fixieren(key, 'right') },
                ]),
                { id: 'aus', label: tr('Spalte ausblenden'), icon: <EyeOffSymbol />, separatorBefore: true, disabled: visible.length === 1, onSelect: () => setVisible(visible.filter((k) => k !== key)) },
            ];
        }
        const { r, c } = menueZiel;
        const row = shown[r];
        const col = cols[c];
        if (!row || !col) return [];
        const eigene = rowMenu?.(row) ?? [];
        const v = wert(row, col);
        return [
            ...(editable
                ? [
                      {
                          id: 'kopieren',
                          label: tr('Kopieren'),
                          icon: <CopySymbol />,
                          shortcut: 'Ctrl+C',
                          onSelect: () => void navigator.clipboard?.writeText(bereichText()).then(() => setAnsage(tr('Kopiert'))).catch(() => setAnsage(tr('Kopieren mit Ctrl+C'))),
                      },
                      {
                          id: 'einfuegen',
                          label: tr('Einfügen'),
                          shortcut: 'Ctrl+V',
                          disabled: !darf(col),
                          // Der Browser fragt nach oder lehnt ab; die Taste geht immer
                          onSelect: () => void (navigator.clipboard?.readText?.() ?? Promise.reject(new Error())).then(einfuegen).catch(() => setAnsage(tr('Der Browser erlaubt das hier nicht. Einfügen mit Ctrl+V.'))),
                      },
                      { id: 'leeren', label: tr('Leeren'), shortcut: tr('Entf'), disabled: !darf(col), onSelect: leeren },
                  ]
                : []),
            ...(filterBuilder && !col.action && !Array.isArray(v) && plainText(v) !== ''
                ? [{ id: 'filtern', label: tr('Nach «{0}» filtern', cellText(v, col.type)), icon: <ListFilterSymbol />, separatorBefore: editable, onSelect: () => setConditions([...conditions, { key: col.key, op: 'equals', value: String(v) }]) }]
                : []),
            ...(createRow ? [{ id: 'neu', label: tr('Neue Zeile'), icon: <PlusSymbol />, separatorBefore: true, onSelect: neueZeile }] : []),
            ...eigene.map((e, i) => (i === 0 && editable ? { ...e, separatorBefore: true } : e)),
        ];
    };

    const onCellKey = (e: KeyboardEvent<HTMLTableCellElement>, r: number, c: number) => {
        // Tasten in Links und Knöpfen der Zelle gehören diesen
        if (e.target !== e.currentTarget) return;
        const col = cols[c]!;
        const canEdit = darf(col);
        if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') return setMenueZiel({ r, c });
        const taste = (e.ctrlKey || e.metaKey) && !e.altKey ? e.key.toLowerCase() : '';
        const befehl = { z: e.shiftKey ? doRedo : doUndo, y: doRedo, d: nachUnten, a: () => (setActive({ r: 0, c: 0 }), setEnde({ r: shown.length - 1, c: cols.length - 1 }), setAnsage(''), window.setTimeout(() => tableRef.current?.querySelector<HTMLElement>('[data-cell="0-0"]')?.focus({ preventScroll: true }))) }[taste];
        if (befehl) {
            e.preventDefault();
            befehl();
            return;
        }
        if (e.shiftKey && e.key.startsWith('Arrow')) {
            e.preventDefault();
            const von = ende ?? active;
            bereichBis(von.r + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0), von.c + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0));
            return;
        }
        switch (e.key) {
            case 'Escape': if (ende) { e.preventDefault(); setEnde(null); setAnsage(''); } return;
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
                    setEnde(null);
                    setEditing({ value: zellText(r, c) });
                }
                return;
            case 'Delete':
            case 'Backspace':
                e.preventDefault();
                leeren();
                return;
        }
        if (canEdit && col.type !== 'select' && col.type !== 'multi' && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            setEnde(null);
            setEditing({ value: e.key });
        }
    };

    const onEditorKey = (e: KeyboardEvent<HTMLElement>, r: number, c: number, value = (e.currentTarget as HTMLInputElement).value) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            setEditing(null);
            focusCell(r, c);
        } else if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            commit(r, c, value);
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
                            aria-label={tr('Zeile {0} auswählen', cellText(wert(row, cols[0]!), cols[0]!.type))}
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
                            aria-selected={ende ? imBereich(r, c) : undefined}
                            onClick={(e) => editable && !e.shiftKey && !isActive && setActive({ r, c })}
                            onDoubleClick={() => darf(col) && !isEditing && setEditing({ value: zellText(r, c) })}
                            onMouseDown={(e) => editable && e.shiftKey && !isEditing && e.preventDefault()}
                            onPointerDown={(e) => {
                                if (!editable || isEditing || e.button !== 0 || e.pointerType === 'touch' || (e.target as HTMLElement).closest('a, button, input, select, label')) return;
                                if (e.shiftKey) {
                                    bereichBis(r, c);
                                    tableRef.current?.querySelector<HTMLElement>(`[data-cell="${active.r}-${active.c}"]`)?.focus({ preventScroll: true });
                                    return;
                                }
                                setActive({ r, c });
                                setEnde(null);
                                zieht.current = true;
                                window.addEventListener('pointerup', () => (zieht.current = false), { once: true });
                            }}
                            onPointerEnter={() => zieht.current && (ende !== null || r !== active.r || c !== active.c) && bereichBis(r, c)}
                            onContextMenu={(e) => {
                                if (!hatMenue(e.target)) return;
                                setMenueZiel({ r, c });
                                if (!imBereich(r, c)) {
                                    setActive({ r, c });
                                    setEnde(null);
                                }
                            }}
                            onKeyDown={editable && !isEditing ? (e) => onCellKey(e, r, c) : undefined}
                            className={cn('h-9 px-2', col.wrap ? 'min-w-40 py-1.5 wrap-anywhere whitespace-normal' : 'whitespace-nowrap', col.type === 'number' && 'text-right tabular-nums', editable && 'select-none focus:outline-2 focus:-outline-offset-2 focus:outline-ring', isEditing && 'p-0', fest.className, imBereich(r, c) ? AUSGEWAEHLT : col.pin && (isSel ? AUSGEWAEHLT : 'bg-background'))}
                            style={fest.style}
                            title={!col.cell && !col.wrap && eigeneBreite(col) > 0 ? cellText(v, col.type) || undefined : undefined}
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
                                ) : col.type === 'date' || col.type === 'multi' ? (
                                    (() => {
                                        const editor = {
                                            label: col.label,
                                            initial: editing!.value,
                                            onKey: (e: KeyboardEvent<HTMLElement>, value: string) => onEditorKey(e, r, c, value),
                                            onCommit: (value: string, stay?: boolean) => {
                                                commit(r, c, value);
                                                setEditing(null);
                                                if (stay) focusCell(r, c);
                                            },
                                        };
                                        return col.type === 'date' ? <DateEditor {...editor} /> : <MultiEditor {...editor} options={col.options ?? []} />;
                                    })()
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
        c.type === 'select' || c.type === 'multi' ? (
            <select aria-label={tr('Filter {0}', c.label)} value={filters[c.key] ?? ''} onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })} className={cn('w-full', FELD, klassen)}>
                <option value="">{tr('Alle')}</option>
                {c.options?.map((o) => (
                    <option key={o}>{o}</option>
                ))}
            </select>
        ) : (
            <input
                aria-label={tr('Filter {0}', c.label)}
                size={1}
                value={filters[c.key] ?? ''}
                onChange={(e) => setFilters({ ...filters, [c.key]: e.target.value })}
                placeholder={c.type === 'number' ? 'z. B. >5' : c.type === 'date' ? 'z. B. 03.2027' : tr('Filter')}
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
                {g.rows.length} {g.rows.length === 1 ? tr('Zeile') : tr('Zeilen')}
            </span>
        </button>
    );

    const alleWaehlen = () => setSelected(allShownSelected ? selected.filter((id) => !shown.some((r) => r.id === id)) : Array.from(new Set([...selected, ...shown.map((r) => r.id)])));
    const alleKasten = (
        <input
            type="checkbox"
            aria-label={tr('Alle sichtbaren Zeilen auswählen')}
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
        if (col.colors && Array.isArray(v))
            return (
                <span className="inline-flex gap-1">
                    {v.map((x: string) => (
                        <ValueBadge key={x} color={col.colors![x] ?? 'slate'}>
                            {x}
                        </ValueBadge>
                    ))}
                </span>
            );
        return col.colors && typeof v === 'string' && v ? <ValueBadge color={col.colors[v] ?? 'slate'}>{v}</ValueBadge> : cellText(v, col.type);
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
                            aria-label={tr('Zeile {0} auswählen', titelSpalte ? cellText(wert(row, titelSpalte), titelSpalte.type) : row.id)}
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
        <div ref={stapel} className={cn('grid gap-3', scroll === 'area' && !handy && 'max-h-[32rem] overflow-y-auto p-0.5 [scrollbar-width:thin]')} role="region" aria-label={caption} aria-busy={loading || undefined} tabIndex={scroll === 'area' && !handy ? 0 : -1}>
            {selectable && shown.length > 0 && (
                <label className="flex min-h-6 w-fit items-center gap-2 text-sm">
                    {alleKasten}
                    {tr('Alle auswählen')}
                </label>
            )}
            {ersteLadung &&
                Array.from({ length: 3 }, (_, i) => (
                    <div key={i} aria-hidden="true" data-edx="tabellen" data-slot="table-loading" className="grid gap-2 rounded-md border border-border p-4">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                ))}
            {gefiltert.length === 0 && !loading && !error && (
                <div data-edx="tabellen" data-slot="table-empty" className="rounded-md border border-border p-6 text-center text-sm text-muted-foreground">
                    {leer}
                </div>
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
                    {tx('Weitere {0} von {1} anzeigen', Math.min(rest, HANDY_SCHRITT), rest)}
                </Button>
            )}
        </div>
    );

    const suche = searchable && (
        <label className={cn('relative flex-1', handy ? 'min-w-0' : 'min-w-40 max-w-xs')}>
            <span className="sr-only">{tr('In der Tabelle suchen')}</span>
            <SearchSymbol className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr('Suchen …')} className={cn('h-9 w-full pr-3 pl-8 text-sm focus-visible:outline-offset-1', FELD)} />
        </label>
    );
    const ansichtWahl = (
        <select aria-label={tr('Ansicht')} value={view} onChange={(e) => applyView(e.target.value)} className={cn('h-9 px-2 text-sm', FELD, handy && 'w-full')}>
            <option value="">{tr('Vorgabe')}</option>
            {views.map((v) => (
                <option key={v.id} value={v.id}>
                    {v.label}
                </option>
            ))}
        </select>
    );
    const gruppenWahl = (
        <select aria-label={tr('Gruppieren')} value={groupBy} onChange={(e) => gruppierenNach(e.target.value)} className={cn('h-9 px-2 text-sm', FELD, handy ? 'w-full' : 'max-w-40')}>
            <option value="">{tr('Ohne')}</option>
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
                <legend className="mb-1 text-sm font-medium">{darstellung === 'table' ? tr('Sichtbare Spalten') : tr('Sichtbare Felder')}</legend>
                {(reorderable ? [...cols, ...geordnet.filter((c) => !visible.includes(c.key))] : columns).map((c) => {
                    const an = visible.includes(c.key);
                    const kasten = (
                        <Checkbox
                            key={c.key}
                            label={c.label}
                            checked={an}
                            disabled={visible.length === 1 && an}
                            onChange={(e) => setVisible(e.target.checked ? columns.map((x) => x.key).filter((k) => k === c.key || visible.includes(k)) : visible.filter((k) => k !== c.key))}
                        />
                    );
                    if (!reorderable) return kasten;
                    return (
                        <div key={c.key} className="flex items-center justify-between gap-2">
                            {kasten}
                            {an && (
                                <span className="flex shrink-0">
                                    <IconButton label={tr('{0} nach vorne', c.label)} icon={<ArrowUpSymbol />} size="icon-sm" disabled={!nachbar(c.key, -1)} onClick={() => spalteSchieben(c.key, -1)} />
                                    <IconButton label={tr('{0} nach hinten', c.label)} icon={<ArrowDownSymbol />} size="icon-sm" disabled={!nachbar(c.key, 1)} onClick={() => spalteSchieben(c.key, 1)} />
                                    {darstellung === 'table' && <IconButton label={tr('{0} fixieren', c.label)} icon={<PinSymbol />} size="icon-sm" pressed={Boolean(c.pin)} onClick={() => fixieren(c.key, c.pin ? null : 'left')} />}
                                </span>
                            )}
                        </div>
                    );
                })}
            </fieldset>
            {resizable && darstellung === 'table' && !handy && (
                <Button variant="ghost" size="sm" className="mt-2" disabled={Object.keys(widths).length === 0} onClick={() => setWidths({})}>
                    {tr('Breiten zurücksetzen')}
                </Button>
            )}
            {reorderable && (
                <Button variant="ghost" size="sm" className="mt-2" disabled={order.length === 0 && Object.keys(pins).length === 0} onClick={() => (setOrder([]), setPins({}))}>
                    {tr('Reihenfolge zurücksetzen')}
                </Button>
            )}
        </>
    );
    const exportKnopf = exportable && (
        <Button variant="outline" size="sm" onClick={exportCsv} title={tr('Als CSV exportieren')}>
            <DownloadSymbol /> <span className={BESCHRIFTUNG}>{tr('Export')}</span>
        </Button>
    );
    const rueckgaengigKnopf = editable && (
        <Button variant="ghost" size="sm" onClick={doUndo} disabled={undo.length === 0} aria-keyshortcuts="Control+Z" title={tr('Rückgängig')}>
            <UndoSymbol /> <span className={BESCHRIFTUNG}>{tr('Rückgängig')}</span>
        </Button>
    );
    const wiederholenKnopf = editable && <IconButton label={tr('Wiederholen')} icon={<RedoSymbol />} size="icon-sm" onClick={doRedo} disabled={redo.length === 0} aria-keyshortcuts="Control+Y" />;
    const neuKnopf = createRow && editable && (
        <Button variant="outline" size="sm" onClick={neueZeile} title={tr('Neue Zeile')}>
            <PlusSymbol /> <span className={BESCHRIFTUNG}>{tr('Neue Zeile')}</span>
        </Button>
    );
    const bedingungen = filterBuilder && (
        <FilterBuilder
            columns={columns.filter((c) => !c.action)}
            conditions={conditions}
            logic={logic}
            onChange={(c, l) => {
                setConditions(c);
                setLogic(l);
            }}
        />
    );
    const gesetzt = conditions.filter(isComplete).length;
    const ansichtenVerwalten = onViewsChange && <ViewManager views={views} onSave={ansichtSpeichern} onDelete={ansichtLoeschen} />;
    const anzahl = (
        <p className={cn('text-xs whitespace-nowrap text-muted-foreground tabular-nums', !handy && 'ml-auto')} aria-live="polite">
            {loading
                ? tr('Wird geladen …')
                : server
                  ? tr('{0} Zeilen', server.total)
                  : error && rows.length === 0
                    ? ''
                    : gefiltert.length === rows.length
                      ? tr('{0} Zeilen', rows.length)
                      : tr('{0} von {1} Zeilen', gefiltert.length, rows.length)}
            {selectable && selected.length > 0 && tr(', {0} ausgewählt', selected.length)}
        </p>
    );

    // Ohne Spaltenköpfe (Karten, Liste, Handy) stehen Sortieren und Filter in diesem Bereich
    const sortierbar = columns.filter((c) => !c.action);
    const erste = sort[0];
    const aktiveFilter = columns.filter((c) => (filters[c.key] ?? '').trim() !== '').length + (handy ? conditions.filter(isComplete).length : 0);
    const mitAnzeige = handy || darstellung !== 'table';
    const anzeigeKnopf = mitAnzeige && (
        <Button variant="outline" size={handy ? 'default' : 'sm'} aria-haspopup="dialog" aria-expanded={anzeige} onClick={() => setAnzeige(true)} className={handy ? 'px-3' : undefined}>
            <SlidersSymbol /> {tr('Anzeige')}
            {aktiveFilter > 0 && (
                <span className="tabular-nums">
                    ({aktiveFilter} <span className="sr-only">{tr('Filter aktiv')}</span>)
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
            {handy && views.length > 0 && beschriftet(tr('Ansicht'), ansichtWahl)}
            {handy && ansichtenVerwalten}
            {beschriftet(
                tr('Sortieren'),
                <span className="flex gap-2">
                    <select aria-label={tr('Sortieren nach')} value={erste?.key ?? ''} onChange={(e) => setSort(e.target.value ? [{ key: e.target.value, dir: erste?.dir ?? 'asc' }] : [])} className={cn('h-9 min-w-0 flex-1 px-2 text-sm', FELD)}>
                        <option value="">{tr('Ohne')}</option>
                        {sortierbar.map((c) => (
                            <option key={c.key} value={c.key}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                    <Button variant="outline" disabled={!erste} onClick={() => erste && setSort([{ key: erste.key, dir: erste.dir === 'asc' ? 'desc' : 'asc' }, ...sort.slice(1)])}>
                        {erste?.dir === 'desc' ? <ArrowDownSymbol /> : <ArrowUpSymbol />}
                        {erste?.dir === 'desc' ? tr('Absteigend') : tr('Aufsteigend')}
                    </Button>
                </span>,
            )}
            {handy && groupKeys.length > 0 && beschriftet(tr('Gruppieren'), gruppenWahl)}
            {filterable && <fieldset className="grid gap-3">
                <legend className="mb-1 text-sm font-medium">{tr('Filter')}</legend>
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
                    {tr('Filter leeren')}
                </Button>
            </fieldset>}
            {handy && bedingungen}
            {handy && columnPicker && spaltenWahl}
            {handy && (exportable || editable || toolbar !== undefined) && (
                <div className="flex flex-wrap items-center gap-2">
                    {exportKnopf}
                    {rueckgaengigKnopf}
                    {wiederholenKnopf}
                    {toolbar}
                </div>
            )}
        </div>
    );

    const hatMenue = (ziel: EventTarget): typeof menueZiel => {
        const el = (ziel as HTMLElement).closest<HTMLElement>('[data-cell], th[data-spalte]');
        if (el?.dataset.cell && !editing && (editable || rowMenu)) {
            const [r, c] = el.dataset.cell.split('-').map(Number);
            return { r: r!, c: c! };
        }
        return reorderable && el?.dataset.spalte && el.dataset.spalte !== KASTEN ? { spalte: el.dataset.spalte } : null;
    };
    const rahmenMenue = (tabelle: ReactNode) => (
        <ContextMenu label={menueZiel && 'spalte' in menueZiel ? tr('Aktionen zur Spalte') : tr('Aktionen zur Zelle')} items={menueEintraege()} className="min-w-0">
            {tabelle}
        </ContextMenu>
    );

    return (
        <div ref={huelle} data-edx="tabellen" data-slot="data-table" data-layout={darstellung} data-empty={shown.length === 0 || undefined} className={cn('grid grid-cols-[minmax(0,1fr)] gap-3 outline-none', className)}>
            {handy ? (
                <div className="grid gap-2">
                    <div className="flex items-center gap-2">
                        {suche}
                        {anzeigeKnopf}
                        {neuKnopf}
                    </div>
                    {anzahl}
                </div>
            ) : (
                <div ref={leiste} data-edx="tabellen" data-slot="data-table-toolbar" className="group/leiste flex flex-wrap items-center gap-2">
                    {suche}
                    {toolbarStart}
                    {views.length > 0 && (
                        <span className="flex items-center gap-2 text-sm" title={tr('Ansicht')}>
                            <span aria-hidden="true" className={cn('text-muted-foreground', BESCHRIFTUNG)}>
                                {tr('Ansicht')}
                            </span>
                            {ansichtWahl}
                        </span>
                    )}
                    {ansichtenVerwalten && (
                        <Popover
                            label={tr('Ansicht speichern')}
                            trigger={
                                <Button variant="outline" size="sm" title={tr('Ansicht speichern')}>
                                    <BookmarkPlusSymbol /> <span className={BESCHRIFTUNG}>{tr('Ansicht speichern')}</span>
                                </Button>
                            }
                        >
                            {ansichtenVerwalten}
                        </Popover>
                    )}
                    {bedingungen && (
                        <Popover
                            label={tr('Filter')}
                            className="w-96"
                            trigger={
                                <Button variant="outline" size="sm" title={tr('Filter mit Bedingungen')}>
                                    <ListFilterSymbol /> <span className={BESCHRIFTUNG}>{tr('Filter')}</span>
                                    {gesetzt > 0 && (
                                        <span className="tabular-nums">
                                            ({gesetzt} <span className="sr-only">{tr('aktiv')}</span>)
                                        </span>
                                    )}
                                </Button>
                            }
                        >
                            {bedingungen}
                        </Popover>
                    )}
                    {groupKeys.length > 0 && (
                        <span className="flex items-center gap-2 text-sm" title={tr('Gruppieren')}>
                            <span aria-hidden="true" className={cn('text-muted-foreground', BESCHRIFTUNG)}>
                                {tr('Gruppieren')}
                            </span>
                            <ListCollapseSymbol className="hidden size-4 text-muted-foreground group-data-kompakt/leiste:block" />
                            {gruppenWahl}
                        </span>
                    )}
                    {anzeigeKnopf}
                    {columnPicker && <Popover
                        label={tr('Spalten')}
                        align="end"
                        trigger={
                            <Button variant="outline" size="sm" title={darstellung === 'table' ? tr('Spalten') : tr('Felder')}>
                                <ColumnsSymbol /> <span className={BESCHRIFTUNG}>{darstellung === 'table' ? tr('Spalten') : tr('Felder')}</span>
                            </Button>
                        }
                    >
                        {spaltenWahl}
                    </Popover>}
                    {exportKnopf}
                    {rueckgaengigKnopf}
                    {wiederholenKnopf}
                    {neuKnopf}
                    {toolbar}
                    {anzahl}
                </div>
            )}
            {mitAnzeige && (
                <Sheet open={anzeige} onOpenChange={setAnzeige} title={tr('Anzeige')} side={handy ? 'bottom' : 'right'} size="sm">
                    {anzeigeInhalt}
                </Sheet>
            )}
            {fehler}
            {error && rows.length === 0 ? null : darstellung !== 'table' ? (
                ohneTabelle
            ) : (
                (mitMenue ? rahmenMenue : (x: ReactNode) => x)(
                <div
                    ref={bereich}
                    className={cn('relative rounded-md border border-border [container-type:inline-size] [scrollbar-width:thin]', scroll === 'area' ? 'max-h-[32rem] overflow-auto' : breiter ? 'overflow-x-auto' : 'overflow-x-clip')}
                    role="region"
                    aria-label={caption}
                    tabIndex={-1}
                    // Kontextmenü nur an Zellen und Spaltenköpfen; Filter, Kästchen und Gruppen behalten das Menü des Browsers
                    onContextMenu={(e) => !hatMenue(e.target) && e.stopPropagation()}
                    onPointerDown={(e) => {
                        if (e.pointerType !== 'touch') return;
                        const ziel = hatMenue(e.target);
                        if (!ziel) return e.stopPropagation();
                        setMenueZiel(ziel);
                    }}
                >
                <table ref={tableRef} aria-busy={loading || undefined} role={editable ? 'grid' : undefined} aria-multiselectable={editable || undefined} onCopy={(e) => kopieren(e)} onPaste={(e) => eingefuegt(e)} aria-rowcount={(server?.total ?? Math.max(rows.length, shown.length)) + (handy || !filterable ? 1 : 2)} className={cn('border-collapse text-sm', festeBreiten ? 'w-max' : 'w-full')}>
                    <caption className="sr-only">
                        {caption}
                        {editable && tr('. Zelle mit Pfeiltasten wählen, mit Umschalt einen Bereich; Enter bearbeitet, Esc bricht ab.')}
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
                                        draggable={reorderable && !handy ? true : undefined}
                                        onDragStart={(e) => {
                                            if (!reorderable) return;
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData('text/plain', c.label);
                                            setZug({ key: c.key });
                                        }}
                                        onDragOver={(e) => {
                                            if (!zug || cols.find((x) => x.key === zug.key)?.pin !== c.pin) return;
                                            e.preventDefault();
                                            const b = e.currentTarget.getBoundingClientRect();
                                            const nach = e.clientX > b.left + b.width / 2;
                                            if (zug.ziel !== c.key || zug.nach !== nach) setZug({ ...zug, ziel: c.key, nach });
                                        }}
                                        onDrop={(e) => {
                                            e.preventDefault();
                                            if (zug) spalteSetzen(zug.key, c.key, Boolean(zug.nach));
                                            setZug(null);
                                        }}
                                        onDragEnd={() => setZug(null)}
                                        onContextMenu={() => setMenueZiel({ spalte: c.key })}
                                        onKeyDown={(e) => {
                                            if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
                                                if (reorderable) setMenueZiel({ spalte: c.key });
                                                else e.stopPropagation();
                                            } else if (reorderable && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                                                e.preventDefault();
                                                spalteSchieben(c.key, e.key === 'ArrowLeft' ? -1 : 1);
                                            }
                                        }}
                                        aria-sort={c.action ? undefined : rule ? SORT_ARIA[rule.dir] : 'none'}
                                        style={fest.style}
                                        className={cn('h-10 px-2 font-medium whitespace-nowrap', c.type === 'number' ? 'text-right' : 'text-left', resizable && !c.pin && 'relative', c.pin && 'z-(--layer-raised) bg-background', fest.className, zug?.key === c.key && 'opacity-50', zug?.ziel === c.key && zug.key !== c.key && (zug.nach ? 'border-r-2 border-r-ring' : 'border-l-2 border-l-ring'))}
                                    >
                                        {c.action ? c.label : <button
                                            type="button"
                                            onClick={(e: MouseEvent) => setSort(nextSort(sort, c.key, e.shiftKey))}
                                            title={tr('Klick sortiert, Umschalt+Klick fügt eine Stufe hinzu{0}', reorderable ? tr(', Alt+Pfeil verschiebt die Spalte') : '')}
                                            aria-keyshortcuts={reorderable ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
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
                                                aria-label={tr('Breite der Spalte {0}', c.label)}
                                                aria-valuemin={COLUMN_WIDTH.min}
                                                aria-valuemax={COLUMN_WIDTH.max}
                                                aria-valuenow={breite(widths[c.key] || masse[c.key] || COLUMN_WIDTH.min)}
                                                aria-valuetext={tr('{0} Pixel', widths[c.key] || masse[c.key] || COLUMN_WIDTH.min)}
                                                tabIndex={0}
                                                draggable={reorderable || undefined}
                                                onDragStart={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                }}
                                                title={tr('Ziehen oder Pfeiltasten ändern die Breite, Doppelklick oder Enter passt an den Inhalt an')}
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
                        {!handy && filterable && (
                            <tr>
                                {selectable && <td className={linksFest ? 'sticky left-0 bg-background' : undefined} />}
                                {cols.map((c, i) => (
                                    <td key={c.key} style={stand(c, i).style} className={cn('px-2 pb-2', c.pin && 'bg-background', stand(c, i).className)}>
                                        {c.action ? null : filterFeld(c, cn('h-8 px-1.5 text-xs font-normal', eigeneBreite(c) > 0 ? 'min-w-0' : c.type === 'select' || c.type === 'multi' ? 'min-w-24' : 'min-w-20'))}
                                    </td>
                                ))}
                            </tr>
                        )}
                    </thead>
                    <tbody>
                        {ersteLadung &&
                            Array.from({ length: 5 }, (_, i) => (
                                <tr key={i} aria-hidden="true" data-edx="tabellen" data-slot="table-loading" className="border-t border-border">
                                    {selectable && <td className="px-2" />}
                                    {cols.map((c) => (
                                        <td key={c.key} className="h-9 px-2">
                                            <Skeleton className="h-4 w-full max-w-32" />
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        {gefiltert.length === 0 && !loading && !error && (
                            <tr data-edx="tabellen" data-slot="table-empty">
                                <td colSpan={cols.length + (selectable ? 1 : 0)} className="p-0">
                                    {/* so breit wie der sichtbare Bereich, damit der Hinweis nie daneben steht */}
                                    <div className="sticky left-0 w-[100cqw] max-w-full p-6 text-center text-muted-foreground">{leer}</div>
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
                </div>,
                )
            )}
            {server && <Pagination page={Math.min(page, seiten)} pageCount={seiten} onPageChange={(p) => setSeite({ kriterien, page: p })} label={tr('Seiten: {0}', caption)} />}
            {mitMenue && (
                <p role="status" className={meldung ? 'text-xs text-muted-foreground' : 'sr-only'}>
                    {meldung}
                </p>
            )}
        </div>
    );
}
