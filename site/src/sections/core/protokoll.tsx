import { useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Field, NativeSelect } from '../../../../src/components/field';
import { HistoryList, type HistoryEntry } from '../../../../src/components/history-list';
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { formatDateTime } from '../../../../src/lib/format';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/*
 * Historie und Sicherheitsprotokoll (#484): alles erfunden, nur zur Auswahl. Ohne Namen, Kennungen und IP-Adressen. Beim Feld
 * mit Personendaten hält auch der Speicher der Seite keinen alten Wert fest (DB-Standard B2).
 */

const ZONE = 'Europe/Zurich';
/** Feste Zeit, damit die Bilder gleich bleiben: 16.03.2027, 10:20, je Ereignis eine Minute später */
const zeit = (minute: number) => new Date(Date.UTC(2027, 2, 16, 9, 20 + minute)).toISOString();

const RAEUME = ['Zimmer 12', 'Zimmer 14', 'Aula'];
const KONTAKTE = ['kontakt-a@schule.example', 'kontakt-b@schule.example'];
const FELDER = { room: 'Raum', contact: 'Kontaktadresse' };

function Historie() {
    const [raum, setRaum] = useState(RAEUME[0]);
    const [kontakt, setKontakt] = useState(KONTAKTE[0]);
    const [eintraege, setEintraege] = useState<HistoryEntry[]>([{ event_id: 'h0', action: 'created', occurred_at: zeit(0), actor_label: 'Fachbereich', source: 'web' }]);
    const festhalten = (changes: HistoryEntry['changes']) => setEintraege([{ event_id: `h${eintraege.length}`, action: 'updated', occurred_at: zeit(eintraege.length), actor_label: 'Fachbereich', source: 'web', changes }, ...eintraege]);
    return (
        <div className="grid gap-4">
            <h3 className="text-lg font-semibold">Datensatz «Elternabend»</h3>
            <div className="grid items-end gap-4 sm:grid-cols-2">
                <Field label="Raum">
                    <NativeSelect value={raum} onChange={(e) => { festhalten({ room: { old: raum, new: e.target.value } }); setRaum(e.target.value); }}>
                        {RAEUME.map((r) => (
                            <option key={r}>{r}</option>
                        ))}
                    </NativeSelect>
                </Field>
                <Field label="Kontaktadresse" hint="Personendaten: In der Historie steht nur «geändert».">
                    <NativeSelect value={kontakt} onChange={(e) => { festhalten({ contact: 'changed' }); setKontakt(e.target.value); }}>
                        {KONTAKTE.map((k) => (
                            <option key={k}>{k}</option>
                        ))}
                    </NativeSelect>
                </Field>
            </div>
            <h4 className="font-semibold">Verlauf</h4>
            <HistoryList entries={eintraege} fieldLabels={FELDER} timeZone={ZONE} />
        </div>
    );
}

type Ereignis = { aktion: string; stelle: string; ergebnis: string };
type Eintrag = Ereignis & { zeit: string; hash: string };

const EREIGNISSE: Record<string, Ereignis> = {
    'Anmeldung nachstellen': { aktion: 'Anmeldung', stelle: 'Konto', ergebnis: 'erfolgreich' },
    'Falsche Anmeldung nachstellen': { aktion: 'Anmeldung', stelle: 'Konto', ergebnis: 'abgewiesen' },
    'Rolle ändern nachstellen': { aktion: 'Rolle geändert', stelle: 'Administration', ergebnis: 'erfolgreich' },
    'Export nachstellen': { aktion: 'Export', stelle: 'Administration', ergebnis: 'erfolgreich' },
};

/** Vereinfachter Prüfwert für das Beispiel (FNV-1a), kein Schutz; der Core rechnet mit einer echten Hash-Funktion */
function pruefwert(vorher: string, e: Ereignis & { zeit: string }): string {
    let h = 0x811c9dc5;
    for (const c of [vorher, e.zeit, e.aktion, e.stelle, e.ergebnis].join('|')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0');
}
const anhaengen = (kette: Eintrag[], e: Ereignis): Eintrag[] => {
    const mitZeit = { ...e, zeit: zeit(kette.length) };
    return [...kette, { ...mitZeit, hash: pruefwert(kette.at(-1)?.hash ?? '', mitZeit) }];
};
/** Älteste zuerst, wie in der Datenbank */
const START: Eintrag[] = ['Anmeldung nachstellen', 'Rolle ändern nachstellen', 'Falsche Anmeldung nachstellen'].reduce<Eintrag[]>((k, name) => anhaengen(k, EREIGNISSE[name]), []);
const AKTIONEN = [...new Set(Object.values(EREIGNISSE).map((e) => e.aktion))];

function Protokoll() {
    const [kette, setKette] = useState(START);
    const [filter, setFilter] = useState('');
    const [befund, setBefund] = useState<{ ok: boolean; text: string } | null>(null);
    const sichtbar = kette.filter((e) => !filter || e.aktion === filter).reverse();
    const verfaelscht = kette[1].ergebnis !== START[1].ergebnis;
    const pruefen = () => {
        const bruch = kette.findIndex((e, i) => pruefwert(kette[i - 1]?.hash ?? '', e) !== e.hash);
        setBefund(bruch < 0 ? { ok: true, text: `Die Kette stimmt, ${kette.length} Einträge geprüft.` } : { ok: false, text: `Der Eintrag vom ${formatDateTime(kette[bruch].zeit, ZONE)} wurde nachträglich verändert.` });
    };
    return (
        <div className="grid gap-4">
            <h3 className="text-lg font-semibold">Sicherheitsprotokoll</h3>
            <div className="flex flex-wrap gap-2">
                {Object.entries(EREIGNISSE).map(([name, e]) => (
                    <Button key={name} size="sm" variant="outline" onClick={() => { setKette(anhaengen(kette, e)); setBefund(null); }}>
                        {name}
                    </Button>
                ))}
            </div>
            <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={pruefen}>
                    Kette prüfen
                </Button>
                <Button size="sm" variant="outline" disabled={verfaelscht} onClick={() => { setKette(kette.map((e, i) => (i === 1 ? { ...e, ergebnis: 'abgewiesen' } : e))); setBefund(null); }}>
                    Zweiten Eintrag heimlich ändern
                </Button>
                <Button size="sm" variant="outline" onClick={() => { setKette(START); setFilter(''); setBefund(null); }}>
                    Beispiel zurücksetzen
                </Button>
            </div>
            <div role="status" className="empty:hidden">
                {befund && (
                    <Alert variant={befund.ok ? 'success' : 'destructive'} title={befund.ok ? undefined : 'Die Kette ist unterbrochen'}>
                        {befund.text}
                    </Alert>
                )}
            </div>
            <Field label="Aktion" className="max-w-xs">
                <NativeSelect value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="">Alle Aktionen</option>
                    {AKTIONEN.map((a) => (
                        <option key={a}>{a}</option>
                    ))}
                </NativeSelect>
            </Field>
            <Table scrollLabel="Sicherheitsprotokoll, scrollbar" aria-label="Einträge im Sicherheitsprotokoll, neueste zuerst">
                <TableHeader>
                    <TableRow>
                        <TableHead>Zeit</TableHead>
                        <TableHead>Aktion</TableHead>
                        <TableHead>Durch</TableHead>
                        <TableHead>Ergebnis</TableHead>
                        <TableHead>Prüfwert</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {sichtbar.length === 0 && <TableEmpty colSpan={5} onReset={() => setFilter('')} />}
                    {sichtbar.map((e) => (
                        <TableRow key={e.zeit}>
                            <TableCell className="whitespace-nowrap">{formatDateTime(e.zeit, ZONE)}</TableCell>
                            <TableCell>{e.aktion}</TableCell>
                            <TableCell>{e.stelle}</TableCell>
                            <TableCell>
                                <Badge variant={e.ergebnis === 'erfolgreich' ? 'success' : 'warning'}>{e.ergebnis}</Badge>
                            </TableCell>
                            <TableCell className="font-mono text-xs">{e.hash}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <p className="max-w-prose text-sm text-muted-foreground">
                Jeder Eintrag enthält den Prüfwert des vorherigen. Das verhindert keine Änderung, macht sie aber sichtbar. Der Prüfwert ist hier vereinfacht. Das Protokoll dient dem Nachweis und der Aufklärung von Missbrauch, nicht der Auswertung von Verhalten oder Leistung. Lesen darf es nur, wer das Recht <code className="font-mono text-xs">access.audit.read</code> hat. Vorläufige Fristen: 1 Jahr, für die Rechteverwaltung 5 Jahre (ZU PRÜFEN).
            </p>
        </div>
    );
}

export function CoreProtokollSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="pflicht" />
                    <Example label="Historie">
                        <Historie />
                    </Example>
                    <Example label="Sicherheitsprotokoll">
                        <Protokoll />
                    </Example>
                </div>
            }
            code={`
import { HistoryList } from '@eduksx/ui';

// Einträge aus data_changes; Personendaten und Geheimnisse liefert der Core nur als 'changed'
<HistoryList entries={entries} fieldLabels={{ room: 'Raum' }} timeZone="Europe/Zurich" />

// Sicherheitsprotokoll im Modul: schreiben, Lesen nur mit dem Recht access.audit.read
// SecurityLog::record('roles.changed', $organizationId, ['role' => 'editor']);
`}
            pruefen={[
                'Raum ändern: Die Historie zeigt alten und neuen Wert',
                'Kontaktadresse ändern: Es steht nur «geändert», nie die Adresse',
                'Ereignis nachstellen: Es erscheint zuoberst im Sicherheitsprotokoll',
                'Eintrag heimlich ändern und Kette prüfen: Die Änderung fällt auf',
                'Filter nach Aktion; auf dem Handy lässt sich die Tabelle seitlich schieben',
                'Nach dem Neuladen steht wieder die Ausgangslage',
            ]}
        />
    );
}
