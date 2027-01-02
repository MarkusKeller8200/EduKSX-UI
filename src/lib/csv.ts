/*
 * CSV lesen und schreiben (#503, KONZEPT-BAUSTEINE 2.52a). Alles geschieht im Browser, nichts wird gespeichert oder gesendet.
 * Formelschutz wie `SpreadsheetWriter::safe()` im Core; reine Zahlen bleiben hier Zahlen. Dateien mit Personendaten, die der
 * Server erzeugt, kommen weiterhin aus dem Core.
 */

/** UTF-8, UTF-16 mit Kennung («Unicode-Text» aus Excel), sonst Windows-1252: so speichert Excel unter Windows «CSV». */
export function decodeText(bytes: ArrayBuffer): string {
    const [a, b] = new Uint8Array(bytes);
    if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
    if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(bytes);
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder('windows-1252').decode(bytes);
    }
}

/** Text einer gewählten Datei, auch wenn sie nicht in UTF-8 gespeichert ist. */
export async function readTextFile(file: Blob): Promise<string> {
    return decodeText(await file.arrayBuffer());
}

export function parseCsv(text: string, delimiter?: ';' | ',' | '\t'): string[][] {
    return parseCsvRows(text, delimiter).filter((z) => z.some((f) => f.trim() !== ''));
}

/** Wie `parseCsv`, mit leeren Zeilen: Der Index entspricht der Zeile in Excel. */
export function parseCsvRows(text: string, delimiter?: ';' | ',' | '\t'): string[][] {
    const inhalt = text.replace(/^\uFEFF/, '');
    const ersteZeile = inhalt.split(/\r?\n/, 1)[0] ?? '';
    const trenner = delimiter ?? ([';', '\t', ','] as const).reduce((best, d) => (ersteZeile.split(d).length > ersteZeile.split(best).length ? d : best), ';' as ';' | ',' | '\t');
    const zeilen: string[][] = [];
    let zeile: string[] = [];
    let feld = '';
    let inQuotes = false;
    for (let i = 0; i < inhalt.length; i++) {
        const c = inhalt[i];
        if (inQuotes) {
            if (c === '"' && inhalt[i + 1] === '"') {
                feld += '"';
                i++;
            } else if (c === '"') inQuotes = false;
            else feld += c;
        } else if (c === '"' && feld === '') inQuotes = true; // mitten im Feld ist es ein Zeichen, z. B. «24"»
        else if (c === trenner) {
            zeile.push(feld);
            feld = '';
        } else if (c === '\n' || c === '\r') {
            if (c === '\r' && inhalt[i + 1] === '\n') i++;
            zeile.push(feld);
            zeilen.push(zeile);
            zeile = [];
            feld = '';
        } else feld += c;
    }
    if (feld !== '' || zeile.length > 0) {
        zeile.push(feld);
        zeilen.push(zeile);
    }
    return zeilen;
}

const FORMULA = /^ *[=+\-@\t\r]/;
const NUMBER = /^-?\d+([.,]\d+)?$/;

/** Eine Zelle: was Excel als Formel lesen würde, beginnt mit «'»; Anführungszeichen nur, wo nötig. */
export function csvCell(value: string): string {
    const safe = FORMULA.test(value) && !NUMBER.test(value) ? `'${value}` : value;
    return /[";\n\r\t]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Hebt den Formelschutz beim Einlesen auf, damit eine heruntergeladene und korrigierte Liste wieder stimmt. */
export const withoutFormulaGuard = (value: string) => (value.startsWith("'") && FORMULA.test(value.slice(1)) ? value.slice(1) : value);

/** Zeilen als CSV für Excel: Semikolon, Zeilenende CRLF, kein Feld wird als Formel gelesen. */
export function csvText(rows: readonly (readonly (string | number | null | undefined)[])[]): string {
    return rows.map((row) => row.map((v) => csvCell(String(v ?? ''))).join(';')).join('\r\n');
}

/** CSV-Text herunterladen; mit BOM, damit Excel die Umlaute richtig zeigt. */
export function saveCsv(name: string, text: string): void {
    const url = URL.createObjectURL(new Blob([`\uFEFF${text}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = /\.csv$/i.test(name) ? name : `${name}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Zeilen als CSV herunterladen. Der Dateiname enthält keine Personennamen. */
export function downloadCsv(name: string, rows: readonly (readonly (string | number | null | undefined)[])[]): void {
    saveCsv(name, csvText(rows));
}
