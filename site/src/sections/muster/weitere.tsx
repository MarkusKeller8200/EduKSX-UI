import { useMemo, useState, type ReactNode } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { EmptyState, PageHeader } from '../../../../src/components/card';
import { ColumnMapping, guessMapping, missingTargets, parseCsv, type ColumnMap, type ImportTarget } from '../../../../src/components/column-mapping';
import { normalizeSearch } from '../../../../src/components/combobox';
import { AlertDialog } from '../../../../src/components/dialog';
import { Field, FieldGroup, Input, NativeSelect, SettingRow } from '../../../../src/components/field';
import { FileDrop } from '../../../../src/components/file-upload';
import { FormActions } from '../../../../src/components/form-page';
import { SearchField } from '../../../../src/components/input-group';
import { Item, ItemList } from '../../../../src/components/item';
import { RadioGroup } from '../../../../src/components/radio-group';
import { Switch } from '../../../../src/components/switch';
import { SearchSymbol } from '../../../../src/components/symbols';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { ToastProvider, useToast } from '../../../../src/components/toast';
import { ToggleGroup } from '../../../../src/components/toggle';
import { Wizard } from '../../../../src/components/wizard';
import { MusterSeite, useHinweis } from './muster-seite';

/* Seitenmuster Einstellungen, Suchtreffer, Import/Export (KONZEPT-OBERFLAECHE 3.13–3.15, #149). Erfundene Daten. */

// ——— Einstellungen ———

function EinstellungenInhalt() {
    const { toast } = useToast();
    const [mails, setMails] = useState(true);
    const [begriffe, setBegriffe] = useState(true);
    const [start, setStart] = useState('liste');
    const leer = { server: 'smtp.schule.example', port: '587', absender: 'geraete@schule.example' };
    const [mail, setMail] = useState(leer);
    const [mailGespeichert, setMailGespeichert] = useState(leer);
    const [speichert, setSpeichert] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [loeschen, setLoeschen] = useState(false);
    const dirty = JSON.stringify(mail) !== JSON.stringify(mailGespeichert);
    const sofort = (text: string) => toast({ title: text, variant: 'success' });

    return (
        <div className="grid gap-5">
            <PageHeader title="Einstellungen Geräteverwaltung" description="Persönliche Einstellungen gelten nur für dich; Einstellungen des Moduls für alle." />
            <FieldGroup title="Persönlich" description="Gilt sofort, ohne Speichern.">
                <div>
                    <SettingRow label="E-Mail bei neuen Ausleihen" hint="Eine Nachricht je Ausleihe an deine Adresse.">
                        <Switch
                            checked={mails}
                            onCheckedChange={(v) => (setMails(v), sofort(v ? 'E-Mails eingeschaltet' : 'E-Mails ausgeschaltet'))}
                            label={<span className="sr-only">E-Mail bei neuen Ausleihen</span>}
                        />
                    </SettingRow>
                    <SettingRow label="Begriffe hervorheben" hint="Begriffe aus dem Glossar mit Erklärung.">
                        <Switch checked={begriffe} onCheckedChange={(v) => (setBegriffe(v), sofort(v ? 'Begriffe werden hervorgehoben' : 'Begriffe nicht mehr hervorgehoben'))} label={<span className="sr-only">Begriffe hervorheben</span>} />
                    </SettingRow>
                    <SettingRow label="Startansicht" labelId="es-start">
                        <NativeSelect aria-labelledby="es-start" value={start} onChange={(e) => (setStart(e.target.value), sofort('Startansicht gespeichert'))} className="w-44">
                            <option value="liste">Liste</option>
                            <option value="kacheln">Kacheln</option>
                        </NativeSelect>
                    </SettingRow>
                </div>
            </FieldGroup>
            <form
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!/^\d+$/.test(mail.port)) return setFehler('Port als Zahl angeben, z. B. 587.');
                    setFehler(null);
                    setSpeichert(true);
                    window.setTimeout(() => (setSpeichert(false), setMailGespeichert(mail), sofort('Mailserver gespeichert')), 500);
                }}
            >
                <FieldGroup title="Mailserver (für alle)" description="Gilt erst nach «Speichern».">
                    <div className="grid items-start gap-4 sm:grid-cols-[1fr_8rem]">
                        <Field label="Server" required>
                            <Input value={mail.server} onChange={(e) => setMail({ ...mail, server: e.target.value })} />
                        </Field>
                        <Field label="Port" required error={fehler ?? undefined}>
                            <Input inputMode="numeric" value={mail.port} onChange={(e) => setMail({ ...mail, port: e.target.value })} />
                        </Field>
                    </div>
                    <Field label="Absender" required>
                        <Input type="email" value={mail.absender} onChange={(e) => setMail({ ...mail, absender: e.target.value })} />
                    </Field>
                    <FormActions dirty={dirty} saving={speichert} onCancel={dirty ? () => (setMail(mailGespeichert), setFehler(null)) : undefined} cancelLabel="Verwerfen" />
                </FieldGroup>
            </form>
            <FieldGroup title="Gefahrenzone">
                <SettingRow label="Alle Ausleihen löschen" hint="Löscht den ganzen Verlauf der Ausleihen. Nicht rückgängig zu machen.">
                    <Button variant="destructive" onClick={() => setLoeschen(true)}>
                        Alle löschen …
                    </Button>
                </SettingRow>
            </FieldGroup>
            <AlertDialog open={loeschen} onOpenChange={setLoeschen} title="Alle Ausleihen löschen?" description="Der Verlauf aller Ausleihen wird gelöscht." confirmLabel="Löschen" onConfirm={() => void sofort('Beispiel: nichts gelöscht')} />
        </div>
    );
}

// ——— Suchtreffer ———

type Treffer = { id: string; art: 'Geräte' | 'Personen' | 'Dokumente' | 'Seiten'; titel: string; text: string; ort: string };
const TREFFER: Treffer[] = [
    { id: 't1', art: 'Geräte', titel: 'Laptop 02', text: 'Ausgeliehen, Ladegerät fehlt', ort: 'EduKSX-Inventory' },
    { id: 't2', art: 'Geräte', titel: 'Laptop 05', text: 'Bereit, Schulhaus Süd', ort: 'EduKSX-Inventory' },
    { id: 't3', art: 'Personen', titel: 'Alex Beispiel', text: 'Lehrperson, hat Laptop 02 ausgeliehen', ort: 'EduKSX-Registry' },
    { id: 't4', art: 'Dokumente', titel: 'Nutzungsregeln Laptops', text: 'Regeln für die Ausleihe von Laptops an Klassen', ort: 'EduKSX-Codex' },
    { id: 't5', art: 'Dokumente', titel: 'Checkliste Rückgabe', text: 'Laptop, Ladegerät und Hülle prüfen', ort: 'EduKSX-Codex' },
    { id: 't6', art: 'Seiten', titel: 'Laptops ausgeben', text: 'Assistent für die Ausgabe an eine Klasse', ort: 'EduKSX-Inventory' },
];
const ARTEN = ['Alle', 'Geräte', 'Personen', 'Dokumente', 'Seiten'] as const;

/** Suchbegriff hervorheben mit <mark> (nicht nur Farbe: Bildschirmleser lesen «markiert»). */
function Hervorheben({ text, q }: { text: string; q: string }) {
    const n = normalizeSearch(q);
    if (!n) return <>{text}</>;
    const t = normalizeSearch(text);
    const teile: ReactNode[] = [];
    let i = 0;
    let pos = t.indexOf(n);
    while (pos >= 0 && n) {
        teile.push(text.slice(i, pos), <mark key={pos} className="rounded-sm bg-warning-soft px-0.5 text-foreground">{text.slice(pos, pos + n.length)}</mark>);
        i = pos + n.length;
        pos = t.indexOf(n, i);
    }
    teile.push(text.slice(i));
    return <>{teile}</>;
}

function SuchtrefferBeispiel() {
    const [q, setQ] = useState('laptop');
    const [art, setArt] = useState<(typeof ARTEN)[number]>('Alle');
    const alle = useMemo(() => {
        const n = normalizeSearch(q);
        return n ? TREFFER.filter((t) => normalizeSearch(`${t.titel} ${t.text}`).includes(n)) : [];
    }, [q]);
    const gezeigt = art === 'Alle' ? alle : alle.filter((t) => t.art === art);
    const gruppen = ARTEN.slice(1).filter((a) => gezeigt.some((t) => t.art === a));
    return (
        <div className="grid gap-4">
            <PageHeader title="Alle Treffer" description="Volle Trefferliste aus der Suche (Ctrl/⌘ K): «Alle Treffer anzeigen» oder Enter ohne Auswahl." />
            <Field label="Suchen">
                <SearchField value={q} onValueChange={setQ} />
            </Field>
            <div className="hidden sm:block">
                <ToggleGroup
                    label="Art der Treffer"
                    value={art}
                    onChange={setArt}
                    options={ARTEN.map((a) => ({ value: a, label: `${a} (${a === 'Alle' ? alle.length : alle.filter((t) => t.art === a).length})` }))}
                />
            </div>
            <Field label="Art der Treffer" className="sm:hidden">
                <NativeSelect value={art} onChange={(e) => setArt(e.target.value as (typeof ARTEN)[number])}>
                    {ARTEN.map((a) => (
                        <option key={a} value={a}>{`${a} (${a === 'Alle' ? alle.length : alle.filter((t) => t.art === a).length})`}</option>
                    ))}
                </NativeSelect>
            </Field>
            <p role="status" className="text-sm text-muted-foreground">
                {q.trim() ? `${gezeigt.length} ${gezeigt.length === 1 ? 'Treffer' : 'Treffer'} für «${q.trim()}»` : 'Suchbegriff eingeben.'}
            </p>
            {q.trim() && gezeigt.length === 0 && (
                <EmptyState
                    icon={<SearchSymbol />}
                    title="Nichts gefunden"
                    description="Schreibweise prüfen, einen kürzeren Begriff versuchen oder «Alle» wählen."
                    action={art !== 'Alle' ? <Button variant="outline" onClick={() => setArt('Alle')}>In allen suchen</Button> : undefined}
                />
            )}
            {gruppen.map((g) => (
                <section key={g} className="grid gap-2">
                    <h2 className="typo-h3">{g}</h2>
                    <ItemList label={g}>
                        {gezeigt
                            .filter((t) => t.art === g)
                            .map((t) => (
                                <Item key={t.id} variant="plain" href="#/muster-suchtreffer" title={<Hervorheben text={t.titel} q={q} />} description={<Hervorheben text={t.text} q={q} />} meta={t.ort} />
                            ))}
                    </ItemList>
                </section>
            ))}
        </div>
    );
}

// ——— Import/Export ———

const ZIELE: ImportTarget[] = [
    { key: 'name', label: 'Name', required: true, aliases: ['Gerät', 'Bezeichnung'] },
    { key: 'art', label: 'Art', required: true, aliases: ['Typ', 'Kategorie'], hint: 'Laptop, Tablet oder Beamer' },
    { key: 'inventar', label: 'Inventarnummer', required: true, aliases: ['Inventar', 'Inv-Nr', 'InvNr'] },
    { key: 'ort', label: 'Standort', aliases: ['Ort', 'Raum'] },
    { key: 'notiz', label: 'Notiz', aliases: ['Bemerkung'] },
];
const BEISPIEL_CSV = `Bezeichnung;Typ;Inv-Nr;Raum;Bemerkung
Laptop 07;Laptop;INV-2025-007;Zimmer 12;
Laptop 08;Laptop;INV-2025-008;Zimmer 12;neu
Tablet E;Tablet;INV-2025-021;Bibliothek;
Tablet F;Tablett;INV-2025-022;Bibliothek;Art falsch geschrieben
Beamer Zimmer 5;Beamer;;Zimmer 5;Inventarnummer fehlt
Laptop 09;Laptop;INV-2025-009;Zimmer 3;`;

type Zeile = { nr: number; werte: Record<string, string>; fehler: string[] };

function pruefeZeilen(daten: string[][], map: ColumnMap): Zeile[] {
    return daten.map((z, i) => {
        const werte = Object.fromEntries(ZIELE.map((t) => [t.key, map[t.key] === null || map[t.key] === undefined ? '' : (z[map[t.key] as number] ?? '').trim()]));
        const fehler: string[] = [];
        for (const t of ZIELE) if (t.required && !werte[t.key]) fehler.push(`${t.label} fehlt`);
        if (werte.art && !['Laptop', 'Tablet', 'Beamer'].includes(werte.art)) fehler.push(`Art «${werte.art}» unbekannt`);
        if (werte.inventar && !/^INV-\d{4}-\d{3}$/.test(werte.inventar)) fehler.push('Inventarnummer nicht im Format INV-JJJJ-NNN');
        return { nr: i + 2, werte, fehler };
    });
}

function herunterladen(name: string, text: string) {
    const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvFeld = (s: string) => (/[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

function ImportBeispiel() {
    const [dateien, setDateien] = useState<File[]>([]);
    const [roh, setRoh] = useState<string[][] | null>(null);
    const [map, setMap] = useState<ColumnMap>({});
    const [schritt, setSchritt] = useState(0);
    const [rueckfrage, setRueckfrage] = useState(false);
    const [ergebnis, setErgebnis] = useState<number | null>(null);
    const laden = (text: string) => {
        const z = parseCsv(text);
        setRoh(z);
        setMap(guessMapping(z[0] ?? [], ZIELE));
    };
    const kopf = roh?.[0] ?? [];
    const zeilen = useMemo(() => (roh ? pruefeZeilen(roh.slice(1), map) : []), [roh, map]);
    const gueltig = zeilen.filter((z) => z.fehler.length === 0);
    const fehlerhaft = zeilen.filter((z) => z.fehler.length > 0);
    const neu = () => (setDateien([]), setRoh(null), setMap({}), setSchritt(0), setErgebnis(null));

    if (ergebnis !== null)
        return (
            <div className="grid gap-3">
                <Alert variant="success">{ergebnis === 1 ? '1 Gerät importiert.' : `${ergebnis} Geräte importiert.`} (Beispiel, nichts gespeichert.)</Alert>
                {fehlerhaft.length > 0 && <p className="text-sm">{fehlerhaft.length} Zeilen nicht importiert: Fehlerliste herunterladen, korrigieren und erneut importieren.</p>}
                <div className="flex flex-wrap gap-2">
                    {fehlerhaft.length > 0 && (
                        <Button variant="outline" onClick={() => herunterladen('geraete-fehler.csv', [[...kopf, 'Fehler'].join(';'), ...fehlerhaft.map((z) => [...(roh?.[z.nr - 1] ?? []), z.fehler.join(', ')].map(csvFeld).join(';'))].join('\r\n'))}>
                            Fehlerliste herunterladen
                        </Button>
                    )}
                    <Button onClick={neu}>Neuer Import</Button>
                </div>
            </div>
        );

    return (
        <>
            <Wizard
                label="Geräte importieren"
                step={schritt}
                onStepChange={setSchritt}
                finishLabel={fehlerhaft.length ? `${gueltig.length} von ${zeilen.length} importieren` : 'Importieren'}
                onFinish={() => {
                    if (gueltig.length === 0) throw new Error('Keine gültige Zeile zum Importieren.');
                    if (fehlerhaft.length) setRueckfrage(true);
                    else setErgebnis(gueltig.length);
                }}
                steps={[
                    {
                        id: 'datei',
                        title: 'Datei wählen',
                        validate: () => (!roh ? 'CSV-Datei wählen oder das Beispiel laden.' : roh.length < 2 ? 'Die Datei enthält keine Datenzeilen.' : null),
                        content: (
                            <div className="grid gap-3">
                                <FileDrop
                                    files={dateien}
                                    accept=".csv,text/csv"
                                    typeLabel="CSV"
                                    maxSize={1024 * 1024}
                                    onFilesChange={(f) => {
                                        setDateien(f);
                                        if (f[0]) f[0].text().then(laden);
                                        else setRoh(null);
                                    }}
                                />
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <Button variant="outline" size="sm" onClick={() => (setDateien([]), laden(BEISPIEL_CSV))}>
                                        Beispieldatei laden
                                    </Button>
                                    <Button variant="link" onClick={() => herunterladen('geraete-vorlage.csv', ZIELE.map((t) => t.label).join(';') + '\r\n')}>
                                        Vorlage herunterladen
                                    </Button>
                                    {roh && <span className="text-muted-foreground">{roh.length - 1} Zeilen gelesen</span>}
                                </div>
                            </div>
                        ),
                    },
                    {
                        id: 'spalten',
                        title: 'Spalten zuordnen',
                        validate: () => {
                            const m = missingTargets(ZIELE, map);
                            return m.length ? `Spalte wählen für: ${m.map((t) => t.label).join(', ')}.` : null;
                        },
                        content: (
                            <div className="grid gap-2">
                                <p className="text-sm text-muted-foreground">Vorschlag nach den Spaltennamen der Datei; bitte prüfen.</p>
                                <ColumnMapping headers={kopf} targets={ZIELE} mapping={map} onMappingChange={setMap} sample={roh?.[1]} />
                            </div>
                        ),
                    },
                    {
                        id: 'pruefen',
                        title: 'Prüfen',
                        content: (
                            <div className="grid gap-3">
                                <p role="status" className="flex flex-wrap gap-2 text-sm">
                                    <Badge variant="success">{gueltig.length} gültig</Badge>
                                    <Badge variant={fehlerhaft.length ? 'destructive' : 'outline'}>{fehlerhaft.length} mit Fehlern</Badge>
                                </p>
                                <Table scrollLabel="Vorschau der Zeilen">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Zeile</TableHead>
                                            {ZIELE.map((t) => (
                                                <TableHead key={t.key}>{t.label}</TableHead>
                                            ))}
                                            <TableHead>Prüfung</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {zeilen.map((z) => (
                                            <TableRow key={z.nr} data-state={z.fehler.length ? 'invalid' : undefined}>
                                                <TableCell className="tabular-nums">{z.nr}</TableCell>
                                                {ZIELE.map((t) => (
                                                    <TableCell key={t.key}>{z.werte[t.key] || '–'}</TableCell>
                                                ))}
                                                <TableCell className="min-w-48">{z.fehler.length ? <span className="font-medium text-destructive-foreground">Fehler: {z.fehler.join(', ')}</span> : 'in Ordnung'}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        ),
                    },
                ]}
            />
            <AlertDialog
                open={rueckfrage}
                onOpenChange={setRueckfrage}
                tone="default"
                title={`${gueltig.length} von ${zeilen.length} Zeilen importieren?`}
                description={`${fehlerhaft.length} Zeilen haben Fehler und werden nicht importiert. Du kannst sie danach als Fehlerliste herunterladen.`}
                confirmLabel="Importieren"
                onConfirm={() => setErgebnis(gueltig.length)}
            />
        </>
    );
}

function ExportBeispiel() {
    const [format, setFormat] = useState('csv');
    const [umfang, setUmfang] = useState('alle');
    const [hinweis, melden] = useHinweis();
    const heute = new Date().toISOString().slice(0, 10);
    return (
        <div className="grid gap-4">
            <RadioGroup
                legend="Format"
                value={format}
                onChange={setFormat}
                orientation="horizontal"
                options={[
                    { value: 'csv', label: 'CSV (Excel)' },
                    { value: 'xlsx', label: 'Excel (XLSX)', disabled: true },
                    { value: 'pdf', label: 'PDF', disabled: true },
                ]}
                hint="XLSX und PDF folgen später."
            />
            <RadioGroup
                legend="Umfang"
                value={umfang}
                onChange={setUmfang}
                options={[
                    { value: 'alle', label: 'Alle Geräte (12)' },
                    { value: 'filter', label: 'Nach aktuellem Filter (5)' },
                    { value: 'auswahl', label: 'Nur Auswahl (2)' },
                ]}
            />
            <p className="text-sm text-muted-foreground">
                Datei: <code>eduksx-inventory-{heute}.csv</code>
            </p>
            <div>
                <Button
                    onClick={() => {
                        herunterladen(`eduksx-inventory-${heute}.csv`, ZIELE.map((t) => t.label).join(';') + '\r\nLaptop 01;Laptop;INV-2023-001;Zimmer 12;\r\n');
                        melden('Export heruntergeladen (Beispiel mit einer Zeile).');
                    }}
                >
                    Exportieren
                </Button>
            </div>
            {hinweis}
        </div>
    );
}

function ImportExportBeispiel() {
    const [teil, setTeil] = useState<'import' | 'export'>('import');
    return (
        <div className="grid gap-4">
            <PageHeader title="Geräte importieren und exportieren" />
            <ToggleGroup
                label="Richtung"
                value={teil}
                onChange={setTeil}
                options={[
                    { value: 'import', label: 'Importieren' },
                    { value: 'export', label: 'Exportieren' },
                ]}
            />
            {teil === 'import' ? <ImportBeispiel /> : <ExportBeispiel />}
        </div>
    );
}

export function MusterEinstellungenSeite() {
    return (
        <MusterSeite
            abschnitt="§3.13"
            beispiel={
                <ToastProvider>
                    <EinstellungenInhalt />
                </ToastProvider>
            }
            aufbau={[
                'Gruppen mit Überschrift (FieldGroup), je Einstellung eine SettingRow',
                'Schalter und einfache Auswahl gelten sofort und melden kurz «… gespeichert» (Toast) – O13',
                'Gruppen mit Eingaben oder Folgen (Mailserver) mit eigenem Speichern (FormActions); nie gemischt',
                'Persönlich und «für alle» getrennt beschriftet; Gefährliches zuunterst mit Rückfrage',
            ]}
            code={`
import { FieldGroup, SettingRow, Switch, FormActions, useToast } from '@eduksx/ui';

<FieldGroup title="Persönlich" description="Gilt sofort, ohne Speichern.">
  <SettingRow label="E-Mail bei neuen Ausleihen">
    <Switch checked={mails} onCheckedChange={(v) => { setMails(v); toast({ title: 'Gespeichert', variant: 'success' }); }} label={<span className="sr-only">E-Mail bei neuen Ausleihen</span>} />
  </SettingRow>
</FieldGroup>
<form onSubmit={speichern}>
  <FieldGroup title="Mailserver (für alle)" description="Gilt erst nach «Speichern».">… <FormActions dirty={dirty} /></FieldGroup>
</form>
`}
            pruefen={['Schalter: kurze Meldung, kein Speichern-Knopf', 'Mailserver ändern: «Ungespeicherte Änderungen», «Verwerfen» setzt zurück, Port «abc» zeigt Fehler', '«Alle löschen …» fragt nach']}
        />
    );
}

export function MusterSuchtrefferSeite() {
    return (
        <MusterSeite
            abschnitt="§3.14"
            beispiel={<SuchtrefferBeispiel />}
            aufbau={[
                'Volle Trefferseite aus der Suche (CommandPalette, §3.1): «Alle Treffer anzeigen» oder Enter ohne Auswahl',
                'Suchfeld mit der Eingabe; Filter nach Art mit Anzahl (Handy: Auswahl statt Leiste)',
                'Treffer gruppiert nach Art, Suchbegriff hervorgehoben mit <mark>, Modul als Zusatz',
                'Keine Treffer: Hinweis mit Vorschlägen und «In allen suchen»; nur Treffer, die die Person sehen darf',
            ]}
            code={`
import { SearchField, ToggleGroup, ItemList, Item, EmptyState } from '@eduksx/ui';

<SearchField value={q} onValueChange={setQ} />
<ToggleGroup label="Art der Treffer" value={art} onChange={setArt} options={[{ value: 'Alle', label: 'Alle (6)' }, …]} />
<p role="status">6 Treffer für «laptop»</p>
<h2>Geräte</h2>
<ItemList label="Geräte"><Item title={<mark>Laptop</mark> …} meta="EduKSX-Inventory" /></ItemList>
`}
            pruefen={['Begriff ändern: Anzahl und Hervorhebung passen', 'Filter «Personen» bei «laptop» und «xyz»: Leerzustand mit «In allen suchen»']}
        />
    );
}

export function MusterImportExportSeite() {
    return (
        <MusterSeite
            abschnitt="§3.15"
            beispiel={<ImportExportBeispiel />}
            aufbau={[
                'Import als Assistent: Datei wählen → Spalten zuordnen → Prüfen → Ergebnis',
                'Datei: FileDrop mit Typ und Grösse, Vorlage zum Herunterladen; CSV mit Semikolon, Komma oder Tabulator',
                'Spalten: ColumnMapping mit Vorschlag nach Spaltennamen, Pflichtfelder markiert',
                'Prüfen: Vorschau, Zählung gültig/mit Fehlern, Grund je Zeile',
                'Fehlerhafte Zeilen: gültige erst nach Rückfrage importieren, Fehlerliste als CSV (O15)',
                'Export: Format, Umfang, Dateiname eduksx-<modul>-JJJJ-MM-TT.csv',
            ]}
            code={`
import { Wizard, FileDrop, ColumnMapping, parseCsv, guessMapping, missingTargets, AlertDialog } from '@eduksx/ui';

const zeilen = parseCsv(await datei.text());
const [map, setMap] = useState(guessMapping(zeilen[0], ZIELE));
<ColumnMapping headers={zeilen[0]} targets={ZIELE} mapping={map} onMappingChange={setMap} sample={zeilen[1]} />
// validate: () => missingTargets(ZIELE, map).length ? 'Spalte wählen für …' : null
`}
            pruefen={['«Beispieldatei laden»: Zuordnung ist vorgeschlagen, 4 gültig, 2 mit Fehlern', 'Pflichtfeld auf «– Spalte wählen –»: «Weiter» zeigt den Fehler', '«4 von 6 importieren» fragt nach; danach Fehlerliste herunterladen', 'Eigene CSV-Datei hochladen (mit Semikolon oder Komma)']}
        />
    );
}
