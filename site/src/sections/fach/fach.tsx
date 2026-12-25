import { useState } from 'react';
import { ApiEndpoint } from '../../../../src/components/api-endpoint';
import { ApprovalFlow, type ApprovalStage } from '../../../../src/components/approval-flow';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { CheckResults, canRelease, type CheckResult } from '../../../../src/components/check-results';
import { DeleteButton } from '../../../../src/components/delete-button';
import { FileList, FolderTree, type FileEntry, type FolderNode } from '../../../../src/components/file-browser';
import { FitLabel } from '../../../../src/components/fit-label';
import { LawViewer, LegalRef, type LawSection } from '../../../../src/components/legal';
import { Markdown } from '../../../../src/components/markdown';
import { MoreMenu } from '../../../../src/components/menu';
import { ResponsibilityMatrix } from '../../../../src/components/responsibility-matrix';
import { Slider } from '../../../../src/components/slider';
import { SyncStatus, InstallAppButton, type SyncState } from '../../../../src/components/sync-status';
import { Tabs } from '../../../../src/components/tabs';
import { TargetActual } from '../../../../src/components/target-actual';
import { NotificationBell, TaskInbox, type AppNotification } from '../../../../src/components/task-inbox';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { MusterSeite } from '../muster/muster-seite';

/* Fachbausteine aus den Prototypen und Rest INTRANET (#183–#187, DS32). Alle Daten erfunden, Gesetzestexte gekürzt
   und sinngemäss (nur Anschauung, keine Rechtsauskunft). */

function useMeldung() {
    const [text, setText] = useState('');
    const anzeige = (
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {text}
        </p>
    );
    return [anzeige, setText] as const;
}

const GESETZ: LawSection[] = [
    {
        title: 'Arbeitszeit und Pensum',
        items: [
            { nr: '11', title: 'Jahresarbeitszeit', paragraphs: ['Die Jahresarbeitszeit richtet sich nach dem Beschäftigungsgrad.', 'Sie wird auf die Tätigkeitsbereiche des Berufsauftrags verteilt.'], note: 'In EduKSX-Staffing: Berufsauftrag' },
            { nr: '12', title: 'Altersentlastung', paragraphs: ['Ab dem Schuljahr nach Vollendung des 50. Altersjahrs wird die Unterrichtsverpflichtung reduziert.', 'Die Entlastung wird anteilsmässig zum Beschäftigungsgrad gewährt.'], note: 'In EduKSX-Staffing: Personen und Pensen' },
            { nr: '12a', title: 'Klassenlehrperson', paragraphs: ['Die Klassenlehrperson erhält für ihre Aufgaben eine Entlastung.'] },
        ],
    },
    {
        title: 'Weiterbildung',
        items: [
            { nr: '19', title: 'Weiterbildung', paragraphs: ['Lehrpersonen bilden sich regelmässig weiter.'] },
            { nr: '20', title: 'Intensivweiterbildung', paragraphs: [], repealed: true },
        ],
    },
];

export function RechtSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Verweise im Text" className="space-y-2 text-sm">
                        <p>
                            Die Altersentlastung (<LegalRef law="LPVO" nr="12" title="Altersentlastung" />) wird anteilsmässig gewährt; für die Klassenlehrperson gilt{' '}
                            <LegalRef law="LPVO" nr="12a" title="Klassenlehrperson" />.
                        </p>
                        <p>
                            Bundesrecht: <LegalRef law="BV" nr="19" kind="art" title="Anspruch auf Grundschulunterricht" href="https://www.fedlex.admin.ch/eli/cc/1999/404/de#art_19" />
                        </p>
                    </Example>
                    <Example label="Gesetzesansicht mit Suche">
                        <LawViewer law="LPVO" title="Lehrpersonalverordnung (Beispiel)" meta="LS 412.311 · Stand 1. August 2026 · gekürzt" sections={GESETZ} />
                    </Example>
                </div>
            }
            code={`
import { LegalRef, LawViewer } from '@eduksx/ui';

<LegalRef law="LPVO" nr="12" detail="Abs. 2" title="Altersentlastung" />   // → #lpvo-12
<LegalRef law="BV" nr="19" kind="art" href="https://www.fedlex.admin.ch/…" />
<LawViewer law="LPVO" title="Lehrpersonalverordnung" meta="LS 412.311 · Stand …" sections={abschnitte} />
`}
            pruefen={['Verweis springt zur Bestimmung, die markiert ist', 'Tooltip nennt den Titel der Bestimmung', 'Suche zeigt Trefferzahl; aufgehobene Bestimmungen gedämpft mit Text «aufgehoben»', 'Externer Verweis öffnet in neuem Tab']}
        />
    );
}

export function PruefergebnisSeite() {
    const [befunde, setBefunde] = useState<CheckResult[]>([
        { id: '1', level: 'error', where: 'Anna Muster', message: 'Beschäftigungsgrad 104 % liegt über 100 %.', legal: <LegalRef law="LPVO" nr="11" title="Jahresarbeitszeit" />, onJump: () => undefined },
        { id: '2', level: 'warning', where: 'Klasse 2b', message: 'Keine Klassenlehrperson zugeteilt.', legal: <LegalRef law="LPVO" nr="12a" title="Klassenlehrperson" /> },
        { id: '3', level: 'info', where: 'Ben Beispiel', message: 'Erreicht im Schuljahr 27/28 das 50. Altersjahr: Altersentlastung prüfen.' },
    ]);
    const [meldung, melden] = useMeldung();
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Prüfung vor der Freigabe" className="space-y-3">
                        <CheckResults results={befunde.map((b) => (b.onJump ? { ...b, onJump: () => melden(`Sprung zu «${String(b.where)}»`) } : b))} checkedAt="16.03.2027, 10:20" onRecheck={() => setBefunde(befunde.filter((b) => b.level !== 'error'))} />
                        <Button disabled={!canRelease(befunde)}>Pensen freigeben</Button>
                        {!canRelease(befunde) && <p className="text-xs text-muted-foreground">Freigabe erst ohne Fehler. «Erneut prüfen» entfernt im Beispiel den Fehler.</p>}
                        {meldung}
                    </Example>
                    <Example label="Ohne Befund">
                        <CheckResults results={[]} checkedAt="16.03.2027, 10:25" />
                    </Example>
                </div>
            }
            code={`
import { CheckResults, canRelease, LegalRef } from '@eduksx/ui';

<CheckResults results={[{ id: '1', level: 'error', where: 'Anna Muster', message: '…', legal: <LegalRef law="LPVO" nr="11" />, onJump }]} onRecheck={pruefen} />
<Button disabled={!canRelease(results)}>Freigeben</Button>
`}
            pruefen={['Fehler, Warnung, Hinweis je mit Symbol und Text; Zähler oben', 'Fehler zuerst; «Zur Stelle» springt', 'Freigabe gesperrt, solange Fehler bestehen', 'Ohne Befund: «Keine Befunde»']}
        />
    );
}

const WEG: ApprovalStage[] = [
    { id: 's1', title: 'Schulleitung', people: [{ id: 'a', name: 'Anna Muster', role: 'Schulleiterin', state: 'approved', decidedAt: '15.03.2027, 16:40', comment: 'Pensen geprüft.' }] },
    {
        id: 's2',
        title: 'Schulpflege, Ressort Personal',
        required: 2,
        due: 'bis 20.03.2027',
        people: [
            { id: 'b', name: 'Ben Beispiel', role: 'Präsident', state: 'current' },
            { id: 'c', name: 'Cora Test', role: 'Ressort Personal', state: 'open', deputyFor: 'Dan Probe' },
        ],
    },
    { id: 's3', title: 'Schulverwaltung (Vollzug)', people: [{ id: 'd', name: 'Eva Probe', role: 'Leiterin Schulverwaltung', state: 'open' }] },
];

export function FreigabewegSeite() {
    const [stufen, setStufen] = useState(WEG);
    const [meldung, melden] = useMeldung();
    const entscheiden = (d: 'approve' | 'reject', bemerkung: string) => {
        setStufen((s) =>
            s.map((st) =>
                st.id !== 's2'
                    ? st
                    : { ...st, people: st.people.map((p) => (p.id === 'b' ? { ...p, state: d === 'approve' ? 'approved' : 'rejected', decidedAt: '16.03.2027, 10:20', comment: bemerkung || undefined } : p.id === 'c' && d === 'approve' ? { ...p, state: 'current' } : p)) },
            ),
        );
        melden(d === 'approve' ? 'Freigegeben, jetzt ist Cora Test dran (Vier-Augen).' : 'Abgelehnt, zurück an die Schulleitung.');
    };
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Freigabe Pensen mit Vier-Augen-Prinzip" className="space-y-3">
                        <ApprovalFlow title="Freigabe Pensenplanung SJ 27/28" stages={stufen} onDecide={entscheiden} canDecide submitted="Eingereicht von Anna Muster am 15.03.2027" />
                        <Button size="sm" variant="ghost" onClick={() => setStufen(WEG)}>
                            Beispiel zurücksetzen
                        </Button>
                        {meldung}
                    </Example>
                    <Example label="Gleichzeitig unterschreiben (EduKSX-Sign)">
                        <ApprovalFlow
                            title="Unterschriften Arbeitsvertrag"
                            mode="parallel"
                            stages={[
                                { id: 'p1', title: 'Arbeitnehmerin', people: [{ id: 'x', name: 'Lea Beispiel', state: 'approved', decidedAt: '14.03.2027' }] },
                                { id: 'p2', title: 'Arbeitgeberin', people: [{ id: 'y', name: 'Ben Beispiel', role: 'Präsident Schulpflege', state: 'current' }] },
                            ]}
                        />
                    </Example>
                </div>
            }
            code={`
import { ApprovalFlow } from '@eduksx/ui';

<ApprovalFlow title="Freigabe Pensenplanung" stages={[{ id: 's1', title: 'Schulleitung', people: [{ id: 'a', name: 'Anna Muster', state: 'approved' }] },
  { id: 's2', title: 'Schulpflege', required: 2, people: [...] }]} onDecide={(d, bemerkung) => …} canDecide={istDran && !selbstEingereicht} />
`}
            pruefen={['Zustand je Stufe und Person mit Symbol und Text', 'Vier-Augen-Prinzip und Stellvertretung sichtbar', 'Ablehnen nur mit Begründung', 'Wer selbst eingereicht hat, sieht keine Knöpfe (canDecide)']}
        />
    );
}

const MITTEILUNGEN: AppNotification[] = [
    { id: '1', title: 'Neuer Termin: Elternabend 3a', text: 'Donnerstag, 18.03.2027, 19:30', time: 'vor 5 Min.', module: 'planner' },
    { id: '2', title: 'Pensen 27/28 freigegeben', time: 'vor 1 Std.', module: 'staffing' },
    { id: '3', title: 'Glossar: 3 neue Begriffe', time: 'gestern', module: 'glossary', read: true },
];

export function AufgabeneingangSeite() {
    const [mitteilungen, setMitteilungen] = useState(MITTEILUNGEN);
    const [meldung, melden] = useMeldung();
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Eingang «Für Sie»">
                        <TaskInbox
                            tasks={[
                                { id: '1', kind: 'approve', title: 'Pensenplanung SJ 27/28', module: 'staffing', moduleLabel: 'EduKSX-Staffing', from: 'von Anna Muster', due: '2027-03-20', dueLabel: 'bis 20.03.2027', onOpen: () => melden('Öffnet die Freigabe in EduKSX-Staffing') },
                                { id: '2', kind: 'sign', title: 'Arbeitsvertrag Lea Beispiel', module: 'sign', moduleLabel: 'EduKSX-Sign', due: '2027-03-12', dueLabel: 'bis 12.03.2027', overdue: true, onOpen: () => melden('Öffnet das Dokument in EduKSX-Sign') },
                                { id: '3', kind: 'todo', title: 'Schulraumprognose aktualisieren', module: 'flow', moduleLabel: 'EduKSX-Flow', from: 'Ablauf Schulraumplanung, Schritt 3', due: '2027-04-30', dueLabel: 'bis 30.04.2027' },
                                { id: '4', kind: 'review', title: 'Monatsübersicht Februar visieren', module: 'time', moduleLabel: 'EduKSX-Time', from: 'von Ben Beispiel' },
                            ]}
                        />
                        {meldung}
                    </Example>
                    <Example label="Glocke in der Kopfzeile">
                        <div className="flex items-center justify-end gap-2 rounded-md border border-border p-2">
                            <span className="mr-auto text-sm text-muted-foreground">Kopfzeile (Ausschnitt)</span>
                            <NotificationBell notifications={mitteilungen} onMarkAllRead={() => setMitteilungen(mitteilungen.map((m) => ({ ...m, read: true })))} onShowAll={() => melden('Öffnet alle Mitteilungen')} />
                        </div>
                    </Example>
                </div>
            }
            code={`
import { TaskInbox, NotificationBell } from '@eduksx/ui';

<TaskInbox tasks={[{ id: '1', kind: 'sign', title: 'Arbeitsvertrag', module: 'sign', moduleLabel: 'EduKSX-Sign', due: '2027-03-12', dueLabel: 'bis 12.03.2027', overdue: true, onOpen }]} />
<NotificationBell notifications={mitteilungen} onMarkAllRead={…} onShowAll={…} />
`}
            pruefen={['Aufgaben nach Frist sortiert, überfällig mit Symbol und Text', 'Filter nach Art', 'Glocke: Zahl ungelesener auch für Bildschirmleser, Liste mit Tastatur', '«Alle als gelesen markieren» setzt den Zähler zurück']}
        />
    );
}

export function SollIstSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Zeit (EduKSX-Time)" className="grid gap-3 sm:grid-cols-2">
                        <TargetActual label="Heute" target={8.4} actual={9} unit="h" hours />
                        <TargetActual label="Woche 11" target={42} actual={38.5} unit="h" hours />
                    </Example>
                    <Example label="Ressourcen (EduKSX-Staffing)" className="grid gap-3 sm:grid-cols-2">
                        <TargetActual label="Kantonale VZE" target={24.8} actual={25.3} unit="VZE" higherIs="bad" tolerance={0.1} labels={{ target: 'Budget', actual: 'Verbrauch' }} />
                        <TargetActual label="Gestaltungspool" target={120} actual={118} unit="Lektionen" higherIs="bad" tolerance={2} labels={{ target: 'Budget', actual: 'Verbrauch' }} />
                    </Example>
                    <Example label="Kompakt in Tabellen" className="grid gap-1 text-sm">
                        <div>
                            Anna Muster: <TargetActual compact label="Pensum Anna Muster" target={80} actual={84} unit="%" higherIs="bad" />
                        </div>
                        <div>
                            Ben Beispiel: <TargetActual compact label="Pensum Ben Beispiel" target={100} actual={100} unit="%" />
                        </div>
                    </Example>
                </div>
            }
            code={`
import { TargetActual, formatHours } from '@eduksx/ui';

<TargetActual label="Heute" target={8.4} actual={9} unit="h" hours />            // Saldo +0:36 h
<TargetActual label="Kantonale VZE" target={24.8} actual={25.3} unit="VZE" higherIs="bad" tolerance={0.1} labels={{ target: 'Budget', actual: 'Verbrauch' }} />
<TargetActual compact label="Pensum" target={80} actual={84} unit="%" higherIs="bad" />
`}
            pruefen={['Reihenfolge Soll · Ist · Saldo, Einheit immer sichtbar', 'Saldo mit Vorzeichen und Wort («Überschuss», «fehlt», «im Rahmen»)', 'Farbe nur zusätzlich; Toleranz gilt als ausgeglichen', 'Stunden als h:mm']}
        />
    );
}

const ROLLEN = [
    { id: 'gv', label: 'Gemeindeversammlung', short: 'GV' },
    { id: 'sp', label: 'Schulpflege', short: 'SP' },
    { id: 'sl', label: 'Schulleitung', short: 'SL' },
    { id: 'sv', label: 'Schulverwaltung', short: 'SV' },
    { id: 'lp', label: 'Lehrpersonen', short: 'LP' },
];
const AUFGABEN = [
    { id: 't1', label: 'Budget Schule', group: 'Finanzen' },
    { id: 't2', label: 'Jahresrechnung', group: 'Finanzen' },
    { id: 't3', label: 'Anstellung Lehrperson', group: 'Personal' },
    { id: 't4', label: 'Pensenplanung', group: 'Personal' },
    { id: 't5', label: 'Klassenbildung', group: 'Schulbetrieb' },
];
const ZUORDNUNG: Record<string, Record<string, string | undefined>> = {
    t1: { gv: 'E', sp: 'A', sl: 'M', sv: 'V' },
    t2: { gv: 'E', sp: 'A', sv: 'V' },
    t3: { sp: 'E', sl: 'A', sv: 'V' },
    t4: { sp: 'E', sl: 'A', sv: 'V', lp: 'M' },
    t5: { sp: 'E', sl: 'A,V', lp: 'M' },
};

export function FunktionendiagrammSeite() {
    const [werte, setWerte] = useState(ZUORDNUNG);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Bearbeitbar">
                        <ResponsibilityMatrix caption="Funktionendiagramm Schule (Beispiel)" roles={ROLLEN} tasks={AUFGABEN} values={werte} onChange={(t, r, v) => setWerte({ ...werte, [t]: { ...werte[t], [r]: v } })} />
                    </Example>
                    <Example label="Nur lesen">
                        <ResponsibilityMatrix caption="Funktionendiagramm Finanzen (nur lesen)" roles={ROLLEN} tasks={AUFGABEN.slice(0, 2)} values={ZUORDNUNG} />
                    </Example>
                </div>
            }
            code={`
import { ResponsibilityMatrix } from '@eduksx/ui';

<ResponsibilityMatrix caption="Funktionendiagramm" roles={[{ id: 'sp', label: 'Schulpflege', short: 'SP' }, …]}
  tasks={[{ id: 't1', label: 'Budget', group: 'Finanzen' }]} values={{ t1: { sp: 'E' } }} onChange={(task, role, code) => …} />
`}
            pruefen={['Legende A/E/V/M über der Tabelle', 'Kürzel als Text, leere Zelle «–»', 'Klick bzw. Leertaste schaltet A → E → V → M → leer', 'Kopf und erste Spalte bleiben beim Scrollen; Handy waagrecht scrollbar']}
        />
    );
}

const ORDNER: FolderNode[] = [
    {
        id: 'ablage',
        name: 'Meine Ablage',
        count: 2,
        children: [
            { id: 'vertraege', name: 'Verträge', count: 3, children: [{ id: 'v2027', name: '2027', count: 1 }] },
            { id: 'briefe', name: 'Elternbriefe', count: 2 },
            { id: 'erhalten', name: 'Unterzeichnet erhalten', count: 0 },
        ],
    },
];
const DATEIEN: Record<string, FileEntry[]> = {
    ablage: [
        { id: 'a1', name: 'Notizen Teamsitzung.docx', type: 'Word', size: 24_576, modified: '10.03.2027' },
        { id: 'a2', name: 'Klassenliste 2b.xlsx', type: 'Excel', size: 18_432, modified: '02.03.2027' },
    ],
    vertraege: [
        { id: 'v1', name: 'Arbeitsvertrag Lea Beispiel.pdf', type: 'PDF', size: 182_000, modified: '14.03.2027', badge: <Badge variant="info">in Unterschrift</Badge> },
        { id: 'v2', name: 'Arbeitsvertrag Ben Beispiel_sign.pdf', type: 'PDF', size: 240_000, modified: '01.02.2027', badge: <Badge variant="success">signiert</Badge> },
        { id: 'v3', name: 'Vorlage Arbeitsvertrag.docx', type: 'Word', size: 42_000, modified: '12.01.2027' },
    ],
    v2027: [{ id: 'y1', name: 'Pensenvereinbarung 27-28.pdf', type: 'PDF', size: 96_000, modified: '15.03.2027' }],
    briefe: [
        { id: 'b1', name: 'Elternbrief März.pdf', type: 'PDF', size: 1_240_000, modified: '05.03.2027' },
        { id: 'b2', name: 'Elternbrief Lager.pdf', type: 'PDF', size: 860_000, modified: '20.02.2027' },
    ],
};

export function AblageSeite() {
    const [ordner, setOrdner] = useState('vertraege');
    const [meldung, melden] = useMeldung();
    const name = (id: string, liste = ORDNER): string | undefined => {
        for (const n of liste) {
            if (n.id === id) return n.name;
            const k = n.children && name(id, n.children);
            if (k) return k;
        }
    };
    return (
        <BausteinSeite
            beispiele={
                <Example label="Ordnerbaum und Dateien (EduKSX-Sign)" className="space-y-3">
                    <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
                        <FolderTree label="Ordner" folders={ORDNER} selected={ordner} onSelect={setOrdner} defaultExpanded={['ablage', 'vertraege']} onDropFiles={(id, f) => melden(`${f.length} Datei(en) in «${name(id)}» abgelegt`)} />
                        <FileList
                            caption={`Dateien in ${name(ordner)}`}
                            files={DATEIEN[ordner] ?? []}
                            onOpen={(id) => melden(`Öffnet ${id}`)}
                            actions={(f) => (
                                <MoreMenu
                                    label={`Aktionen für ${f.name}`}
                                    items={[
                                        { id: 'oeffnen', label: 'Öffnen', onSelect: () => melden(`Öffnet ${f.name}`) },
                                        { id: 'verschieben', label: 'Verschieben …', onSelect: () => melden('Verschieben gewählt') },
                                        { id: 'unterschreiben', label: 'Zur Unterschrift senden', onSelect: () => melden('Signaturprozess gewählt') },
                                        { id: 'loeschen', label: 'Löschen', destructive: true, separatorBefore: true, onSelect: () => melden('Löschen fragt nach') },
                                    ]}
                                />
                            )}
                            empty="Dieser Ordner ist leer. Dateien hierher ziehen oder «Hochladen» wählen."
                        />
                    </div>
                    {meldung}
                </Example>
            }
            code={`
import { FolderTree, FileList, MoreMenu } from '@eduksx/ui';

<FolderTree label="Ordner" folders={baum} selected={id} onSelect={setId} defaultExpanded={['ablage']} onDropFiles={(ordner, dateien) => …} />
<FileList caption="Dateien in Verträge" files={dateien} onOpen={oeffnen} actions={(f) => <MoreMenu items={…} />} />
`}
            pruefen={['Baum: Pfeiltasten auf/ab, rechts öffnet, links schliesst, Enter wählt', 'Zahl der Dateien je Ordner', 'Dateiliste mit Typ, Grösse (kB/MB), Datum', 'Leerer Ordner mit Hinweis']}
        />
    );
}

export function AbgleichSeite() {
    const [zustand, setZustand] = useState<SyncState>('saved');
    const zustaende: Record<SyncState, string> = { saved: 'Gespeichert', saving: 'Speichert', offline: 'Offline', conflict: 'Konflikt', error: 'Fehler' };
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Alle Zustände" className="grid gap-2">
                        <SyncStatus state="saved" savedAt="10:20" />
                        <SyncStatus state="saving" />
                        <SyncStatus state="offline" pending={3} />
                        <SyncStatus state="conflict" onResolve={() => undefined} />
                        <SyncStatus state="error" onRetry={() => undefined} />
                        <span className="inline-flex items-center gap-2 text-sm">
                            Kompakt (Handy): <SyncStatus state="offline" pending={3} compact />
                        </span>
                    </Example>
                    <Example label="Zustand wechseln (wird angesagt)" className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(zustaende) as SyncState[]).map((z) => (
                                <Button key={z} size="sm" variant={z === zustand ? 'default' : 'outline'} aria-pressed={z === zustand} onClick={() => setZustand(z)}>
                                    {zustaende[z]}
                                </Button>
                            ))}
                        </div>
                        <SyncStatus state={zustand} savedAt="10:20" pending={2} onRetry={() => setZustand('saving')} onResolve={() => setZustand('saved')} />
                    </Example>
                    <Example label="App installieren" className="flex flex-wrap items-center gap-3">
                        <InstallAppButton appName="EduKSX-Time" forcePlatform="ios" />
                        <span className="text-xs text-muted-foreground">Im Beispiel immer sichtbar (iPhone-Anleitung); im Modul nur, wenn der Browser die Installation anbietet.</span>
                    </Example>
                </div>
            }
            code={`
import { SyncStatus, InstallAppButton } from '@eduksx/ui';

<SyncStatus state={online ? (speichert ? 'saving' : 'saved') : 'offline'} savedAt="10:20" pending={warteschlange.length} onRetry={…} onResolve={…} />
<InstallAppButton appName="EduKSX-Time" />
`}
            pruefen={['Jeder Zustand mit Symbol und Text', 'Offline zeigt Zahl wartender Änderungen', 'Fehler und Konflikt mit Aktion, werden sofort angesagt', 'App installieren nur, wenn möglich; iPhone mit Anleitung']}
        />
    );
}

const MD = `## Neuigkeiten in Version 0.10.0

Die Seitenleiste kann jetzt **eingeklappt** werden. Details im [Changelog](https://github.com/MarkusKeller8200/EduKSX-UI/blob/main/CHANGELOG.md).

- Neue Fachbausteine: *Freigabeweg*, *Aufgabeneingang*
- Einstellungen unter \`Erscheinungsbild\`

> Hinweis: HTML wie <b>fett</b> bleibt Text.`;

export function MarkdownSeite() {
    const [text, setText] = useState(MD);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Example label="Eingabe und Anzeige" className="grid gap-4 md:grid-cols-2">
                        <label className="grid gap-1 text-sm">
                            <span className="font-medium">Markdown</span>
                            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} className="rounded-md border border-input bg-background p-2 font-mono text-xs" />
                        </label>
                        <div className="rounded-md border border-border p-3">
                            <Markdown source={text} />
                        </div>
                    </Example>
                </div>
            }
            code={`
import { Markdown, TermText } from '@eduksx/ui';

<Markdown source={changelog} />
<Markdown source={antwort} headingOffset={3} renderText={(t) => <TermText text={t} />} />
`}
            pruefen={['Überschriften, Listen, fett/kursiv, Code, Zitate', 'HTML erscheint als Text, nie ausgeführt', 'Nur https- und mailto-Links; extern in neuem Tab', '«#» wird h2 (Seitengliederung)']}
        />
    );
}

export function LoeschenSeite() {
    const [meldung, melden] = useMeldung();
    return (
        <BausteinSeite
            beispiele={
                <Example label="Löschen mit Rückfrage" className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <DeleteButton itemName="Elternbrief März" itemKind="Dokument" consequence="Auch die 2 Anhänge werden gelöscht. Das lässt sich nicht rückgängig machen." onDelete={() => melden('Gelöscht (Beispiel)')} />
                        <span className="inline-flex items-center gap-1 text-sm">
                            In Tabellenzeilen: <DeleteButton iconOnly itemName="Termin Elternabend" itemKind="Termin" onDelete={() => melden('Termin gelöscht (Beispiel)')} />
                        </span>
                        <DeleteButton itemName="Wartet" onDelete={() => new Promise((r) => setTimeout(r, 1200)).then(() => melden('Nach Warten gelöscht'))} />
                    </div>
                    {meldung}
                </Example>
            }
            code={`
import { DeleteButton } from '@eduksx/ui';

<DeleteButton itemName="Elternbrief März" itemKind="Dokument" consequence="Auch die 2 Anhänge …" onDelete={loeschen} />
<DeleteButton iconOnly itemName={zeile.titel} onDelete={() => api.delete(zeile.id)} />   // Promise: Knopf lädt
`}
            pruefen={['Immer Rückfrage mit Namen des Objekts', 'Fokus zuerst auf «Abbrechen», Esc bricht ab', 'Symbolknopf mit Namen im Tooltip/aria-label', 'Bei Promise lädt der Knopf']}
        />
    );
}

export function KurzbezeichnungSeite() {
    const [breite, setBreite] = useState(160);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Breite ändern" className="space-y-3">
                    <Slider label="Breite der Spalte" unit="px" min={24} max={240} value={breite} onValueChange={setBreite} className="max-w-sm" />
                    <div className="grid gap-1 text-sm">
                        {[
                            ['Schulleitung', 'SL'],
                            ['Schuljahr 2027/28', 'SJ 27/28'],
                            ['Deutsch als Zweitsprache', 'DaZ'],
                        ].map(([lang, kurz]) => (
                            <div key={lang} className="overflow-hidden rounded border border-border px-2 py-1" style={{ width: breite }}>
                                <FitLabel text={lang} short={kurz} />
                            </div>
                        ))}
                    </div>
                </Example>
            }
            code={`
import { FitLabel } from '@eduksx/ui';

<FitLabel text="Schulleitung" short="SL" />   // Kurzform, wenn das Elternelement zu schmal ist
`}
            pruefen={['Kurzform erscheint erst, wenn die Langform nicht passt', 'Langform im Tooltip und für Bildschirmleser', 'Kurzformen aus Daten/Glossar, nicht geraten']}
        />
    );
}

function EntwicklerBeispiel() {
    return (
        <div className="grid gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                    <h2 className="text-lg font-semibold">Entwickler · EduKSX-Staffing</h2>
                    <p className="text-sm text-muted-foreground">Schnittstelle Version 1.2 · OpenAPI 3.1</p>
                </div>
                <a className="text-sm text-link underline underline-offset-4" href="#/muster-entwickler">
                    openapi.yaml herunterladen
                </a>
            </div>
            <Tabs
                label="Entwickler-Bereiche"
                tabs={[
                    {
                        id: 'api',
                        title: 'Schnittstelle',
                        content: (
                            <div className="grid gap-4">
                                <section className="grid gap-2">
                                    <h3 className="font-semibold">Personen</h3>
                                    <ApiEndpoint method="GET" path="/staffing/v1/persons" summary="Personen eines Schuljahrs" permission="staffing.read" parameters={[{ name: 'schoolYear', in: 'query', type: 'integer', required: true, description: 'Startjahr, z. B. 2027 für SJ 27/28' }]} response={'{\n  "items": [{ "id": "p-1", "shortName": "ABC", "employmentRate": 80 }]\n}'} defaultOpen />
                                    <ApiEndpoint method="POST" path="/staffing/v1/persons" summary="Person anlegen" permission="staffing.write" request={'{ "shortName": "XYZ", "firstName": "Lea", "lastName": "Beispiel" }'} response={'{ "id": "p-2" }'} />
                                    <ApiEndpoint method="DELETE" path="/staffing/v1/persons/{id}" summary="Person löschen" permission="staffing.admin" parameters={[{ name: 'id', in: 'path', type: 'string', required: true }]} />
                                </section>
                                <section className="grid gap-2">
                                    <h3 className="font-semibold">Freigaben</h3>
                                    <ApiEndpoint method="PATCH" path="/staffing/v1/approvals/{id}" summary="Freigeben oder ablehnen" permission="staffing.approve" request={'{ "decision": "approve", "comment": "" }'} />
                                </section>
                            </div>
                        ),
                    },
                    { id: 'daten', title: 'Datenmodell', content: <p className="text-sm text-muted-foreground">Tabellen und Felder nach DB-Standard (englische Namen, deutsche Beschreibungen), z. B. als Tabelle oder Diagramm.</p> },
                    { id: 'anforderungen', title: 'Anforderungen', content: <p className="text-sm text-muted-foreground">Anforderungskatalog mit Prüfpunkten (Pflichtenheft), je Punkt Status.</p> },
                ]}
            />
        </div>
    );
}

export function MusterEntwicklerSeite() {
    return (
        <MusterSeite
            abschnitt="§3.16"
            beispiel={<EntwicklerBeispiel />}
            aufbau={[
                'Kopf: Modulname, Version der Schnittstelle, Link auf die OpenAPI-Datei',
                'Reiter Schnittstelle, Datenmodell, Anforderungen',
                'Schnittstelle gruppiert nach Ressource, je Aufruf ApiEndpoint mit Methode als Text, Pfad, Berechtigung, Beispiel',
                'Interaktive Referenz (Scalar, Swagger UI) darf das Modul zusätzlich einbinden, nicht im Paket',
            ]}
            code={`
import { Tabs, ApiEndpoint } from '@eduksx/ui';

<Tabs label="Entwickler-Bereiche" tabs={[{ id: 'api', title: 'Schnittstelle', content: <ApiEndpoint method="GET" path="/staffing/v1/persons" summary="…" /> }, …]} />
`}
            pruefen={['Methode als Text (nicht nur Farbe)', 'Beispiele kopierbar, nur erfundene Daten', 'Aufklappen mit Tastatur', 'Handy: lange Pfade brechen um']}
        />
    );
}
