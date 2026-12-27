import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pencil } from 'lucide-react';
import { Accordion } from '../../../../src/components/accordion';
import { Avatar, AvatarGroup, Badge, CountBadge, ValueBadge } from '../../../../src/components/badge';
import { Button, IconButton } from '../../../../src/components/button';
import { Card, CardContent, CardFooter, CardHeader, EmptyState, Metric, PageHeader } from '../../../../src/components/card';
import { ModuleSymbol } from '../../../../src/components/module-symbol';
import { BarChart, DonutChart, LineChart } from '../../../../src/components/charts';
import { CodeBlock } from '../../../../src/components/code-block';
import { SearchField } from '../../../../src/components/input-group';
import { DataTable, type DataColumn, type DataRow, type DataTableGroup, type DataTableLayout, type DataTableQuery, type DataView, type SortRule, filterRows, sortRows } from '../../../../src/components/data-table';
import { Item, ItemList } from '../../../../src/components/item';
import { MeterBar, Progress } from '../../../../src/components/progress';
import { ScrollArea } from '../../../../src/components/scroll-area';
import { Switch } from '../../../../src/components/switch';
import { PictureHeader } from '../../../../src/components/picture-header';
import { DownloadSymbol, EllipsisSymbol, FileSymbol, SearchSymbol, SendSymbol } from '../../../../src/components/symbols';
import { GlossaryProvider, Term, TermText, useTermHighlight, type TermEntry } from '../../../../src/components/term';
import { Timeline } from '../../../../src/components/timeline';
import { Blockquote, Heading, InlineCode, KbdGroup, Lead, Separator, Text } from '../../../../src/components/typography';
import { Example } from '../../ui';
import { AnzahlBeispiel, KennzahlFilterBeispiel, OhneTrefferBeispiel, StatusBeispiel } from './registry-runde-2';
import { PROFILBILD } from './profilbild';
import { BausteinSeite } from './vorlage';

/* Seiten der Bausteine «Daten anzeigen» aus dem INTRANET (#138). Alle Namen und Werte erfunden. */

type Person = DataRow & { name: string; vorname: string; rolle: string; klasse: string; pensum: number; ort: string };

const ROLLEN = ['Lehrperson', 'Schulleitung', 'Verwaltung', 'ICT'];
const PERSONEN: Person[] = [
    ['Muster', 'Anna', 'Lehrperson', '1a', 80, 'Nord'],
    ['Beispiel', 'Ben', 'Lehrperson', '2b', 100, 'Süd'],
    ['Rossi', 'Chiara', 'Schulleitung', '', 60, 'Nord'],
    ['Keller', 'Dario', 'ICT', '', 40, 'Süd'],
    ['Yilmaz', 'Elif', 'Lehrperson', '3a', 55, 'Nord'],
    ['Müller', 'Fabienne', 'Verwaltung', '', 70, 'Nord'],
    ['Bernasconi', 'Gian', 'Lehrperson', '1b', 90, 'Süd'],
    ['Zürcher', 'Hanna', 'Lehrperson', '2a', 30, 'Süd'],
    ['Berisha', 'Ilir', 'Lehrperson', '3b', 100, 'Nord'],
    ['Novák', 'Jana', 'Verwaltung', '', 50, 'Süd'],
].map(([name, vorname, rolle, klasse, pensum, ort], i) => ({ id: `p${i}`, name, vorname, rolle, klasse, pensum, ort }) as Person);

const SPALTEN: DataColumn<Person>[] = [
    { key: 'name', label: 'Name' },
    { key: 'vorname', label: 'Vorname' },
    { key: 'rolle', label: 'Rolle', type: 'select', options: ROLLEN, colors: { Lehrperson: 'amber', Schulleitung: 'violet', Verwaltung: 'emerald', ICT: 'cyan' } },
    { key: 'klasse', label: 'Klasse' },
    { key: 'pensum', label: 'Pensum %', type: 'number' },
    { key: 'ort', label: 'Standort', type: 'select', options: ['Nord', 'Süd'], hidden: true },
];

type Geraet = DataRow & { nr: string; art: string; standort: string; raum: string; preis: number; jahr: number; bemerkung: string };

const ARTEN = ['Beamer', 'Drucker', 'Laptop', 'Tablet'];
const GERAETE: Geraet[] = Array.from({ length: 240 }, (_, i) => ({
    id: `g${i}`,
    nr: `G-${String(i + 1).padStart(4, '0')}`,
    art: ARTEN[(i * 7) % 4]!,
    standort: ['Schulhaus Nord', 'Schulhaus Süd', 'Verwaltung'][(i * 5) % 3]!,
    raum: `Zimmer ${101 + (i % 30)}`,
    preis: 250 + ((i * 137) % 1400),
    jahr: 2020 + (i % 7),
    bemerkung: i % 9 === 0 ? 'Netzteil fehlt, Ersatz ist bestellt und trifft nächste Woche ein' : '',
}));

const GERAETE_SPALTEN: DataColumn<Geraet>[] = [
    { key: 'nr', label: 'Gerät', pin: 'left', cell: (g) => <a href="#/tabellen" className="text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{g.nr}</a> },
    { key: 'art', label: 'Art', type: 'select', options: ARTEN },
    { key: 'standort', label: 'Standort' },
    { key: 'raum', label: 'Raum' },
    { key: 'preis', label: 'Preis CHF', type: 'number' },
    { key: 'alter', label: 'Alter', type: 'number', sortValue: (g) => 2026 - g.jahr, cell: (g) => (2026 - g.jahr === 1 ? '1 Jahr' : `${2026 - g.jahr} Jahre`) },
    { key: 'bemerkung', label: 'Bemerkung', width: 260 },
    {
        key: 'aktionen',
        label: 'Aktionen',
        action: true,
        pin: 'right',
        cell: (g) => (
            <Button variant="ghost" size="sm" aria-label={`Ausleihen: ${g.nr}`}>
                Ausleihen
            </Button>
        ),
    },
];

type Konto = DataRow & { name: string; mail: string; organisation: string; rolle: string; status: string; anmeldung: string; angelegt: string };

const KONTO_ROLLEN = ['Redaktion', 'Admin', 'Leserecht'];
const KONTEN: Konto[] = PERSONEN.concat(PERSONEN).map((p, i) => ({
    id: `k${i}`,
    name: `${p.vorname} ${p.name}`,
    mail: `konto${i + 1}@schule.example`,
    organisation: ['Schule Nord', 'Schule Süd', 'Verwaltung'][i % 3]!,
    rolle: KONTO_ROLLEN[i % 3]!,
    status: i % 7 === 3 ? 'gesperrt' : 'aktiv',
    anmeldung: `${String((i % 27) + 1).padStart(2, '0')}.11.2026`,
    angelegt: `${String((i % 27) + 1).padStart(2, '0')}.08.2025`,
}));

/** «TT.MM.JJJJ» sortierbar */
const datumswert = (d: string) => Number(d.split('.').reverse().join(''));

const KONTO_SPALTEN: DataColumn<Konto>[] = [
    { key: 'name', label: 'Name', pin: 'left', width: 180 },
    { key: 'mail', label: 'E-Mail', width: 220 },
    { key: 'organisation', label: 'Organisation', width: 150 },
    { key: 'rolle', label: 'Rolle', type: 'select', options: KONTO_ROLLEN, colors: { Admin: 'ci-violet', Redaktion: 'ci-blue' }, width: 130 },
    { key: 'anmeldung', label: 'Letzte Anmeldung', sortValue: (k) => datumswert(k.anmeldung), width: 160 },
    { key: 'angelegt', label: 'Angelegt', sortValue: (k) => datumswert(k.angelegt), width: 120, card: 'hidden' },
    { key: 'aktionen', label: 'Aktionen', action: true, pin: 'right', cell: (k) => <IconButton label={`Bearbeiten: ${k.name}`} icon={<Pencil />} size="icon-sm" /> },
];

const KONTO_FILTER = ['Aktive', 'Alle', 'Gesperrte', 'Neue'] as const;

function Benutzerliste() {
    const [filter, setFilter] = useState<(typeof KONTO_FILTER)[number]>('Aktive');
    const zeilen = KONTEN.filter((k) => filter === 'Alle' || (filter === 'Aktive' ? k.status === 'aktiv' : filter === 'Gesperrte' ? k.status === 'gesperrt' : k.id.length > 2));
    return (
        <DataTable
            caption="Benutzer (erfundene Beispieldaten)"
            columns={KONTO_SPALTEN}
            rows={zeilen}
            exportable={false}
            groupKeys={['organisation', 'rolle']}
            groupsCollapsed
            storageKey="testseite-benutzer"
            scroll="page"
            toolbarStart={KONTO_FILTER.map((f) => (
                <Button key={f} variant="outline" size="sm" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f}
                </Button>
            ))}
        />
    );
}

type Ausleihe = DataRow & { geraet: string; person: string; art: string; zubehoer: string[]; von: string | null; bis: string | null; kaution: number | null };

const ZUBEHOER = ['Ladegerät', 'Hülle', 'Maus', 'Stift'];
const AUSLEIHEN: Ausleihe[] = (
    [
        ['Laptop 02', 'Anna Muster', 'Laptop', ['Ladegerät', 'Hülle'], '2027-03-01', '2027-03-19', 50],
        ['Laptop 05', 'Ben Beispiel', 'Laptop', ['Ladegerät'], '2027-03-08', '2027-03-26', 50],
        ['Tablet 11', 'Chiara Rossi', 'Tablet', ['Stift', 'Hülle'], '2027-03-10', null, null],
        ['Beamer 01', 'Dario Keller', 'Beamer', [], '2027-03-12', '2027-03-12', 0],
        ['Tablet 07', 'Elif Yilmaz', 'Tablet', ['Stift'], '2027-02-22', '2027-04-02', 20],
        ['Drucker 03', 'Fabienne Müller', 'Drucker', [], '2027-01-11', null, null],
    ] as const
).map(([geraet, person, art, zubehoer, von, bis, kaution], i) => ({ id: `a${i}`, geraet, person, art, zubehoer: [...zubehoer], von, bis, kaution }));

const AUSLEIHE_SPALTEN: DataColumn<Ausleihe>[] = [
    { key: 'geraet', label: 'Gerät' },
    { key: 'person', label: 'Person' },
    { key: 'art', label: 'Art', type: 'select', options: ARTEN },
    { key: 'zubehoer', label: 'Zubehör', type: 'multi', options: ZUBEHOER, colors: { Ladegerät: 'amber', Hülle: 'sky', Maus: 'violet', Stift: 'emerald' } },
    { key: 'von', label: 'Von', type: 'date' },
    { key: 'bis', label: 'Rückgabe', type: 'date' },
    { key: 'kaution', label: 'Kaution CHF', type: 'number' },
];

function WieExcel() {
    const [rows, setRows] = useState(AUSLEIHEN);
    const [views, setViews] = useState<DataView[]>([{ id: 'offen', label: 'Ohne Rückgabe', conditions: [{ key: 'bis', op: 'empty' }] }]);
    const [gemahnt, setGemahnt] = useState('');
    return (
        <div className="grid gap-2">
            <DataTable
                caption="Ausleihen (erfundene Beispieldaten)"
                columns={AUSLEIHE_SPALTEN}
                rows={rows}
                onRowsChange={setRows}
                createRow={() => ({ id: `n${Date.now()}`, geraet: '', person: '', art: '', zubehoer: [], von: null, bis: null, kaution: null })}
                filterBuilder
                reorderable
                resizable
                views={views}
                onViewsChange={setViews}
                rowMenu={(r) => [{ id: 'mahnen', label: 'Erinnerung senden', icon: <SendSymbol />, onSelect: () => setGemahnt(`Beispiel: Erinnerung an ${r.person || 'niemanden'}, nichts gesendet`) }]}
                exportName="ausleihen"
            />
            <p role="status" className="min-h-5 text-sm text-muted-foreground">
                {gemahnt}
            </p>
        </div>
    );
}

const SERVER_SPALTEN = GERAETE_SPALTEN.filter((c) => ['nr', 'art', 'standort', 'raum', 'preis'].includes(c.key));

/** Ersatz für einen Server: antwortet verzögert und liefert nur die verlangte Seite. */
function VomServer() {
    const [antwort, setAntwort] = useState<{ rows: Geraet[]; total: number }>({ rows: [], total: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const scheitert = useRef(false);
    const warten = useRef(0);
    const laden = (q: DataTableQuery) => {
        window.clearTimeout(warten.current);
        setLoading(true);
        warten.current = window.setTimeout(() => {
            setLoading(false);
            if (scheitert.current) {
                scheitert.current = false;
                return setError('Der Server antwortet nicht. Die Liste zeigt den letzten Stand.');
            }
            setError('');
            const treffer = sortRows(filterRows(GERAETE, SERVER_SPALTEN, q.search, q.filters), q.sort, SERVER_SPALTEN);
            setAntwort({ rows: treffer.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: treffer.length });
        }, 600);
    };
    useEffect(() => () => window.clearTimeout(warten.current), []);
    return (
        <DataTable
            caption="Geräte vom Server (erfundene Beispieldaten)"
            columns={SERVER_SPALTEN}
            rows={antwort.rows}
            loading={loading}
            error={error}
            server={{ total: antwort.total, pageSize: 25, onQuery: laden }}
            toolbar={
                <Button variant="outline" size="sm" onClick={() => (scheitert.current = true)}>
                    Nächstes Laden scheitert
                </Button>
            }
        />
    );
}

const DARSTELLUNGEN = [
    { value: 'table', label: 'Tabelle' },
    { value: 'list', label: 'Liste' },
    { value: 'cards', label: 'Karten' },
] as const;

function Darstellungen() {
    const [layout, setLayout] = useState<DataTableLayout>('cards');
    const [sort, setSort] = useState<SortRule[]>([{ key: 'preis', dir: 'desc' }]);
    return (
        <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
                {DARSTELLUNGEN.map((d) => (
                    <Button key={d.value} variant="outline" size="sm" aria-pressed={layout === d.value} onClick={() => setLayout(d.value)}>
                        {d.label}
                    </Button>
                ))}
                <Button variant="ghost" size="sm" onClick={() => setSort([{ key: 'nr', dir: 'asc' }])}>
                    Nach Gerät sortieren
                </Button>
            </div>
            <DataTable caption="Geräte in drei Darstellungen (erfundene Beispieldaten)" columns={GERAETE_SPALTEN} rows={GERAETE.slice(0, 12)} layout={layout} sort={sort} onSortChange={setSort} exportName="geraete" />
        </div>
    );
}

type Begriff = { id: string; begriff: string; erklaerung: string; kategorien: string[] };
const BEGRIFFE: Begriff[] = [
    { id: 'b1', begriff: 'Übertritt', erklaerung: 'Wechsel von der Primarstufe in die Sekundarstufe. Grundlage sind Zeugnis, Beobachtungen und das Gespräch mit den Eltern.', kategorien: ['schule', 'verwaltung'] },
    { id: 'b2', begriff: 'Pensum', erklaerung: 'Anzahl Lektionen, die eine Lehrperson pro Woche unterrichtet, meist in Prozent angegeben.', kategorien: ['verwaltung'] },
    { id: 'b3', begriff: 'Förderplanung', erklaerung: 'Vereinbarte Ziele und Schritte für Lernende mit besonderem Bedarf, regelmässig überprüft.', kategorien: ['schule'] },
    { id: 'b4', begriff: 'Schulgemeinde', erklaerung: 'Körperschaft, die für die Volksschule in ihrem Gebiet zuständig ist.', kategorien: ['verwaltung'] },
];
const BEGRIFF_SPALTEN: DataColumn<Begriff>[] = [
    { key: 'begriff', label: 'Begriff', width: 160 },
    { key: 'erklaerung', label: 'Erklärung', wrap: true },
];
const BEGRIFF_GRUPPEN: DataTableGroup[] = [
    { key: 'verwaltung', label: 'Verwaltung', rowIds: BEGRIFFE.filter((b) => b.kategorien.includes('verwaltung')).map((b) => b.id) },
    { key: 'schule', label: 'Schule', rowIds: BEGRIFFE.filter((b) => b.kategorien.includes('schule')).map((b) => b.id) },
];

/** Die Seite sucht und gruppiert selbst; die Tabelle meldet, was sichtbar ist. */
function VonAussen() {
    const [suche, setSuche] = useState('');
    const [sichtbar, setSichtbar] = useState<Begriff[]>([]);
    return (
        <div className="grid gap-3">
            <SearchField aria-label="Begriffe suchen" value={suche} onValueChange={setSuche} groupClassName="max-w-sm" />
            <DataTable caption="Begriffe (erfundene Beispieldaten)" columns={BEGRIFF_SPALTEN} rows={BEGRIFFE} search={suche} searchable={false} filterable={false} columnPicker={false} exportable={false} groups={BEGRIFF_GRUPPEN} onVisibleRowsChange={setSichtbar} />
            <p className="text-sm text-muted-foreground">Für den Export der Seite: {sichtbar.map((b) => b.begriff).join(', ') || 'nichts'}</p>
        </div>
    );
}

export function TabellenSeite() {
    const [rows, setRows] = useState(PERSONEN);
    return (
        <BausteinSeite
            beispiele={
                <>
                <Example label="Bearbeitbare Tabelle (Personen)">
                    <DataTable
                        caption="Personen (erfundene Beispieldaten)"
                        columns={SPALTEN}
                        rows={rows}
                        onRowsChange={setRows}
                        selectable
                        exportName="personen"
                        views={[
                            { id: 'lp', label: 'Lehrpersonen nach Pensum', filters: { rolle: 'Lehrperson' }, sort: [{ key: 'pensum', dir: 'desc' }] },
                            { id: 'ort', label: 'Mit Standort', columns: ['name', 'vorname', 'rolle', 'ort'], sort: [{ key: 'ort', dir: 'asc' }, { key: 'name', dir: 'asc' }] },
                        ]}
                    />
                </Example>
                <Example label="Bearbeiten wie in Excel">
                    <WieExcel />
                </Example>
                <Example label="Laden Seite für Seite">
                    <VomServer />
                </Example>
                <OhneTrefferBeispiel />
                <Example label="Gruppen, Spaltenbreiten und stehende Spalten">
                    <DataTable
                        caption="Geräte (erfundene Beispieldaten)"
                        columns={GERAETE_SPALTEN}
                        rows={GERAETE}
                        selectable
                        resizable
                        storageKey="testseite-geraete"
                        groupKeys={['art', 'standort']}
                        defaultGroupBy="art"
                        exportName="geraete"
                    />
                </Example>
                <Example label="Benutzerliste mit eigenen Filtern, ohne Export">
                    {/* auf der Testseite kleben auch die Breadcrumbs (44 px) unter der Kopfzeile */}
                    <div style={{ '--tabelle-oben': 'calc(var(--kopf-hoehe, 0px) + 44px)' } as CSSProperties}>
                        <Benutzerliste />
                    </div>
                </Example>
                <Example label="Suche und Gruppen von aussen, Umbruch in der Zelle">
                    <VonAussen />
                </Example>
                <Example label="Tabelle, Liste oder Karten">
                    <Darstellungen />
                </Example>
                </>
            }
            code={`
import { DataTable, type DataColumn } from '@eduksx/ui';

const spalten: DataColumn<Person>[] = [
  { key: 'name', label: 'Name' },
  { key: 'rolle', label: 'Rolle', type: 'select', options: ROLLEN, colors: { Lehrperson: 'amber' } },
  { key: 'pensum', label: 'Pensum %', type: 'number' },
];
<DataTable caption="Personen" columns={spalten} rows={rows} onRowsChange={setRows} selectable views={ansichten} />

// Wie in Excel: Bereiche kopieren und einfügen geht immer; dazu nach Bedarf neue Zeilen, Filter, Spalten verschieben, eigene Ansichten
const ausleihen: DataColumn<Ausleihe>[] = [
  { key: 'zubehoer', label: 'Zubehör', type: 'multi', options: ZUBEHOER },  // Wert: string[]
  { key: 'bis', label: 'Rückgabe', type: 'date' },                          // Wert: 'JJJJ-MM-TT' oder null
];
<DataTable caption="Ausleihen" columns={ausleihen} rows={rows} onRowsChange={setRows} createRow={leereZeile}
  filterBuilder reorderable views={ansichten} onViewsChange={ansichtenSpeichern} rowMenu={(r) => [{ id: 'mahnen', label: 'Erinnerung senden', onSelect: () => mahnen(r) }]} />

// Seite für Seite vom Server: Suche, Filter und Sortierung gehen als Anfrage an das Modul
<DataTable caption="Personen" columns={spalten} rows={seite.rows} loading={laedt} error={fehler}
  server={{ total: seite.total, pageSize: 50, onQuery: (anfrage) => laden(anfrage) }} />

const geraete: DataColumn<Geraet>[] = [
  { key: 'nr', label: 'Gerät', pin: 'left', cell: (g) => <Link href={g.url}>{g.nr}</Link> },
  { key: 'alter', label: 'Alter', type: 'number', sortValue: (g) => alter(g), cell: (g) => alterText(g) },
  { key: 'aktionen', label: 'Aktionen', action: true, pin: 'right', cell: (g) => <Ausleihen geraet={g} /> },
];
<DataTable caption="Geräte" columns={geraete} rows={rows} resizable storageKey="geraete" groupKeys={['art', 'standort']} />

// Eigene Filter in derselben Zeile, ohne Export, wächst mit der Seite, Gruppen anfangs zu
<DataTable caption="Benutzer" columns={konten} rows={rows} toolbarStart={<Filter />} exportable={false} scroll="page" groupKeys={['organisation']} groupsCollapsed storageKey="benutzer" />

// Karten oder Liste, Sortierung von aussen; auf dem Handy erscheinen Karten von selbst (Felder je Spalte: card)
<DataTable caption="Begriffe" columns={spalten} rows={rows} search={suche} searchable={false} filterable={false}
    columnPicker={false} groups={[{ key: 'heute', label: 'Heute', rowIds: ['b1', 'b2'] }]} onVisibleRowsChange={setSichtbar} />
<DataTable caption="Geräte" columns={geraete} rows={rows} layout={layout} sort={sort} onSortChange={setSort} />
`}
            pruefen={[
                'Suche und Filter je Spalte (Zahl auch «>50»), Anzahl Zeilen wird angesagt',
                'Klick sortiert auf/ab/aus, Umschalt+Klick fügt Stufen hinzu (Nummer neben dem Pfeil)',
                'Zelle mit Pfeiltasten wählen, lostippen oder Enter bearbeitet, Enter/Tab speichert, Esc bricht ab, Ctrl+Z',
                'Ausleihen: Bereich mit Maus oder Umschalt+Pfeil wählen, Ctrl+C, in Excel einfügen und zurück; ein Wert füllt den ganzen Bereich',
                'Ausleihen: Ctrl+Z und Ctrl+Y, Entf leert den Bereich, Ctrl+D füllt nach unten; «Nächste Woche» als Datum einfügen wird gemeldet',
                'Ausleihen: Rechtsklick auf Zelle und Spaltenkopf, Spalte ziehen, fixieren, eigene Ansicht speichern und löschen',
                'Ausleihen: Filter «Rückgabe ist leer» ODER «Kaution liegt zwischen 10 und 30» zeigt drei Zeilen',
                'Geräte vom Server: Suche, Filter und Sortierung wirken über alle 240 Zeilen und beginnen auf Seite 1',
                'Geräte vom Server: «Nächstes Laden scheitert», Seite wechseln, «Nochmals versuchen»',
                'Spalten ein-/ausblenden, Ansicht wählen, Export als CSV öffnet in Excel richtig',
                'Spalte mit Maus und Pfeiltasten breiter ziehen, neu laden: Breite und Sortierung bleiben; Doppelklick passt an den Inhalt an',
                'Schmales Fenster, seitlich scrollen: erste und letzte Spalte bleiben sichtbar (Handy: nur die erste)',
                'Gruppieren: Zwischenzeilen mit Anzahl, auf- und zuklappen, Sortieren wirkt in der Gruppe',
                'Handy: Benutzerliste zeigt Karten; Person suchen und über den Stift bearbeiten, ohne seitlich zu scrollen',
                'Handy: «Anzeige» öffnet Sortieren, Gruppieren, Filter und Felder; Suche ohne Treffer zeigt den Hinweis ganz',
                'PC: Benutzerliste mit Suche, vier Filtern, Gruppieren und Spalten in einer Zeile; schmaler ziehen: zuerst nur Symbole, dann Umbruch',
                'Benutzerliste: kein Knopf «Export», nur der Scrollbalken der Seite; Gruppierung wählen, neu laden: noch gewählt, Gruppen anfangs zu',
                'Tabelle, Liste und Karten zeigen dieselben Geräte in derselben Reihenfolge; «Nach Gerät sortieren» ausserhalb wirkt in allen',
                'Kopfzeile bleibt beim Scrollen stehen; einfache Tabelle für kurze Listen: Baustein «Tabelle»',
            ]}
        />
    );
}

export function TextSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Typografie" className="grid gap-4">
                    <Heading level={1}>Mitteilung an alle</Heading>
                    <Lead>Die Einleitung fasst in einem Satz zusammen, worum es geht.</Lead>
                    <Heading level={2}>Ablauf</Heading>
                    <Text>
                        Fliesstext in Grundgrösse. Den Befehl <InlineCode>start.ps1</InlineCode> im Ordner ausführen und mit <KbdGroup keys={['Ctrl', 'K']} /> die Suche öffnen.
                    </Text>
                    <ul className="list-disc pl-6 marker:text-muted-foreground">
                        <li>Listen mit Punkten für Aufzählungen</li>
                        <li>Nummern nur, wenn die Reihenfolge zählt</li>
                    </ul>
                    <Blockquote cite="Anna Muster">Kurze Zitate setzen sich mit einer Linie ab.</Blockquote>
                    <Separator />
                    <Heading level={3}>Nebeninformation</Heading>
                    <Text size="small" muted>
                        Leiser und kleiner Text für Hinweise, Quellen und Stand.
                    </Text>
                    <Heading level={4}>Überschrift Ebene 4</Heading>
                </Example>
            }
            code={`
import { Heading, Lead, Text, InlineCode, KbdGroup, Blockquote, Separator, Prose } from '@eduksx/ui';

<Heading level={1}>Mitteilung</Heading>
<Lead>Einleitung …</Lead>
<Text>… <InlineCode>start.ps1</InlineCode> … <KbdGroup keys={['Ctrl', 'K']} /></Text>
<Prose dangerouslySetInnerHTML={{ __html: html }} />  {/* Text aus Markdown */}
`}
            pruefen={['H1 nur einmal je Seite, keine Ebene übersprungen', 'Zeilenlänge höchstens etwa 70 Zeichen', 'Code und Tasten nicht übersetzt, gut lesbar in hell, dunkel, Kontrast', 'Grundlage: Seite «Typografie» unter Grundlagen (Schriften, Grössen)']}
        />
    );
}

export function EintragSeite() {
    const aktionen = (name: string) => (
        <Button variant="ghost" size="icon-sm" aria-label={`Aktionen für ${name}`}>
            <EllipsisSymbol />
        </Button>
    );
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Liste mit Trennlinien">
                        <ItemList label="Personen">
                            {PERSONEN.slice(0, 3).map((p) => (
                                <Item key={p.id} variant="plain" media={<Avatar name={`${p.vorname} ${p.name}`} size="lg" />} title={`${p.vorname} ${p.name}`} description={`${p.rolle}${p.klasse ? `, Klasse ${p.klasse}` : ''}`} meta={`${p.pensum} %`} actions={aktionen(p.vorname)} href="#" />
                            ))}
                        </ItemList>
                    </Example>
                    <Example label="Mit Kennzeichen und Aktionen" className="grid gap-2">
                        <ul className="grid gap-2">
                            <Item media={<FileSymbol />} title={<>Reglement Mediennutzung <Badge variant="success">Freigegeben</Badge></>} description="PDF, 240 KB, geändert am 03.12.2026" actions={<Button variant="outline" size="sm">Öffnen</Button>} />
                            <Item variant="muted" media={<FileSymbol />} title={<>Entwurf Elternbrief <Badge variant="secondary">Entwurf</Badge></>} description="Gedämpfte Variante für Nebeninformation" />
                        </ul>
                    </Example>
                    <Example label="Aufgaben mit Status">
                        <ItemList label="Offene Aufgaben">
                            <Item media={<Avatar name="Anna Muster" size="lg" colored />} title="Zuteilung der Klasse 1a prüfen" description="Zwei Plätze sind noch frei" status={<Badge variant="warning">offen</Badge>} href="#" />
                            <Item media={<Avatar name="Ben Beispiel" size="lg" colored />} title="Übertritt bestätigen" description="Wartet auf die Schulleitung" status={<Badge variant="info">in Arbeit</Badge>} href="#" />
                            <Item media={<FileSymbol />} title="Klassenliste an das Sekretariat" description="PDF, 120 KB" status={<Badge variant="success">erledigt</Badge>} />
                        </ItemList>
                    </Example>
                </div>
            }
            code={`
import { Item, ItemList, Avatar } from '@eduksx/ui';

<ItemList label="Personen">
  <Item variant="plain" media={<Avatar name="Anna Muster" />} title="Anna Muster" description="Lehrperson" meta="80 %" actions={…} href="/personen/1" />
  <Item title="Zuteilung prüfen" status={<Badge variant="warning">offen</Badge>} href="/aufgaben/7" />
</ItemList>
`}
            pruefen={['Ganzer Eintrag klickbar, Aktionen bleiben eigene Ziele', 'Beschreibung einzeilig gekürzt; Zusatzangabe erst ab Tablet, Status auch auf dem Handy', 'Trennlinien zwischen den Einträgen, Avatar rund', 'Aktionsknöpfe mit Namen («Aktionen für Anna»)']}
        />
    );
}

/** Landschaft als Beispielbild, hell und dunkel; echte Bilder liefert das Modul. */
const landschaft = (himmel: string, sonne: string, hinten: string, vorne: string) =>
    `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice"><rect width="800" height="400" fill="${himmel}"/><circle cx="560" cy="120" r="52" fill="${sonne}"/><path d="M0 290 L180 150 L330 270 L500 130 L700 280 L800 210 V400 H0Z" fill="${hinten}"/><path d="M0 340 Q220 260 430 330 T800 310 V400 H0Z" fill="${vorne}"/></svg>`)}`;
const BILD_HELL = landschaft('#dbeafe', '#fdba74', '#93b4d8', '#7fb08a');
const BILD_DUNKEL = landschaft('#1e293b', '#fbbf24', '#334a66', '#2f4f3c');

function KopfMitBild() {
    const [voll, setVoll] = useState(true);
    return (
        <>
            {(['campus', 'klassisch'] as const).map((stil) => (
                <Example key={stil} label={stil === 'campus' ? 'Seitenkopf mit Bild' : 'Seitenkopf mit Bild im Stil Klassisch'} className="space-y-3">
                    <PictureHeader
                        stil={stil}
                        image={BILD_HELL}
                        imageDark={BILD_DUNKEL}
                        title={voll ? 'Klasse 1a' : 'Klassen'}
                        eyebrow={voll ? 'Schulhaus Nord' : undefined}
                        back={voll ? <a href="#/karten">Zurück zu den Klassen</a> : undefined}
                        badges={voll ? <Badge variant="success">Zuteilung vollständig</Badge> : undefined}
                        action={voll ? <Button>Klasse bearbeiten</Button> : undefined}
                        tools={voll ? <IconButton label="Herunterladen" icon={<DownloadSymbol />} /> : undefined}
                    />
                    {stil === 'campus' && (
                        <Button variant="outline" size="sm" onClick={() => setVoll((v) => !v)}>
                            {voll ? 'Mit wenig Inhalt zeigen' : 'Mit viel Inhalt zeigen'}
                        </Button>
                    )}
                </Example>
            ))}
        </>
    );
}

export function KartenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Seitenkopf mit Aktion">
                        <PageHeader title="Geräte" description="Alle Geräte der Schule mit Ausleihe und Zustand." actions={<Button>Gerät erfassen</Button>} />
                    </Example>
                    <Example label="Knöpfe auf der Titelzeile">
                        <PageHeader inline title="Ausleihen" description="Alle Ausleihen dieses Schuljahres. Überfällige stehen zuoberst, zurückgegebene Geräte verschwinden nach dreissig Tagen aus der Liste." actions={<Button size="sm">Erfassen</Button>} />
                    </Example>
                    <KopfMitBild />
                    <Example label="Karte und Kennzahlen" className="grid gap-4 md:grid-cols-[2fr_1fr]">
                        <Card>
                            <CardHeader title="Offene Tickets" description="Stand heute, 08:00" action={<Button variant="ghost" size="sm">Alle</Button>} />
                            <CardContent>
                                <p>3 Tickets warten auf eine Antwort, eines davon seit mehr als zwei Tagen.</p>
                            </CardContent>
                            <CardFooter>
                                <Button variant="outline" size="sm">Ticket erfassen</Button>
                            </CardFooter>
                        </Card>
                        <div className="grid gap-3">
                            <Metric label="Lizenzen zugewiesen" value="412" change={12} changeText="seit Vormonat" />
                            <Metric label="Defekte Geräte" value="7" change={-3} changeUnit="" changeText="seit Vorwoche" higherIsBetter={false} />
                        </div>
                    </Example>
                    <Example label="Kennzahlen getönt und als Link" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Metric label="Lernende" value="36" tone="violet" href="#/karten" />
                        <Metric label="Zuteilung offen" value="4" tone="orange" href="#/karten" change={-2} changeUnit="" changeText="seit gestern" higherIsBetter={false} />
                        <Metric label="Klassen" value="12" tone="blue" href="#/karten" />
                        <Metric label="Bestätigt" value="32" tone="teal" />
                    </Example>
                    <KennzahlFilterBeispiel />
                    <Example label="Kennzahlen mit grossem Symbol" className="grid gap-3 sm:grid-cols-3">
                        <Metric label="Lernende" value="1’248" tone="violet" symbol={<ModuleSymbol name="registry" size={48} />} href="#/karten" />
                        <Metric label="Begriffe" value="412" symbol={<ModuleSymbol name="glossary" size={48} />} change={12} changeUnit="" changeText="seit Vormonat" />
                        <Metric label="Offene Tickets" value="7" icon={<FileSymbol />} />
                    </Example>
                    <Example label="Leerer Zustand">
                        <EmptyState icon={<SearchSymbol />} title="Noch keine Geräte" description="Hier erscheinen die Geräte, sobald sie erfasst oder importiert sind." action={<Button>Gerät erfassen</Button>} />
                    </Example>
                </div>
            }
            code={`
import { PageHeader, Card, CardHeader, CardContent, CardFooter, Metric, EmptyState } from '@eduksx/ui';

<PageHeader title="Geräte" description="…" actions={<Button>Gerät erfassen</Button>} />
<PageHeader inline title="Ausleihen" description="…" actions={<Button size="sm">Erfassen</Button>} />
<PictureHeader title="Klasse 1a" eyebrow="Schulhaus Nord" back={<Link …>Zurück</Link>} action={…} image={bild} imageDark={bildDunkel} />  // @eduksx/ui/experimental, immer gleich hoch
<Card><CardHeader title="Offene Tickets" /><CardContent>…</CardContent></Card>
<Metric label="Lizenzen" value="412" change={12} changeText="seit Vormonat" />
<Metric label="Zuteilung offen" value="4" tone="orange" href="/zuteilung?status=offen" />
<Metric label="Lernende" value="1’248" symbol={<ModuleSymbol name="registry" size={48} />} />
<MetricGroup label="Nach Stand filtern"><Metric label="Offen" value={2} pressed={offen} onPressedChange={setOffen} /></MetricGroup>  // MetricGroup: @eduksx/ui/experimental
<EmptyState title="Noch keine Geräte" description="…" action={…} />
`}
            pruefen={['Ein H1 je Seite im Seitenkopf, Aktion auf dem Handy unter dem Titel', 'Veränderung mit Vorzeichen und Text, nicht nur Farbe', 'Kennzahl mit Ziel: die ganze Fläche ist der Link, Fokus sichtbar', 'Leerer Zustand sagt warum und bietet den nächsten Schritt']}
        />
    );
}

export function BadgesSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Grundformen und Zähler" className="flex flex-wrap items-center gap-2">
                        <Badge>Neu</Badge>
                        <Badge variant="secondary">Entwurf</Badge>
                        <Badge variant="outline">Vorgabe</Badge>
                        <Badge variant="success">Freigegeben</Badge>
                        <Badge variant="warning">Prüfung</Badge>
                        <Badge variant="info">Hinweis</Badge>
                        <Badge variant="destructive">Fehler</Badge>
                        <span className="inline-flex items-center gap-2 text-sm">
                            Nachrichten <CountBadge count={3} label="ungelesen" />
                        </span>
                        <CountBadge count={140} label="offen" />
                    </Example>
                    <Example label="Auswahlwerte im Farbkonzept" className="flex flex-wrap items-center gap-2">
                        <ValueBadge color="amber">Entwicklung</ValueBadge>
                        <ValueBadge color="sky">Prüfung</ValueBadge>
                        <ValueBadge color="emerald">Freigegeben</ValueBadge>
                        <ValueBadge color="violet">Schulleitung</ValueBadge>
                        <ValueBadge color="ci-violet">CI Violett</ValueBadge>
                        <ValueBadge color="ci-orange">CI Orange</ValueBadge>
                        <ValueBadge color="ci-blue">CI Blau</ValueBadge>
                        <ValueBadge color="teal" dot>
                            Standort Nord
                        </ValueBadge>
                    </Example>
                    <Example label="Status in Farbe" className="flex flex-wrap items-center gap-2">
                        <Badge variant="success" colored>aktuell</Badge>
                        <Badge variant="warning" colored>zu prüfen</Badge>
                        <Badge variant="info" colored>Hinweis</Badge>
                        <Badge variant="destructive" colored>Fehler</Badge>
                    </Example>
                    <StatusBeispiel />
                    <Example label="Kennzeichen mit Erklärung" className="flex flex-wrap items-center gap-2">
                        <ValueBadge color="sky" hint="Datenschutzbeauftragte Person der Schule">DSB</ValueBadge>
                        <Badge variant="warning" colored hint="Die Redaktion hat den Eintrag noch nicht geprüft.">zu prüfen</Badge>
                        <Badge variant="outline">ohne Erklärung</Badge>
                    </Example>
                    <Example label="Avatar mit Initialen" className="flex flex-wrap items-center gap-3">
                        <Avatar name="Anna Muster" size="sm" />
                        <Avatar name="Ben Beispiel" />
                        <Avatar name="Chiara Rossi" size="lg" />
                        <Avatar name="Dario Keller" size="lg" src={PROFILBILD} />
                        <AvatarGroup names={['Anna Muster', 'Ben Beispiel', 'Chiara Rossi', 'Dario Keller', 'Elif Yilmaz', 'Fabienne Müller']} />
                    </Example>
                    <Example label="Avatar farbig" className="flex flex-wrap items-center gap-3">
                        {['Anna Muster', 'Ben Beispiel', 'Chiara Rossi', 'Dario Keller', 'Elif Yilmaz', 'Fabienne Müller'].map((n) => (
                            <Avatar key={n} name={n} size="lg" colored />
                        ))}
                    </Example>
                </div>
            }
            code={`
import { Badge, ValueBadge, CountBadge, Avatar, AvatarGroup } from '@eduksx/ui';

<Badge variant="success">Freigegeben</Badge>
<Badge variant="success" colored>aktuell</Badge>        {/* Status in Rand, Fläche und Schrift farbig */}
<StatusBadge status="active" icon={<CircleHelp />}>Mit Rückfrage</StatusBadge>   {/* @eduksx/ui/experimental */}
<ValueBadge color="ci-blue" hint="Datenschutzbeauftragte Person">DSB</ValueBadge>
<ValueBadge color={farben[wert]}>{wert}</ValueBadge>   {/* Farbe aus den Einstellungen des Moduls */}
<CountBadge count={3} label="ungelesen" />
<Avatar name="Anna Muster" src={person.bild} />
<Avatar name="Anna Muster" colored />                  {/* Farbe je Name, ohne Bedeutung */}
`}
            pruefen={['CI-Farben und Status in Farbe hell, dunkel und mit erhöhtem Kontrast lesbar', 'Kennzeichen mit Erklärung: Darüberfahren, Tab oder Antippen zeigt sie, Esc schliesst', 'Status immer mit Text, Farbe nur zusätzlich', 'Farbe der Auswahlwerte aus den Einstellungen, nie fest im Code', 'Zähler ab 100 als «99+», Bildschirmleser hört die Zahl mit Bezeichnung', 'Avatar farbig: dieselbe Person hat überall dieselbe Farbe', 'Avatar: Initialen statt Fotos von Schülerinnen und Schülern']}
        />
    );
}

export function AkkordeonSeite() {
    const fragen = [
        { id: 'a', title: 'Wie setze ich mein Passwort zurück?', content: 'Auf der Anmeldeseite «Passwort vergessen» wählen und dem Link in der E-Mail folgen.' },
        { id: 'b', title: 'Wer sieht meine Telefonnummer?', content: 'Nur Personen der eigenen Schule, und nur die Schul-Nummer.' },
        { id: 'c', title: 'Wie melde ich ein defektes Gerät?', content: 'Im Modul Tickets ein neues Ticket erfassen und die Inventarnummer angeben.' },
    ];
    const ausleihe = [
        { id: 'a', title: 'Wie lange kann ich ein Gerät ausleihen?', content: 'Höchstens vier Wochen, eine Verlängerung ist im Modul möglich.' },
        { id: 'b', title: 'Wer darf ausleihen?', content: 'Alle Lehrpersonen und Mitarbeitenden der Schule.' },
        { id: 'c', title: 'Was mache ich bei einem Verlust?', content: 'Den Verlust sofort im Modul Tickets melden.' },
    ];
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4 md:grid-cols-2">
                    <Example label="Nur einer offen">
                        <Accordion items={fragen} defaultOpen={['a']} />
                    </Example>
                    <Example label="Mehrere offen">
                        <Accordion items={ausleihe} multiple defaultOpen={['a', 'c']} />
                    </Example>
                </div>
            }
            code={`
import { Accordion } from '@eduksx/ui';

<Accordion items={[{ id: 'a', title: 'Frage', content: 'Antwort' }]} />
<Accordion items={…} multiple level={2} />
`}
            pruefen={['Überschrift ist ein Knopf in einer echten Überschrift (Bildschirmleser-Liste)', 'aria-expanded wechselt, Pfeil auf/ab, Pos1, Ende springen', 'Ein einzelner Bereich: Baustein «Umschalter und Aufklappen»']}
        />
    );
}

export function FortschrittSeite() {
    const [wert, setWert] = useState(45);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4 md:grid-cols-2">
                    <Example label="Mit Prozent" className="grid gap-3">
                        <Progress label="Import der Personen" value={wert} hint={`${Math.round((wert / 100) * 240)} von 240 Zeilen`} />
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setWert((w) => Math.max(0, w - 15))}>
                                −15
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => setWert((w) => Math.min(100, w + 15))}>
                                +15
                            </Button>
                        </div>
                    </Example>
                    <Example label="Unbestimmt (Dauer unbekannt)">
                        <Progress label="Versand wird vorbereitet" hint="Das kann einen Moment dauern." />
                    </Example>
                    <Example label="Kennzahl mit Balken" className="grid gap-4 md:col-span-2 md:grid-cols-3">
                        <MeterBar label="Lizenzen Office" value={38} max={50} />
                        <MeterBar label="Lizenzen Zeichnen" value={47} max={50} />
                        <MeterBar label="Speicher" value={100} max={100} unit="GB" />
                        <MeterBar label="Plätze Klasse 1a" value={11} max={10} />
                    </Example>
                    <AnzahlBeispiel />
                </div>
            }
            code={`
import { Progress, MeterBar } from '@eduksx/ui';

<Progress label="Import" value={45} />
<Progress label="Versand wird vorbereitet" />   {/* unbestimmt */}
<MeterBar label="Lizenzen" value={38} max={50} />

// Erledigtes: voll ist grün, nie rot
import { CountProgress, CountProgressList } from '@eduksx/ui/experimental';
<CountProgressList label="Stand nach Schulhaus"><CountProgress label="Schulhaus Nord" value={180} max={240} showPercent /></CountProgressList>
`}
            pruefen={['Erledigte: voll ist grün mit Häkchen, Zeilen stehen in gleichen Spalten', 'Prozent oder «von» als Text neben dem Balken', 'Unbestimmt ohne Wert; bei «Bewegung reduzieren» ruhig', 'Ab 90 % Warnfarbe, voll mit Text «(voll)»']}
        />
    );
}

export function DiagrammeSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4 md:grid-cols-2">
                    <Example label="Einfache Balken">
                        <BarChart title="Geräte nach Art" valueLabel="Geräte" data={[{ label: 'Laptops', value: 312 }, { label: 'Tablets', value: 184 }, { label: 'Beamer', value: 46 }, { label: 'Drucker', value: 12 }]} />
                    </Example>
                    <Example label="Zwei Werte je Zeile">
                        <BarChart title="Lizenzen" valueLabel="zugewiesen" secondaryLabel="gekauft" data={[{ label: 'Office', value: 412, secondary: 450 }, { label: 'Zeichnen', value: 47, secondary: 50 }, { label: 'Lernplattform', value: 820, secondary: 1000 }]} />
                    </Example>
                    <Example label="Verlauf als Linien">
                        <LineChart title="Tickets je Monat" labels={['Aug', 'Sep', 'Okt', 'Nov', 'Dez']} series={[{ label: 'neu', values: [24, 41, 33, 28, 19] }, { label: 'erledigt', values: [20, 35, 38, 30, 22] }]} />
                    </Example>
                    <Example label="Grosse Beträge und fehlende Monate">
                        <LineChart title="Kosten kumuliert" unit="CHF" labels={['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']} series={[{ label: 'Budget', values: [104000, 208000, 312000, 416000, 520000, 624000, 728000, 832000, 936000, 1040000, 1144000, 1248000] }, { label: 'Ist', values: [98000, 187500, 305200, 402100, 498700, null, null, null, null, null, null, null] }]} />
                    </Example>
                    <Example label="Lange Bezeichnungen über den Balken">
                        <BarChart title="Aufwand nach Konto" unit="CHF" labelPosition="top" data={[{ label: 'Lehrmittel und Verbrauchsmaterial Primarstufe', value: 184250 }, { label: 'Informatik, Unterhalt und Ersatz der Geräte', value: 184250 }, { label: 'Exkursionen', value: 8400 }]} />
                    </Example>
                    <Example label="Anteile als Ring">
                        <DonutChart title="Geräte nach Zustand" data={[{ label: 'in Betrieb', value: 498 }, { label: 'in Reparatur', value: 21 }, { label: 'ausgemustert', value: 35 }]} />
                    </Example>
                    <Example label="Ring mit Anteil in der Mitte">
                        <DonutChart title="Stand der Zuteilung" centerIndex={0} data={[{ label: 'bestätigt', value: 32, href: '#/diagramme' }, { label: 'offen', value: 4, href: '#/diagramme' }]} />
                    </Example>
                    <Example label="Säulen mit Plätzen">
                        <BarChart title="Belegung der Klassen" orientation="vertical" capacity valueLabel="belegt" secondaryLabel="Plätze" data={[{ label: '1a', value: 18, secondary: 20, href: '#/diagramme' }, { label: '1b', value: 20, secondary: 20, href: '#/diagramme' }, { label: '2a', value: 22, secondary: 20, href: '#/diagramme' }, { label: '2b', value: 12, secondary: 20, href: '#/diagramme' }]} />
                    </Example>
                    <Example label="Säulen nach Gruppen">
                        <BarChart title="Lernende je Klasse" orientation="vertical" valueLabel="Lernende" groups={['1. Klassen', '2. Klassen']} data={[{ label: '1a', value: 18, group: 0 }, { label: '1b', value: 20, group: 0 }, { label: '2a', value: 22, group: 1 }, { label: '2b', value: 12, group: 1 }]} />
                    </Example>
                    <Example label="Zu viele Säulen werden Balken">
                        <BarChart title="Lernende je Schulhaus" orientation="vertical" valueLabel="Lernende" data={[{ label: 'Schulhaus Nord', value: 212 }, { label: 'Schulhaus Süd', value: 184 }, { label: 'Schulhaus am Bach', value: 96 }, { label: 'Schulhaus Zentrum', value: 240 }, { label: 'Tagesschule', value: 58 }, { label: 'Kindergarten', value: 74 }]} />
                    </Example>
                </div>
            }
            code={`
import { BarChart, LineChart, DonutChart } from '@eduksx/ui';

<BarChart title="Lizenzen" valueLabel="zugewiesen" secondaryLabel="gekauft" data={[{ label: 'Office', value: 412, secondary: 450 }]} />
<LineChart title="Tickets je Monat" labels={monate} series={[{ label: 'neu', values }]} />   // null = kein Wert
<BarChart title="Aufwand" labelPosition="top" data={…} />                  // lange Bezeichnungen
<DonutChart title="Geräte nach Zustand" data={…} />
<DonutChart title="Zuteilung" centerIndex={0} data={[{ label: 'bestätigt', value: 32, href: '/zuteilung?status=ok' }, …]} />
<BarChart title="Belegung" orientation="vertical" capacity valueLabel="belegt" secondaryLabel="Plätze" data={[{ label: '1a', value: 18, secondary: 20 }]} />
<BarChart title="Lernende" groups={['1. Klassen', '2. Klassen']} data={[{ label: '1a', value: 18, group: 0 }]} />
`}
            pruefen={['Jedes Diagramm hat einen Titel und «Als Tabelle»', 'Werte als Zahl sichtbar, nicht nur Farbe', 'Farben chart-1…5 in hell, dunkel und Kontrast unterscheidbar', 'Achse beginnt bei 0', 'Säulen, die nicht in die Breite passen, werden Balken', 'Überbelegung steht als Text («2 zu viel»), nicht nur als Farbe', 'Links liegen auf der Bezeichnung und sind mit Tab erreichbar', 'Gleiche Werte ergeben gleich lange Balken, fehlende Werte stehen als «–» in der Tabelle']}
        />
    );
}

export function ZeitleisteSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Verlauf (neueste oben)">
                    <Timeline
                        label="Verlauf der Bestellung"
                        entries={[
                            { id: '1', date: '2026-11-28T09:15', title: 'Bestellung erfasst', description: '12 Laptops für die Klassen 2a und 2b' },
                            { id: '2', date: '2026-11-30T14:02', title: 'Bewilligt', description: 'durch die Schulleitung', tone: 'success' },
                            { id: '3', date: '2026-12-04T08:40', title: 'Lieferung verzögert', description: 'neuer Termin 15.12.2026', tone: 'warning' },
                            { id: '4', date: '2026-12-06T10:00', title: 'Hinweis an ICT', tone: 'info' },
                        ]}
                    />
                </Example>
            }
            code={`
import { Timeline } from '@eduksx/ui';

<Timeline label="Verlauf" entries={[{ id: '1', date: '2026-11-30T14:02', title: 'Bewilligt', tone: 'success' }]} />
`}
            pruefen={['Neueste oben, Datum als TT.MM.JJJJ HH:MM', 'Art auch als Text für Bildschirmleser (Erfolg, Warnung, Hinweis)', 'Änderungen an Datensätzen: Baustein «HistoryList»']}
        />
    );
}

export function ScrollbereichSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4 md:grid-cols-2">
                    <Example label="Senkrecht (lange Liste)">
                        <ScrollArea label="Klassenliste" className="h-56">
                            <ul className="divide-y divide-border text-sm">
                                {Array.from({ length: 24 }, (_, i) => (
                                    <li key={i} className="px-3 py-2">
                                        Klasse {Math.floor(i / 3) + 1}
                                        {'abc'[i % 3]} – {18 + (i % 6)} Schülerinnen und Schüler
                                    </li>
                                ))}
                            </ul>
                        </ScrollArea>
                    </Example>
                    <Example label="Waagrecht (Kacheln)">
                        <ScrollArea label="Klassen" orientation="horizontal">
                            <div className="flex w-max gap-3 p-3">
                                {['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '3c'].map((k) => (
                                    <div key={k} className="grid size-24 place-items-center rounded-lg border border-border bg-card text-lg font-semibold">
                                        {k}
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </Example>
                </div>
            }
            code={`
import { ScrollArea } from '@eduksx/ui';

<ScrollArea label="Klassenliste" className="h-56">…</ScrollArea>
<ScrollArea label="Klassen" orientation="horizontal">…</ScrollArea>
`}
            pruefen={['Mit Tab erreichbar, Fokusrahmen sichtbar, Pfeiltasten scrollen', 'Bereich hat einen Namen', 'Schmale Bildlaufleiste in hell und dunkel', 'Nie ganze Seiten in einen Scrollbereich']}
        />
    );
}

export function CodeblockSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Mit Zeilennummern">
                        <CodeBlock title="geraete.json" lineNumbers code={`{\n  "inventar": "LT-0412",\n  "art": "Laptop",\n  "zustand": "in Betrieb"\n}`} />
                    </Example>
                    <Example label="Konsolenausgabe">
                        <CodeBlock variant="console" code={`$ .\\start.ps1\nStand unverändert, Build übersprungen\nServer läuft auf http://localhost:4180`} />
                    </Example>
                    <Example label="Vergleich (+/−)">
                        <CodeBlock variant="diff" title="Einstellung" code={`  "sprache": "de-CH",\n- "theme": "blau",\n+ "theme": "eduksx",\n  "dichte": "normal"`} />
                    </Example>
                </div>
            }
            code={`
import { CodeBlock } from '@eduksx/ui';

<CodeBlock title="geraete.json" lineNumbers code={json} />
<CodeBlock variant="console" code={'$ npm test'} />
<CodeBlock variant="diff" code={vergleich} />
`}
            pruefen={['«Kopieren» übernimmt ohne Zeilennummern, beim Vergleich den neuen Stand', 'Lange Zeilen scrollen im Block, mit Tab erreichbar', 'Vergleich auch ohne Farbe lesbar (Zeichen + und −, durchgestrichen)']}
        />
    );
}

const GLOSSAR: TermEntry[] = [
    { id: 'lp21', abk: 'LP21', bez: 'Lehrplan 21', kurz: 'Gemeinsamer Lehrplan der deutsch- und mehrsprachigen Kantone.' },
    { id: 'sl', abk: 'SL', bez: 'Schulleitung', kurz: 'Leitet eine Schule pädagogisch und organisatorisch.' },
    { id: 'sl2', abk: 'SL', bez: 'Schullager', kurz: 'Mehrtägiger Aufenthalt einer Klasse ausserhalb der Schule.' },
    { id: 'ict', abk: 'ICT', bez: 'Informations- und Kommunikationstechnik', kurz: 'Geräte, Netz und Dienste der Schule.', aliases: ['IT'] },
];

export function BegriffSeite() {
    const [an, setAn] = useTermHighlight();
    return (
        <BausteinSeite
            beispiele={
                <GlossaryProvider entries={GLOSSAR} href={(id) => `#begriff-${id}`}>
                    <div className="grid gap-4">
                        <Example label="Einstellung je Person">
                            <Switch checked={an} onCheckedChange={setAn} label="Begriffe hervorheben" hint="Gilt für alle Module in diesem Browser." />
                        </Example>
                        <Example label="Begriff im Code">
                            <p className="text-sm">
                                Die Kompetenzen richten sich nach dem <Term id="lp21" />, Fragen zu Geräten beantwortet die <Term match="ICT" />.
                            </p>
                        </Example>
                        <Example label="Mehrdeutige Abkürzung (alle Bedeutungen)">
                            <p className="text-sm">
                                Bitte die Anmeldung bis Freitag an die <Term match="SL" /> senden.
                            </p>
                        </Example>
                        <Example label="Begriffe im Freitext">
                            <p className="text-sm">
                                <TermText text="Die SL informiert über das neue IT-Konzept und den Stand der Umsetzung des LP21." />
                            </p>
                        </Example>
                    </div>
                </GlossaryProvider>
            }
            code={`
import { GlossaryProvider, Term, TermText } from '@eduksx/ui';

<GlossaryProvider entries={begriffe} href={(id) => \`/glossar/\${id}\`}>
  … nach dem <Term id="lp21" /> …
  <TermText text={mitteilung.text} />
</GlossaryProvider>
`}
            pruefen={[
                'Fein gepunktet unterstrichen in der Theme-Farbe, beim Darüberfahren kräftiger',
                'Tooltip bei Maus, Fokus und erstem Antippen; Klick öffnet den Eintrag, Esc schliesst',
                'Mehrdeutige Abkürzung zeigt alle Bedeutungen, Pfeil ab/Enter führt in die Liste',
                'Ausgeschaltet erscheint normaler Text; Freitext nie in Eingabefeldern, Code oder Links',
            ]}
        />
    );
}
