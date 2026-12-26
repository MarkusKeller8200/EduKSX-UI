import { useId } from 'react';
import { cn } from '../lib/cn';
import { normalizeSearch } from './combobox';
import { NativeSelect } from './field';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Spaltenzuordnung» (Seitenmuster Import/Export, KONZEPT-OBERFLAECHE 3.15, KONZEPT-BAUSTEINE 2.52):
 * ordnet die Spalten einer hochgeladenen Datei den Feldern des Moduls zu. Je Zielfeld eine Zeile mit Auswahl der
 * Spalte und einem Beispielwert aus der ersten Datenzeile. Pflichtfelder sind markiert; fehlt eine Zuordnung, steht
 * es als Text da. `guessMapping` schlägt die Zuordnung nach Namen und Alternativnamen vor (ohne Akzente, Gross/Klein).
 * `parseCsv` liest CSV mit Semikolon oder Komma (Excel-Schweiz speichert mit Semikolon), Anführungszeichen erlaubt.
 */

export type ImportTarget = { key: string; label: string; required?: boolean; /** weitere Spaltennamen, die passen */ aliases?: string[]; hint?: string };
/** Zielfeld → Spaltenindex der Datei (oder `null` = nicht importieren) */
export type ColumnMap = Record<string, number | null>;

export function parseCsv(text: string, delimiter?: ';' | ',' | '\t'): string[][] {
    return parseCsvRows(text, delimiter).filter((z) => z.some((f) => f.trim() !== ''));
}

/** Wie `parseCsv`, mit leeren Zeilen: Der Index entspricht der Zeile in Excel. Nicht Teil der Schnittstelle. */
export function parseCsvRows(text: string, delimiter?: ';' | ',' | '\t'): string[][] {
    const inhalt = text.replace(/^﻿/, '');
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
        } else if (c === '"') inQuotes = true;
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

export function guessMapping(headers: string[], targets: ImportTarget[]): ColumnMap {
    const norm = headers.map((h) => normalizeSearch(h).replace(/[^a-z0-9]/g, ''));
    const vergeben = new Set<number>();
    const map: ColumnMap = {};
    for (const t of targets) {
        const namen = [t.key, t.label, ...(t.aliases ?? [])].map((n) => normalizeSearch(n).replace(/[^a-z0-9]/g, ''));
        const i = norm.findIndex((h, idx) => !vergeben.has(idx) && namen.includes(h));
        map[t.key] = i >= 0 ? i : null;
        if (i >= 0) vergeben.add(i);
    }
    return map;
}

/** Pflichtfelder ohne Zuordnung */
export function missingTargets(targets: ImportTarget[], map: ColumnMap): ImportTarget[] {
    return targets.filter((t) => t.required && (map[t.key] === null || map[t.key] === undefined));
}

export type ColumnMappingProps = {
    headers: string[];
    targets: ImportTarget[];
    mapping: ColumnMap;
    onMappingChange: (mapping: ColumnMap) => void;
    /** erste Datenzeile für die Beispielwerte */
    sample?: string[];
    caption?: string;
    className?: string;
};

export function ColumnMapping({ headers, targets, mapping, onMappingChange, sample, caption = tr('Spalten zuordnen'), className }: ColumnMappingProps) {
    useUiLanguage();
    const base = useId();
    return (
        <div data-edx="muster-import-export" data-slot="column-mapping" className={cn('relative overflow-x-auto rounded-lg border border-border', className)}>
            {/* Handy (#348): Feld, Auswahl und Beispiel untereinander. Die Rollen halten die Tabelle für Bildschirmleser zusammen. */}
            <table role="table" className="w-full border-collapse text-sm max-sm:block">
                <caption className="sr-only">{caption}</caption>
                <thead role="rowgroup" className="bg-muted text-left max-sm:sr-only">
                    <tr role="row">
                        <th scope="col" role="columnheader" className="px-3 py-2 font-medium">
                            {tr('Feld')}
                        </th>
                        <th scope="col" role="columnheader" className="px-3 py-2 font-medium">
                            {tr('Spalte der Datei')}
                        </th>
                        {sample && (
                            <th scope="col" role="columnheader" className="px-3 py-2 font-medium">
                                {tr('Beispiel')}
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody role="rowgroup" className="max-sm:block">
                    {targets.map((t) => {
                        const id = `${base}-${t.key}`;
                        const wert = mapping[t.key];
                        const fehlt = t.required && (wert === null || wert === undefined);
                        return (
                            <tr key={t.key} role="row" className="border-t border-border align-top max-sm:block max-sm:py-2 max-sm:first:border-t-0" data-missing={fehlt || undefined}>
                                <th scope="row" role="rowheader" className="px-3 py-2 text-left font-normal max-sm:block max-sm:py-1">
                                    <label htmlFor={id} className="font-medium">
                                        {t.label}
                                        {t.required && (
                                            <span aria-hidden="true" className="ml-0.5 text-destructive-foreground">
                                                *
                                            </span>
                                        )}
                                    </label>
                                    {t.hint && <p className="text-xs text-muted-foreground">{t.hint}</p>}
                                </th>
                                <td role="cell" className="px-3 py-2 max-sm:block max-sm:py-1 sm:min-w-44">
                                    <NativeSelect
                                        id={id}
                                        required={t.required}
                                        aria-invalid={fehlt || undefined}
                                        aria-describedby={fehlt ? `${id}-fehlt` : undefined}
                                        value={wert === null || wert === undefined ? '' : String(wert)}
                                        onChange={(e) => onMappingChange({ ...mapping, [t.key]: e.target.value === '' ? null : Number(e.target.value) })}
                                    >
                                        <option value="">{t.required ? tr('– Spalte wählen –') : tr('nicht importieren')}</option>
                                        {headers.map((h, i) => (
                                            <option key={i} value={i}>
                                                {h || tr('Spalte {0}', i + 1)}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                    {fehlt && (
                                        <p id={`${id}-fehlt`} className="mt-1 text-xs font-medium text-destructive-foreground">
                                            {tr('Pflichtfeld: Spalte wählen')}
                                        </p>
                                    )}
                                </td>
                                {sample && (
                                    <td role="cell" className="px-3 py-2 wrap-anywhere text-muted-foreground max-sm:block max-sm:pt-0 max-sm:pb-1 max-sm:text-xs">
                                        <span className="sm:hidden">{tr('Beispiel:')} </span>
                                        {wert === null || wert === undefined ? '–' : sample[wert] || tr('(leer)')}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
