import { useState, type CSSProperties } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button } from '../../../src/components/button';
import { DataTable, type DataColumn, type DataRow } from '../../../src/components/data-table';
import { AlertDialog } from '../../../src/components/dialog';
import { Checkbox, Field, Textarea } from '../../../src/components/field';
import { verzeichnis } from '../menue';
import { ENTRIES, hatLebenszyklus, titelMitCode } from '../registry';
import { uebernahmen, type Punkt } from '../uebernahmen';
import { GITHUB_TEXTE, stand, standName, standNachGithub, usePrototypen, VERSION_STATUS_LABELS, type ProtoDaten, type Version } from '../versionen';
import { UebernahmenModule } from './uebernahmen';

type Zeile = DataRow & {
    titel: string;
    nummer: string;
    bereich: string;
    untergruppe: string;
    /** Name mit Code-Name, damit die Suche beide findet */
    baustein: string;
    code?: string;
    status: string;
    verbindlich: string;
    inArbeit: string;
    ueberarbeitung: number;
    wuensche: number;
    offen: boolean;
};

/** «25.12.2026» → «2026-12-25», damit nach Datum sortiert wird; ohne Datum zuerst. */
const sortDatum = (text: string) => /(\d\d)\.(\d\d)\.(\d{4})/.exec(text)?.slice(1).reverse().join('-') ?? '';

/** In der Tabelle nur das Datum, der Spaltentitel sagt den Rest. */
const kurz = (v: Version) => standName(v).replace('Stand vom ', '');

function zeileVon({ entry, nummer, bereich, untergruppe }: ReturnType<typeof verzeichnis>[number], daten: ProtoDaten, offen: Punkt[]): Zeile {
    const s = stand(entry.id, daten);
    return {
        id: entry.id,
        titel: entry.title,
        nummer,
        bereich,
        untergruppe,
        baustein: titelMitCode(entry),
        code: entry.code,
        status: VERSION_STATUS_LABELS[(s.offen ?? s.verbindlich)?.status ?? 'entwicklung'],
        verbindlich: s.verbindlich ? kurz(s.verbindlich) : '–',
        inArbeit: s.offen ? `${kurz(s.offen)} · ${VERSION_STATUS_LABELS[s.offen.status]}` : '–',
        ueberarbeitung: offen.filter((p) => p.bausteine.includes(entry.id)).length,
        wuensche: s.wuensche.filter((w) => !w.version).length,
        offen: Boolean(s.offen),
    };
}

const anzahlOffen = (n: number) => (n > 0 ? `${n} offen` : 'keine');

const SPALTEN: DataColumn<Zeile>[] = [
    { key: 'nummer', label: 'Nr.', width: 58 },
    {
        key: 'baustein',
        label: 'Baustein',
        width: 204,
        card: 'title',
        cell: (z) => (
            <span className="inline-flex flex-wrap items-baseline gap-x-2 whitespace-normal">
                <a href={`#/${z.id}`} className="font-medium text-link underline-offset-2 hover:underline">
                    {z.titel}
                </a>
                {z.code && <code className="font-mono text-xs text-muted-foreground">{z.code}</code>}
            </span>
        ),
    },
    { key: 'verbindlich', label: 'Verbindlich', width: 118, sortValue: (z) => sortDatum(z.verbindlich) },
    { key: 'inArbeit', label: 'In Arbeit', width: 112, cell: (z) => <span className="whitespace-normal">{z.inArbeit}</span>, sortValue: (z) => sortDatum(z.inArbeit) },
    { key: 'ueberarbeitung', label: 'Überarbeitung', type: 'number', width: 140, cell: (z) => anzahlOffen(z.ueberarbeitung) },
    { key: 'wuensche', label: 'Wünsche', type: 'number', width: 108, cell: (z) => anzahlOffen(z.wuensche) },
    { key: 'status', label: 'Status', type: 'select', options: [VERSION_STATUS_LABELS.entwicklung, VERSION_STATUS_LABELS.pruefung, VERSION_STATUS_LABELS.freigegeben], hidden: true },
    { key: 'bereich', label: 'Bereich', hidden: true },
    { key: 'untergruppe', label: 'Untergruppe', hidden: true },
];

/** Seite «Freigaben & Status» (KONZEPT-BAUSTEINE 6.2, eigene Seite seit #372): lokal/DEV aus dem Speicher, sonst aus stand.json. */
const anzahlText = (n: number) => (n === 1 ? '1 Baustein' : `${n} Bausteine`);

export function FreigabenSeite() {
    const { daten, freigeben } = usePrototypen();
    const [auswahl, setAuswahl] = useState<ReadonlySet<string>>(new Set());
    const [rueckfrage, setRueckfrage] = useState(false);
    const [bemerkung, setBemerkung] = useState('');
    const [fehler, setFehler] = useState('');
    const [laeuft, setLaeuft] = useState(false);
    const [antwort, setAntwort] = useState<{ ok: boolean; text: string; url?: string } | null>(null);
    const offenePunkte = uebernahmen(daten).filter((p) => !p.erledigt);
    const zeilen = verzeichnis()
        .filter((v) => hatLebenszyklus(v.entry))
        .map((v) => zeileVon(v, daten, offenePunkte));
    const offene = zeilen.filter((z) => z.offen).map((z) => z.id);
    const gewaehlt = offene.filter((id) => auswahl.has(id));
    const umschalten = (id: string) => {
        const neu = new Set(auswahl);
        if (!neu.delete(id)) neu.add(id);
        setAuswahl(neu);
    };
    const spalten: DataColumn<Zeile>[] = [
        ...(daten.schreiben
            ? [
                  {
                      key: 'auswahl',
                      label: 'Auswahl',
                      width: 80,
                      action: true,
                      cell: (z: Zeile) => z.offen && <Checkbox label={<span className="sr-only">{z.titel} auswählen</span>} checked={auswahl.has(z.id)} onChange={() => umschalten(z.id)} />,
                  },
              ]
            : []),
        ...SPALTEN,
    ];
    const oeffnen = () => {
        setBemerkung('');
        setFehler('');
        setRueckfrage(true);
    };
    const auswahlFreigeben = async () => {
        setFehler('');
        setAntwort(null);
        try {
            const r = await freigeben(gewaehlt, bemerkung);
            const titel = (key: string) => ENTRIES.find((e) => e.id === key)?.title ?? key;
            const teile = [`${anzahlText(Object.keys(r.stand).length)} freigegeben.`];
            if (r.fehler.length > 0) teile.push(`Nicht freigegeben: ${r.fehler.map((f) => `${titel(f.key)} (${f.text})`).join(' ')}`);
            if (r.github) teile.push(GITHUB_TEXTE[r.github.status]);
            if (r.githubFehler) teile.push(`Nach GitHub nicht übertragen: ${r.githubFehler}`);
            setAntwort({ ok: r.fehler.length === 0 && !r.githubFehler, text: teile.join(' '), url: r.github?.url });
            setAuswahl(new Set());
        } catch (e) {
            setFehler(e instanceof Error ? e.message : String(e));
            throw e; // Rückfrage bleibt offen
        }
    };
    const senden = async () => {
        setLaeuft(true);
        setAntwort(null);
        try {
            const r = await standNachGithub();
            setAntwort({ ok: true, text: GITHUB_TEXTE[r.status], url: r.url });
        } catch (e) {
            setAntwort({ ok: false, text: e instanceof Error ? e.message : String(e) });
        } finally {
            setLaeuft(false);
        }
    };
    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{daten.schreiben ? 'Stand aus dem Speicher des Servers.' : 'Stand aus dem Repo, nur zum Ansehen. Freigegeben wird auf dem DEV-Server; neue Freigaben erscheinen hier nach dem Merge und dem nächsten Update.'}</p>
            {daten.schreiben && (
                <div className="flex flex-wrap items-center gap-3">
                    <Button variant="outline" loading={laeuft} disabled={!daten.github} onClick={senden}>
                        Stand nach GitHub
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        {daten.github ? 'Öffnet einen Pull Request mit site/src/stand.json; Freigaben machen das selbst.' : 'Auf diesem Server ist kein GitHub-Token eingetragen.'}
                    </span>
                </div>
            )}
            {antwort && (
                <Alert variant={antwort.ok ? 'success' : 'destructive'} announce>
                    {antwort.text}
                    {antwort.url && (
                        <>
                            {' '}
                            <a href={antwort.url} className="text-link underline">
                                Pull Request öffnen
                            </a>
                        </>
                    )}
                </Alert>
            )}
            {daten.schreiben && offene.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Checkbox
                        label={`Alle auswählen (${offene.length} offen)`}
                        checked={gewaehlt.length === offene.length}
                        indeterminate={gewaehlt.length > 0 && gewaehlt.length < offene.length}
                        onChange={(e) => setAuswahl(new Set(e.target.checked ? offene : []))}
                    />
                    <Button disabled={gewaehlt.length === 0} onClick={oeffnen}>
                        Auswahl freigeben
                    </Button>
                    <span className="text-sm text-muted-foreground" role="status">
                        {gewaehlt.length > 0 ? `${anzahlText(gewaehlt.length)} gewählt` : 'Nichts gewählt'}
                    </span>
                </div>
            )}
            <AlertDialog
                open={rueckfrage}
                onOpenChange={setRueckfrage}
                tone="default"
                title={`${anzahlText(gewaehlt.length)} freigeben?`}
                description="Der offene Stand wird verbindlich, der bisherige abgelöst."
                confirmLabel="Freigeben"
                onConfirm={auswahlFreigeben}
            >
                <Field label="Bemerkung" hint="Freiwillig, steht bei jedem gewählten Baustein im Verlauf.">
                    <Textarea rows={2} maxLength={1000} value={bemerkung} onChange={(e) => setBemerkung(e.target.value)} />
                </Field>
                {fehler && (
                    <Alert variant="destructive" announce>
                        {fehler}
                    </Alert>
                )}
            </AlertDialog>
            <UebernahmenModule />
            <h2 className="typo-h2">Alle Bausteine</h2>
            {/* Neu aufbauen, sobald der Server antwortet: erst dann gibt es die Spalte «Auswahl». Die Breadcrumbs (44 px) kleben unter der Kopfzeile. */}
            <div style={{ '--tabelle-oben': 'calc(var(--kopf-hoehe, 0px) + 44px)' } as CSSProperties}>
                <DataTable
                    key={String(daten.schreiben)}
                    caption="Freigaben und Status der Bausteine"
                    columns={spalten}
                    rows={zeilen}
                    groupKeys={['bereich', 'untergruppe', 'status']}
                    defaultGroupBy="bereich"
                    storageKey="testseite-freigaben"
                    exportName="freigaben-status"
                    scroll="page"
                />
            </div>
        </div>
    );
}
