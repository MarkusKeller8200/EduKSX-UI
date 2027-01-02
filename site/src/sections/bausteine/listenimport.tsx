import { useState } from 'react';
import { ImportResult, ListInput, type ImportLine, type ImportRow } from '../../../../src/components/list-import';
import type { ImportTarget } from '../../../../src/components/column-mapping';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Liste importieren» (KONZEPT-BAUSTEINE §2.102). Alle Geräte sind erfunden, geprüft wird hier im Browser. */

const ZIELE: ImportTarget[] = [
    { key: 'geraet', label: 'Gerät', required: true, aliases: ['Name', 'Bezeichnung'] },
    { key: 'art', label: 'Art', required: true, hint: 'Laptop, Tablet oder Beamer' },
    { key: 'raum', label: 'Raum', aliases: ['Zimmer', 'Standort'] },
];
const SPALTEN = ZIELE.map(({ key, label }) => ({ key, label }));

const VORSCHAU: ImportRow[] = [
    { row: 2, status: 'ready', values: { geraet: 'Laptop 01', art: 'Laptop', raum: 'Zimmer 12' } },
    { row: 3, status: 'approval', reason: 'Beamer gibt die Leitung frei.', values: { geraet: 'Beamer Aula', art: 'Beamer', raum: 'Aula' } },
    { row: 4, status: 'existing', reason: 'Das Gerät ist schon erfasst.', values: { geraet: 'Tablet 07', art: 'Tablet', raum: 'Zimmer 3' } },
    { row: 6, status: 'error', reason: 'Die Art «Drohne» gibt es nicht.', values: { geraet: 'Drohne 1', art: 'Drohne', raum: '' } },
];

function pruefen(lines: ImportLine[]): ImportRow[] {
    return lines.map((l) => {
        if (!l.values.geraet) return { ...l, status: 'error', reason: 'Das Gerät fehlt.' };
        if (!['Laptop', 'Tablet', 'Beamer'].includes(l.values.art)) return { ...l, status: 'error', reason: `Die Art «${l.values.art}» gibt es nicht.` };
        if (l.values.art === 'Beamer') return { ...l, status: 'approval', reason: 'Beamer gibt die Leitung frei.' };
        return { ...l, status: 'ready' };
    });
}

function Ablauf() {
    const [rows, setRows] = useState<ImportRow[] | null>(null);
    const [applied, setApplied] = useState(false);
    if (rows === null)
        return (
            <ListInput
                targets={ZIELE}
                templateName="geraete-vorlage.csv"
                onCheck={(lines) => {
                    setApplied(false);
                    setRows(pruefen(lines));
                }}
            />
        );
    return <ImportResult rows={rows} columns={SPALTEN} applied={applied} onApply={() => setApplied(true)} onRestart={() => setRows(null)} exportName="geraete-fehler.csv" />;
}

export function ListenimportSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Ganzer Ablauf (nichts wird gespeichert)">
                        <Ablauf />
                    </Example>
                    <Example label="Vorschau">
                        <ImportResult rows={VORSCHAU} columns={SPALTEN} onApply={() => undefined} onRestart={() => undefined} autoFocus={false} />
                    </Example>
                    <Example label="Ergebnis nach dem Übernehmen">
                        <ImportResult rows={VORSCHAU} columns={SPALTEN} applied onRestart={() => undefined} autoFocus={false} />
                    </Example>
                </div>
            }
            code={`
import { ImportResult, ListInput, downloadCsv, readTextFile } from '@eduksx/ui/experimental';

// 1. Liste lesen und zuordnen, alles im Browser
<ListInput
  targets={[{ key: 'person', label: 'Person', required: true, aliases: ['E-Mail'] }, { key: 'role', label: 'Rolle', required: true }]}
  maxRows={500}
  templateName="rollen-vorlage.csv"
  busy={busy}
  onCheck={(lines) => pruefen(lines)}   // [{ row: 2, values: { person, role } }]
/>

// 2. Vorschau und danach das Ergebnis; der Server prüft beim Übernehmen nochmals
<ImportResult
  rows={rows}   // [{ row: 2, status: 'ready' | 'approval' | 'existing' | 'error', reason, values }]
  columns={[{ key: 'person', label: 'Person' }, { key: 'role', label: 'Rolle' }]}
  applied={applied}
  onApply={uebernehmen}
  onRestart={() => setRows(null)}       // Zeilen verwerfen
/>

// CSV einzeln, mit Formelschutz und Umlauten für Excel
downloadCsv('geraete.csv', [['Gerät', 'Raum'], ['Laptop 01', 'Zimmer 12']]);
const text = await readTextFile(file);
`}
            pruefen={[
                'Aus Excel kopieren und einfügen: Spalten sind zugeordnet, «Erste Zeile enthält die Titel» ist abwählbar',
                'CSV aus Excel (Windows) wählen: Umlaute stimmen',
                'Vorschau: jede Zeile mit Nummer wie in Excel, Status als Text und Grund; «Nur Fehler» filtert',
                'Übernehmen mit fehlerhaften Zeilen fragt nach',
                '«Fehler als CSV»: Datei in Excel öffnen, nichts wird gerechnet; korrigiert wieder einlesen',
                'Nur mit der Tastatur: nach «Prüfen» steht der Fokus auf dem Ergebnis',
            ]}
        />
    );
}
