import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { downloadCsv, parseCsvRows, readTextFile, withoutFormulaGuard } from '../lib/csv';
import { tr, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { ColumnMapping, guessMapping, missingTargets, type ColumnMap, type ImportTarget } from './column-mapping';
import { AlertDialog } from './dialog';
import { Checkbox, Field, Textarea } from './field';
import { FileDrop } from './file-upload';
import { Pagination } from './pagination';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from './table';
import { Tabs } from './tabs';
import { Toggle } from './toggle';

/*
 * Liste importieren (#504, KONZEPT-BAUSTEINE 2.102, KONZEPT-OBERFLAECHE 3.15). `ListInput` liest die Liste im Browser und gibt
 * nur die zugeordneten Spalten weiter, `ImportResult` zeigt je Zeile, was geschieht bzw. geschehen ist. Beide speichern
 * nichts; Prüfung, Rechte und Protokoll bleiben auf dem Server.
 */

/** Eine Zeile der Liste: Nummer wie in Excel, dazu die zugeordneten Felder */
export type ImportLine = { row: number; values: Record<string, string> };

export type ListInputProps = {
    /** Felder, die das Modul annimmt. Nur verlangen, was es für die Aufgabe braucht. */
    targets: ImportTarget[];
    /** Erst auf Knopfdruck, nur mit den zugeordneten Spalten */
    onCheck: (lines: ImportLine[]) => void;
    /** Die Prüfung läuft */
    busy?: boolean;
    disabled?: boolean;
    /** Höchstzahl Zeilen, Vorgabe 500 */
    maxRows?: number;
    /** Höchstgrösse in Bytes, Vorgabe 1 MB */
    maxSize?: number;
    /** Dateiname der leeren Vorlage, z. B. «geraete-vorlage.csv»; ohne Angabe kein Knopf */
    templateName?: string;
    className?: string;
};

type RawLine = { row: number; cells: string[] };

function readLines(text: string, delimiter?: '\t'): RawLine[] {
    return parseCsvRows(text, delimiter)
        .map((cells, i) => ({ row: i + 1, cells: cells.map((c) => withoutFormulaGuard(c.trim())) }))
        .filter(({ cells }) => cells.some((c) => c !== ''));
}

const lineCount = (n: number) => (n === 1 ? tr('1 Zeile') : tr('{0} Zeilen', n));

/** Datei wählen oder aus Excel einfügen, Spalten zuordnen, Prüfung verlangen. */
export function ListInput({ targets, onCheck, busy = false, disabled = false, maxRows = 500, maxSize = 1024 * 1024, templateName, className }: ListInputProps) {
    useUiLanguage();
    const [files, setFiles] = useState<File[]>([]);
    const [pasted, setPasted] = useState('');
    const [lines, setLines] = useState<RawLine[]>([]);
    const [hasTitles, setHasTitles] = useState(true);
    const [mapping, setMapping] = useState<ColumnMap>({});
    const [error, setError] = useState<string | null>(null);
    const latest = useRef(0);

    const load = (text: string, delimiter?: '\t') => {
        const next = readLines(text, delimiter);
        setLines(next);
        setHasTitles(true);
        setMapping(guessMapping(next[0]?.cells ?? [], targets));
        setError(text !== '' && next.length === 0 ? tr('Die Liste ist leer.') : null);
    };
    const choose = async (next: File[]) => {
        const run = ++latest.current;
        setFiles(next);
        setPasted('');
        load('');
        if (next.length === 0) return;
        try {
            const text = await readTextFile(next[0]);
            if (run === latest.current) load(text);
        } catch {
            if (run === latest.current) setError(tr('Die Datei lässt sich nicht lesen. Bitte als CSV speichern und nochmals wählen.'));
        }
    };
    const paste = (text: string) => {
        latest.current++;
        setFiles([]);
        setPasted(text);
        // Excel trennt Zellen beim Kopieren mit Tabulatoren, auch wenn die erste Zeile nur eine Zelle hat
        if (new Blob([text]).size <= maxSize) return load(text, text.includes('\t') ? '\t' : undefined);
        load('');
        setError(tr('Der Text ist zu lang. Bitte die Liste aufteilen.'));
    };

    const width = lines.reduce((n, l) => Math.max(n, l.cells.length), 0);
    const headers = Array.from({ length: width }, (_, i) => (hasTitles && lines[0].cells[i]) || tr('Spalte {0}', i + 1));
    const body = hasTitles ? lines.slice(1) : lines;
    const missing = missingTargets(targets, mapping);
    const problem =
        error ??
        (lines.length === 0
            ? null
            : body.length === 0
              ? tr('Unter der Titelzeile steht keine Zeile.')
              : body.length > maxRows
                ? tr('Die Liste hat {0} Zeilen, höchstens {1} sind möglich. Bitte aufteilen.', body.length, maxRows)
                : missing.length > 0
                  ? tr('Noch zuordnen: {0}.', missing.map((m) => m.label).join(', '))
                  : null);
    const ready = lines.length > 0 && problem === null;
    const check = () => {
        const used = targets.filter((t) => mapping[t.key] !== null && mapping[t.key] !== undefined);
        onCheck(body.map(({ row, cells }) => ({ row, values: Object.fromEntries(used.map((t) => [t.key, cells[mapping[t.key] as number] ?? ''])) })));
    };

    return (
        <div data-edx="listenimport" data-slot="list-input" className={cn('grid grid-cols-1 gap-4', className)}>
            <Tabs
                label={tr('Liste angeben')}
                tabs={[
                    {
                        id: 'file',
                        title: tr('Datei wählen'),
                        content: (
                            <FileDrop
                                files={files}
                                onFilesChange={(next) => void choose(next)}
                                accept=".csv,.txt,text/csv,text/plain"
                                typeLabel={tr('CSV oder Text')}
                                maxSize={maxSize}
                                disabled={disabled || busy}
                                label={tr('Liste hierher ziehen oder auswählen')}
                            />
                        ),
                    },
                    {
                        id: 'paste',
                        title: tr('Aus Excel einfügen'),
                        content: (
                            <Field label={tr('Liste')} hint={tr('Zellen in Excel samt Titelzeile markieren, kopieren und hier einfügen.')} disabled={disabled || busy}>
                                {/* keine Rechtschreibprüfung: Manche Browser senden den Text dafür an einen Dienst */}
                                <Textarea rows={6} value={pasted} spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" onChange={(e) => paste(e.target.value)} />
                            </Field>
                        ),
                    },
                ]}
            />
            <p className="text-sm text-muted-foreground">{tr('Die Liste bleibt auf diesem Gerät. Erst beim Prüfen gehen die zugeordneten Spalten an das Modul.')}</p>
            {lines.length > 0 && (
                <>
                    <Checkbox label={tr('Die erste Zeile enthält die Titel')} checked={hasTitles} disabled={disabled || busy} onChange={(e) => setHasTitles(e.target.checked)} />
                    <ColumnMapping headers={headers} targets={targets} mapping={mapping} onMappingChange={setMapping} sample={body[0]?.cells} />
                </>
            )}
            <div role="status">{problem && <Alert variant={error ? 'destructive' : 'warning'}>{problem}</Alert>}</div>
            <div className="flex flex-wrap gap-2">
                <Button loading={busy} disabled={disabled || !ready} onClick={check}>
                    {ready ? (body.length === 1 ? tr('1 Zeile prüfen') : tr('{0} Zeilen prüfen', body.length)) : tr('Liste prüfen')}
                </Button>
                {templateName && (
                    <Button variant="outline" onClick={() => downloadCsv(templateName, [targets.map((t) => t.label)])}>
                        {tr('Vorlage herunterladen')}
                    </Button>
                )}
            </div>
        </div>
    );
}

/** `ready` bereit, `approval` braucht eine Genehmigung, `existing` schon da, `error` Fehler */
export type ImportStatus = 'ready' | 'approval' | 'existing' | 'error';
export type ImportRow = ImportLine & {
    status: ImportStatus;
    /** Grund oder Folge in einem Satz, z. B. «Rolle unbekannt» */
    reason?: string;
};

export type ImportResultProps = {
    rows: ImportRow[];
    columns: { key: string; label: string }[];
    /** `false`: Vorschau, noch nichts geändert. `true`: Ergebnis nach dem Übernehmen, mit denselben Zeilen vom Server */
    applied?: boolean;
    /** Übernimmt die Zeilen `ready` und `approval`; der Server prüft sie dabei erneut */
    onApply?: () => void | Promise<unknown>;
    busy?: boolean;
    /** Sperrt «Übernehmen», z. B. ohne Recht */
    disabled?: boolean;
    /** Andere Liste wählen bzw. nach dem Übernehmen eine weitere. Das Modul verwirft dabei die Zeilen. */
    onRestart?: () => void;
    /** Dateiname für «Fehler als CSV»; keine Personennamen. `null`: kein Knopf */
    exportName?: string | null;
    /** Zeilen je Seite, Vorgabe 50 */
    pageSize?: number;
    /** Fokus auf das Ergebnis, sobald es erscheint. Vorgabe: ja */
    autoFocus?: boolean;
    /** Zusätzliche Knöpfe */
    actions?: ReactNode;
    className?: string;
};

const TONE: Record<ImportStatus, BadgeVariant> = { ready: 'success', approval: 'info', existing: 'outline', error: 'destructive' };

function statusText(status: ImportStatus, applied: boolean): string {
    switch (status) {
        case 'ready':
            return applied ? tr('Übernommen') : tr('Bereit');
        case 'approval':
            return applied ? tr('Beantragt') : tr('Braucht Genehmigung');
        case 'existing':
            return tr('Schon da');
        default:
            return applied ? tr('Nicht übernommen') : tr('Fehler');
    }
}

/** Vorschau und danach das Ergebnis je Zeile, mit denselben Zeilen und derselben Anordnung. */
export function ImportResult({ rows, columns, applied = false, onApply, busy = false, disabled = false, onRestart, exportName = 'fehlerhafte-zeilen.csv', pageSize = 50, autoFocus = true, actions, className }: ImportResultProps) {
    useUiLanguage();
    const ref = useRef<HTMLDivElement>(null);
    const [onlyErrors, setOnlyErrors] = useState(false);
    const [page, setPage] = useState(1);
    const [asking, setAsking] = useState(false);

    useEffect(() => {
        setOnlyErrors(false);
        setPage(1);
        setAsking(false);
        if (!autoFocus) return;
        ref.current?.focus({ preventScroll: true });
        ref.current?.scrollIntoView?.({ block: 'nearest' });
    }, [rows, applied, autoFocus]);

    const count = (s: ImportStatus) => rows.filter((r) => r.status === s).length;
    const errors = rows.filter((r) => r.status === 'error');
    const approval = count('approval');
    const existing = count('existing');
    const usable = count('ready') + approval;
    const filtered = onlyErrors ? errors : rows;
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const current = Math.min(page, pages);
    const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
    const summary = [
        applied ? tr('{0} übernommen', usable - approval) : tr('{0} bereit', usable - approval),
        ...(approval > 0 ? [applied ? tr('{0} beantragt', approval) : tr('{0} mit Genehmigung', approval)] : []),
        ...(existing > 0 ? [tr('{0} schon da', existing)] : []),
        ...(errors.length > 0 ? [applied ? tr('{0} nicht übernommen', errors.length) : tr('{0} mit Fehler', errors.length)] : []),
    ].join(', ');

    return (
        <div ref={ref} tabIndex={-1} data-edx="listenimport" data-slot="import-result" data-applied={applied || undefined} className={cn('grid grid-cols-1 gap-4 outline-none', className)}>
            <Alert variant={errors.length > 0 ? 'warning' : usable > 0 ? 'success' : 'info'} title={`${lineCount(rows.length)}: ${summary}`} announce>
                {applied
                    ? errors.length > 0
                        ? tr('Die Liste ist verarbeitet. Zeilen mit Fehlern sind nicht übernommen.')
                        : tr('Die Liste ist verarbeitet.')
                    : errors.length > 0 && usable > 0
                      ? tr('Noch ist nichts geändert. Zeilen mit Fehlern bleiben beim Übernehmen weg.')
                      : tr('Noch ist nichts geändert.')}
            </Alert>
            <div className="flex flex-wrap items-center gap-2">
                {!applied && onApply && usable > 0 && (
                    <Button loading={busy} disabled={disabled} onClick={() => (errors.length > 0 ? setAsking(true) : void onApply())}>
                        {usable === 1 ? tr('1 Zeile übernehmen') : tr('{0} Zeilen übernehmen', usable)}
                    </Button>
                )}
                {onRestart && (
                    <Button variant={applied || usable === 0 ? 'default' : 'outline'} disabled={busy} onClick={onRestart}>
                        {applied ? tr('Weitere Liste importieren') : tr('Andere Liste wählen')}
                    </Button>
                )}
                {errors.length > 0 && errors.length < rows.length && (
                    <Toggle
                        pressed={onlyErrors}
                        onPressedChange={(on) => {
                            setOnlyErrors(on);
                            setPage(1);
                        }}
                    >
                        {tr('Nur Fehler')}
                    </Toggle>
                )}
                {errors.length > 0 && exportName && (
                    <Button
                        variant="outline"
                        onClick={() => downloadCsv(exportName, [[tr('Zeile'), ...columns.map((c) => c.label), tr('Grund')], ...errors.map((r) => [r.row, ...columns.map((c) => r.values[c.key]), r.reason])])}
                    >
                        {tr('Fehler als CSV')}
                    </Button>
                )}
                {actions}
            </div>
            {errors.length > 0 && exportName && <p className="text-sm text-muted-foreground">{tr('Die CSV-Datei enthält die Angaben der fehlerhaften Zeilen. Nach dem Korrigieren und Importieren löschen.')}</p>}
            <div className="min-w-0 rounded-lg border border-border bg-card">
                <Table scrollLabel={tr('Ergebnis je Zeile')}>
                    <TableCaption className="sr-only">{tr('Ergebnis je Zeile')}</TableCaption>
                    <TableHeader>
                        <TableRow>
                            <TableHead numeric>{tr('Zeile')}</TableHead>
                            <TableHead>{tr('Status')}</TableHead>
                            {columns.map((c) => (
                                <TableHead key={c.key}>{c.label}</TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {shown.map((r) => (
                            <TableRow key={r.row} data-status={r.status} className="[&>td]:align-top">
                                <TableCell numeric>{r.row}</TableCell>
                                <TableCell className="min-w-48">
                                    <Badge variant={TONE[r.status]}>{statusText(r.status, applied)}</Badge>
                                    {r.reason && <span className="mt-1 block text-sm wrap-anywhere text-muted-foreground">{r.reason}</span>}
                                </TableCell>
                                {columns.map((c) => (
                                    <TableCell key={c.key} className="min-w-32 wrap-break-word">
                                        {r.values[c.key] || '–'}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            {pages > 1 && <Pagination page={current} pageCount={pages} onPageChange={setPage} label={tr('Seiten des Ergebnisses')} />}
            {onApply && (
                <AlertDialog
                    open={asking}
                    onOpenChange={setAsking}
                    tone="default"
                    title={tr('{0} von {1} Zeilen übernehmen?', usable, rows.length)}
                    description={errors.length === 1 ? tr('1 Zeile hat einen Fehler und bleibt weg.') : tr('{0} Zeilen haben Fehler und bleiben weg.', errors.length)}
                    confirmLabel={tr('Übernehmen')}
                    onConfirm={onApply}
                />
            )}
        </div>
    );
}
