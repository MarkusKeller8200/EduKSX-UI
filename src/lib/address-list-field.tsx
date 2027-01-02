import { useId, useRef, useState, type ReactNode } from 'react';
import { Field, FieldError, NativeSelect } from '../components/field';
import { FileDrop } from '../components/file-upload';
import { checkAddresses, fill, readAddressRows, type AddressCheck, type AddressListLabels, type AddressRows } from './address-list';
import { readTextFile } from './csv';

/*
 * Auswahl einer Datei mit Adressen, gemeinsam für «Liste einladen» und «Mit Liste vergleichen» (#293, SL2). Nicht Teil der
 * Schnittstelle.
 */

const MAX_SIZE = 1024 * 1024;

/** Zustand der Auswahl; `check` ist `null`, solange keine brauchbare Liste gewählt ist */
export function useAddressList(max: number, t: AddressListLabels) {
    const [files, setFiles] = useState<File[]>([]);
    const [content, setContent] = useState<AddressRows | null>(null);
    const [column, setColumn] = useState(0);
    const [error, setError] = useState<string | null>(null);
    // Nur die zuletzt gewählte Datei zählt, auch wenn eine frühere später fertig gelesen ist
    const latest = useRef(0);
    const reset = () => {
        latest.current++;
        setFiles([]);
        setContent(null);
        setColumn(0);
        setError(null);
    };
    const choose = async (next: File[]) => {
        reset();
        if (next.length === 0) return;
        const run = latest.current;
        setFiles(next);
        try {
            const rows = readAddressRows(await readTextFile(next[0]));
            if (run !== latest.current) return;
            if (rows.columns.length === 0) setError(t.listNoAddresses);
            else setContent(rows);
        } catch {
            if (run === latest.current) setError(t.listUnreadable);
        }
    };
    const check = content && checkAddresses(content, column);
    const tooMany = check !== null && check.addresses.length > max;
    return {
        files,
        columns: content?.columns ?? [],
        column,
        setColumn,
        choose,
        reset,
        check,
        error: error ?? (tooMany ? fill(t.listTooMany, { n: check.addresses.length, max }) : null),
        /** Adressen, die weitergehen dürfen; `null`, solange etwas fehlt */
        addresses: check && !tooMany ? check.addresses : null,
    };
}

/** Aufzählung mit Anzahl; lange Listen scrollen und sind mit der Tastatur erreichbar */
export function CountedList({ title, items }: { title: string; items: ReactNode[] }) {
    const id = useId();
    if (items.length === 0) return null;
    return (
        <div className="grid gap-1">
            <p id={id} className="font-medium">
                {title}: {items.length}
            </p>
            <div role="region" aria-labelledby={id} tabIndex={0} className="max-h-36 overflow-y-auto rounded-md border border-border px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <ul className="grid gap-1">
                    {items.map((item, i) => (
                        <li key={i} className="min-w-0 break-words">
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

function Findings({ check, t }: { check: AddressCheck; t: AddressListLabels }) {
    const line = (row: number, value: string, note?: string) => (
        <>
            <span className="text-muted-foreground">{fill(t.listRow, { n: row })}:</span> <span translate="no">{value || t.listEmptyCell}</span>
            {note && <span className="text-muted-foreground"> ({note})</span>}
        </>
    );
    return (
        <div className="grid gap-3">
            <p role="status" className="font-medium">
                {t.listAddresses}: {check.addresses.length}
            </p>
            <CountedList title={t.listInvalid} items={check.invalid.map((i) => line(i.row, i.value))} />
            <CountedList title={t.listDuplicates} items={check.duplicates.map((d) => line(d.row, d.value, fill(t.listSameAs, { n: d.first })))} />
        </div>
    );
}

/** `onChoose`: Die Bestätigung «keine Lernenden» gilt für eine Liste und fällt mit einer neuen Datei weg */
export function AddressListField({ list, missing, onChoose, t }: { list: ReturnType<typeof useAddressList>; missing: boolean; onChoose: () => void; t: AddressListLabels }) {
    const problem = list.error ?? (missing && list.files.length === 0 ? t.listFileMissing : null);
    return (
        <div data-address-list className="grid gap-3">
            <p className="text-muted-foreground">{t.listFileHint}</p>
            <FileDrop files={list.files} onFilesChange={(files) => {
                    onChoose();
                    void list.choose(files);
                }} label={t.listFile} accept=".csv,.txt,text/csv,text/plain" typeLabel={t.listFileTypes} maxSize={MAX_SIZE} />
            <div aria-live="polite">{problem && <FieldError>{problem}</FieldError>}</div>
            {list.columns.length > 1 && (
                <Field label={t.listColumn} hint={t.listColumnHint}>
                    <NativeSelect value={String(list.column)} onChange={(e) => list.setColumn(Number(e.target.value))}>
                        {list.columns.map((c, i) => (
                            <option key={c.index} value={i}>
                                {c.header ?? fill(t.listColumnName, { n: c.index + 1 })}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
            )}
            {list.check && <Findings check={list.check} t={t} />}
            <p className="text-muted-foreground">{t.listPrivacy}</p>
        </div>
    );
}
