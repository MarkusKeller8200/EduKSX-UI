import { parseCsvRows } from '../components/column-mapping';
import { texts } from './i18n';

/*
 * Adressen aus einer Datei lesen (#293, EduKSX-Architektur KONZEPT-IDENT SL2). Alles geschieht im Browser: Heraus kommen nur
 * Adressen, andere Spalten und die Datei selbst gehen nirgends hin. Nicht Teil der Schnittstelle.
 */

export const ADDRESS_LIST_LABELS = texts({
    listFile: 'Liste hierher ziehen oder auswählen',
    listFileHint: 'Eine Spalte mit E-Mail-Adressen genügt. In Excel: «Speichern unter», dann CSV wählen.',
    listFileTypes: 'CSV oder Text',
    listFileMissing: 'Eine Datei mit Adressen wählen.',
    listPrivacy: 'Die Datei bleibt auf diesem Gerät. An Ident gehen nur die Adressen, und erst beim Prüfen.',
    listUnreadable: 'Die Datei lässt sich nicht lesen. Bitte als CSV speichern und nochmals wählen.',
    listNoAddresses: 'In der Datei steht keine gültige E-Mail-Adresse.',
    listTooMany: 'Die Liste hat {n} Adressen, höchstens {max} sind möglich. Bitte aufteilen.',
    listColumn: 'Spalte mit der Adresse',
    listColumnHint: 'Die Datei enthält mehrere Spalten mit Adressen. Bitte die Schuladresse wählen.',
    listColumnName: 'Spalte {n}',
    listAddresses: 'Gültige Adressen',
    listDuplicates: 'Doppelt, zählt nur einmal',
    listInvalid: 'Ungültig, wird ausgelassen',
    listRow: 'Zeile {n}',
    listSameAs: 'wie Zeile {n}',
    listEmptyCell: 'keine Adresse',
});
export type AddressListLabels = typeof ADDRESS_LIST_LABELS;

/** Platzhalter `{name}` in einem Text ersetzen */
export function fill(text: string, values: Record<string, string | number>): string {
    return text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));
}

/** Grobe Prüfung gegen Tippfehler; ob die Adresse gültig ist, entscheidet Ident */
export function looksLikeEmail(value: string): boolean {
    const at = value.indexOf('@');
    return at > 0 && at === value.lastIndexOf('@') && value.indexOf('.', at + 2) > 0 && !value.endsWith('.') && !/[\s;,<>"]/.test(value);
}

/** Schreibweise zum Vergleichen; gesendet wird die Adresse, wie sie in der Datei steht */
export const addressKey = (email: string) => email.trim().toLowerCase();

export type AddressColumn = { index: number; header: string | null };
/** Zeilennummern wie in Excel, ab 1 */
export type AddressRows = { columns: AddressColumn[]; rows: { row: number; cells: string[] }[] };
export type AddressCheck = {
    addresses: string[];
    duplicates: { row: number; value: string; first: number }[];
    invalid: { row: number; value: string }[];
};

/** UTF-8, sonst die Kodierung, in der Excel unter Windows «CSV» speichert */
export function decodeText(bytes: ArrayBuffer): string {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder('windows-1252').decode(bytes);
    }
}

/**
 * Behält nur Spalten, in denen mindestens eine Adresse steht, die mit den meisten zuerst. Die erste Zeile gilt als
 * Überschrift, wenn kein «@» darin steht.
 */
export function readAddressRows(text: string): AddressRows {
    const filled = parseCsvRows(text)
        .map((cells, i) => ({ row: i + 1, cells: cells.map((c) => c.trim()) }))
        .filter(({ cells }) => cells.some((c) => c !== ''));
    const header = filled.length > 0 && !filled[0].cells.some((c) => c.includes('@')) ? filled[0].cells : null;
    const body = header ? filled.slice(1) : filled;
    const counts = new Map<number, number>();
    for (const { cells } of body) cells.forEach((c, i) => looksLikeEmail(c) && counts.set(i, (counts.get(i) ?? 0) + 1));
    const kept = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i]) => i);
    return {
        columns: kept.map((i) => ({ index: i, header: header?.[i] || null })),
        rows: body.map(({ row, cells }) => ({ row, cells: kept.map((i) => cells[i] ?? '') })),
    };
}

/** `column` zählt in `columns`, nicht in der Datei */
export function checkAddresses({ rows }: AddressRows, column: number): AddressCheck {
    const first = new Map<string, number>();
    const result: AddressCheck = { addresses: [], duplicates: [], invalid: [] };
    for (const { row, cells } of rows) {
        const value = cells[column] ?? '';
        if (!looksLikeEmail(value)) {
            result.invalid.push({ row, value });
            continue;
        }
        const key = addressKey(value);
        const seen = first.get(key);
        if (seen !== undefined) {
            result.duplicates.push({ row, value, first: seen });
            continue;
        }
        first.set(key, row);
        result.addresses.push(value);
    }
    return result;
}
