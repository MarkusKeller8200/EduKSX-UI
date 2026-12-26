import type { DataColumn, DataRow } from './data-table';
import { formatDate, parseDate } from './date-picker';
import { texts } from '../lib/i18n';

/*
 * Rechenteil der bearbeitbaren Tabelle (KONZEPT-BAUSTEINE 2.4a, #382): Werte als Text und zurück, Zwischenablage mit Excel
 * und Filter mit Bedingungen. Ohne React, damit Module und Tests ihn einzeln nutzen können.
 */

// ——— Werte ———

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Text zum Kopieren, Bearbeiten und Exportieren: Zahlen ohne Tausendertrennzeichen, Datum TT.MM.JJJJ, Mehrfachauswahl mit «; ». */
export function plainText(value: unknown, type?: DataColumn<never>['type']): string {
    if (value === null || value === undefined) return '';
    if (Array.isArray(value)) return value.join('; ');
    if (type === 'date' && typeof value === 'string' && ISO.test(value)) return formatDate(value);
    return String(value);
}

/** Text in den Wert der Spalte umwandeln; `undefined`, wenn er nicht passt (unbekannte Auswahl, kein Datum, keine Zahl). */
export function parseCell(raw: string, column: Pick<DataColumn<never>, 'type' | 'options'>): unknown {
    const t = raw.trim();
    const suchen = (w: string) => column.options?.find((o) => o.toLocaleLowerCase('de-CH') === w.toLocaleLowerCase('de-CH'));
    switch (column.type) {
        case 'number': {
            if (t === '') return null;
            const n = Number(t.replace(/['’\s]/g, '').replace(',', '.'));
            return Number.isNaN(n) ? undefined : n;
        }
        case 'date':
            return t === '' ? null : (parseDate(t) ?? undefined);
        case 'select':
            return t === '' ? '' : suchen(t);
        case 'multi': {
            const werte = t.split(/[;\n]/).map((w) => w.trim()).filter(Boolean).map(suchen);
            return werte.includes(undefined) ? undefined : (column.options ?? []).filter((o) => werte.includes(o));
        }
        default:
            return raw;
    }
}

// ——— Zwischenablage ———

/** Tabulatorgetrennter Text (Excel, LibreOffice, Google Sheets) in Zeilen und Zellen; beachtet Anführungszeichen. */
export function parseTsv(text: string): string[][] {
    const zeilen: string[][] = [];
    let zeile: string[] = [];
    let zelle = '';
    let zitat = false;
    const t = text.replace(/\r\n?/g, '\n');
    for (let i = 0; i < t.length; i++) {
        const z = t[i]!;
        if (zitat) {
            if (z !== '"') zelle += z;
            else if (t[i + 1] === '"') {
                zelle += '"';
                i++;
            } else zitat = false;
        } else if (z === '"' && zelle === '') zitat = true;
        else if (z === '\t' || z === '\n') {
            zeile.push(zelle);
            zelle = '';
            if (z === '\n') {
                zeilen.push(zeile);
                zeile = [];
            }
        } else zelle += z;
    }
    // Excel endet mit einem Zeilenumbruch, daraus wird keine leere Zeile
    if (zelle !== '' || zeile.length > 0 || zeilen.length === 0) zeilen.push([...zeile, zelle]);
    return zeilen;
}

export function toTsv(zeilen: string[][]): string {
    return zeilen.map((z) => z.map((c) => (/[\t\n"]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join('\t')).join('\n');
}

// ——— Filter mit Bedingungen ———

export type FilterOp = 'contains' | 'starts' | 'ends' | 'equals' | 'not' | 'greater' | 'less' | 'before' | 'after' | 'between' | 'today' | 'thisWeek' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'empty' | 'notEmpty';

export type FilterCondition = { key: string; op: FilterOp; /** Zahl als Text, Datum JJJJ-MM-TT */ value?: string; /** zweiter Wert bei «zwischen» */ value2?: string };
export type FilterLogic = 'and' | 'or';

export const FILTER_OPS: Record<NonNullable<DataColumn<never>['type']>, FilterOp[]> = {
    text: ['contains', 'starts', 'ends', 'equals', 'not', 'empty', 'notEmpty'],
    number: ['equals', 'greater', 'less', 'between', 'empty', 'notEmpty'],
    select: ['equals', 'not', 'empty', 'notEmpty'],
    multi: ['contains', 'not', 'empty', 'notEmpty'],
    date: ['equals', 'before', 'after', 'between', 'today', 'thisWeek', 'thisMonth', 'lastMonth', 'thisYear', 'empty', 'notEmpty'],
};

export const FILTER_OP_LABELS: Record<FilterOp, string> = texts({
    contains: 'enthält',
    starts: 'beginnt mit',
    ends: 'endet mit',
    equals: 'ist',
    not: 'ist nicht',
    greater: 'ist grösser als',
    less: 'ist kleiner als',
    before: 'liegt vor',
    after: 'liegt nach',
    between: 'liegt zwischen',
    today: 'ist heute',
    thisWeek: 'in dieser Woche',
    thisMonth: 'in diesem Monat',
    lastMonth: 'im letzten Monat',
    thisYear: 'in diesem Jahr',
    empty: 'ist leer',
    notEmpty: 'ist nicht leer',
});

const OHNE_WERT: FilterOp[] = ['today', 'thisWeek', 'thisMonth', 'lastMonth', 'thisYear', 'empty', 'notEmpty'];
export const needsValue = (op: FilterOp) => !OHNE_WERT.includes(op);

/** Unvollständige Bedingungen zählen nicht, damit die Tabelle beim Ausfüllen nicht leer wird. */
export const isComplete = (c: FilterCondition) => !needsValue(c.op) || (Boolean(c.value?.trim()) && (c.op !== 'between' || Boolean(c.value2?.trim())));

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Zeitraum einer Bedingung ohne Wert, von und bis eingeschlossen; die Woche beginnt am Montag. */
export function dateRange(op: FilterOp, now = new Date()): [string, string] | null {
    const [j, m, t] = [now.getFullYear(), now.getMonth(), now.getDate()];
    const montag = t - ((now.getDay() + 6) % 7);
    switch (op) {
        case 'today':
            return [iso(now), iso(now)];
        case 'thisWeek':
            return [iso(new Date(j, m, montag)), iso(new Date(j, m, montag + 6))];
        case 'thisMonth':
            return [iso(new Date(j, m, 1)), iso(new Date(j, m + 1, 0))];
        case 'lastMonth':
            return [iso(new Date(j, m - 1, 1)), iso(new Date(j, m, 0))];
        case 'thisYear':
            return [`${j}-01-01`, `${j}-12-31`];
        default:
            return null;
    }
}

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('de-CH').trim();

export function matchesCondition(value: unknown, c: FilterCondition, type: DataColumn<never>['type'] = 'text', now?: Date): boolean {
    const leer = value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
    if (c.op === 'empty') return leer;
    if (c.op === 'notEmpty') return !leer;
    const gleich = () => (Array.isArray(value) ? value.includes(c.value) : norm(plainText(value)) === norm(c.value ?? ''));
    if (c.op === 'not') return !gleich();
    if (leer) return false;
    if (type === 'number') {
        const n = Number(value);
        const a = Number(parseCell(c.value ?? '', { type }));
        const b = Number(parseCell(c.value2 ?? '', { type }));
        if (c.op === 'greater') return n > a;
        if (c.op === 'less') return n < a;
        if (c.op === 'between') return n >= Math.min(a, b) && n <= Math.max(a, b);
        return n === a;
    }
    if (type === 'date') {
        const d = String(value).slice(0, 10);
        const zeitraum = dateRange(c.op, now) ?? (c.op === 'between' ? [c.value!, c.value2!].sort() : null);
        if (zeitraum) return d >= zeitraum[0]! && d <= zeitraum[1]!;
        if (c.op === 'before') return d < c.value!;
        if (c.op === 'after') return d > c.value!;
        return d === c.value;
    }
    if (Array.isArray(value)) return value.includes(c.value);
    const text = norm(plainText(value));
    const f = norm(c.value ?? '');
    if (c.op === 'contains') return text.includes(f);
    if (c.op === 'starts') return text.startsWith(f);
    if (c.op === 'ends') return text.endsWith(f);
    return gleich();
}

/** Zeilen, die alle (`and`) bzw. eine (`or`) der vollständigen Bedingungen erfüllen; auch für ausgeblendete Spalten. */
export function applyConditions<T extends DataRow>(rows: T[], columns: DataColumn<T>[], conditions: FilterCondition[], logic: FilterLogic = 'and', now?: Date): T[] {
    const aktiv = conditions.filter(isComplete).flatMap((c) => {
        const spalte = columns.find((x) => x.key === c.key);
        return spalte ? [{ c, spalte }] : [];
    });
    if (aktiv.length === 0) return rows;
    const passt = (r: T) => ({ c, spalte }: (typeof aktiv)[number]) => matchesCondition(spalte.key in r || !spalte.sortValue ? r[spalte.key] : spalte.sortValue(r), c, spalte.type, now);
    return rows.filter((r) => (logic === 'and' ? aktiv.every(passt(r)) : aktiv.some(passt(r))));
}
