import { useState } from 'react';
import { AlphabetBar, letterOf } from '../../../../src/components/alphabet-bar';
import { Button } from '../../../../src/components/button';
import { Card, CardContent, CardHeader } from '../../../../src/components/card';
import { AlertDialog } from '../../../../src/components/dialog';
import { ExportMenu } from '../../../../src/components/export-menu';
import { Checkbox } from '../../../../src/components/field';
import { FilterChips, type ActiveFilter } from '../../../../src/components/filter-chips';
import { Item, ItemList } from '../../../../src/components/item';
import { ProtectedValue } from '../../../../src/components/protected-value';
import { RecordSections, RecordTabs } from '../../../../src/components/record-tabs';
import { SelectionBar } from '../../../../src/components/selection-bar';
import { Switch } from '../../../../src/components/switch';
import { openRecordTab, type RecordTab, type RecordTabsState } from '../../../../src/lib/record-tabs';
import { GERAETE } from '../muster/muster-seite';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Bausteine zum Arbeiten mit Listen und Datensätzen aus dem UI-Review vom 26.12.2026 (#390, #391, #393). Erfundene Daten. */

const warten = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

// ——— Aktive Filter ———

const FILTER: ActiveFilter[] = [
    { id: 'ort', label: 'Standort', value: 'Schulhaus Nord' },
    { id: 'art', label: 'Art', value: 'Laptop, Tablet' },
    { id: 'zustand', label: 'Zustand', value: 'Ausgeliehen' },
];

export function AktiveFilterSeite() {
    const [filter, setFilter] = useState(FILTER);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Aktive Filter" className="grid gap-3">
                    <FilterChips filters={filter} onRemove={(id) => setFilter((f) => f.filter((x) => x.id !== id))} onClear={() => setFilter([])} />
                    {filter.length < FILTER.length && (
                        <div>
                            <Button variant="outline" size="sm" onClick={() => setFilter(FILTER)}>
                                Beispiel zurücksetzen
                            </Button>
                        </div>
                    )}
                </Example>
            }
            code={`
import { FilterChips } from '@eduksx/ui/experimental';

<FilterChips filters={[{ id: 'ort', label: 'Standort', value: 'Schulhaus Nord' }]} onRemove={entfernen} onClear={alleEntfernen} />
`}
            pruefen={['Entfernen per Tastatur: Fokus springt zum nächsten Kennzeichen', '«Alle Filter entfernen» erst ab zwei Filtern', 'Lange Werte werden gekürzt, nichts läuft über']}
        />
    );
}

// ——— Leiste für ausgewählte Einträge ———

export function AuswahlleisteSeite() {
    const [gewaehlt, setGewaehlt] = useState<string[]>(['g1', 'g3']);
    const [fragt, setFragt] = useState(false);
    const zeigen = GERAETE.slice(0, 6);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Karten mit Auswahl" className="grid gap-3">
                    <ul aria-label="Geräte" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {zeigen.map((g) => (
                            <li key={g.id}>
                                <Card className="p-3">
                                    <Checkbox label={g.name} hint={g.ort} checked={gewaehlt.includes(g.id)} onChange={() => setGewaehlt((s) => (s.includes(g.id) ? s.filter((x) => x !== g.id) : [...s, g.id]))} />
                                </Card>
                            </li>
                        ))}
                    </ul>
                    <SelectionBar count={gewaehlt.length} total={zeigen.length} sticky onSelectAll={() => setGewaehlt(zeigen.map((g) => g.id))} onClear={() => setGewaehlt([])}>
                        <Button variant="outline" size="sm">
                            Standort ändern
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => setFragt(true)}>
                            Löschen
                        </Button>
                    </SelectionBar>
                    <AlertDialog
                        open={fragt}
                        onOpenChange={setFragt}
                        title={`${gewaehlt.length} Geräte löschen?`}
                        description="Im Beispiel wird nichts gelöscht."
                        confirmLabel="Löschen"
                        onConfirm={() => {
                            setFragt(false);
                            setGewaehlt([]);
                        }}
                    />
                </Example>
            }
            code={`
import { SelectionBar } from '@eduksx/ui/experimental';

<SelectionBar count={gewaehlt.length} total={treffer} sticky onSelectAll={alleWaehlen} onClear={aufheben}>
  <Button variant="outline" size="sm">Standort ändern</Button>
  <Button variant="destructive" size="sm">Löschen</Button>
</SelectionBar>
`}
            pruefen={['Erscheint erst mit einer Auswahl, Anzahl wird angesagt', 'Löschen mit Rückfrage, die die Anzahl nennt', 'Bleibt beim Scrollen unten sichtbar', 'Liegt auf dem Handy über der Fusszeile, nicht dahinter']}
        />
    );
}

// ——— Export-Menü ———

export function ExportMenueSeite() {
    const [dialog, setDialog] = useState(false);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Export mit Umfang">
                        <ExportMenu
                            align="start"
                            scope="24 sichtbare Zeilen"
                            formats={[
                                { id: 'xlsx', label: 'Excel', onExport: () => warten(1200) },
                                { id: 'csv', label: 'CSV', onExport: () => warten(400) },
                                { id: 'pdf', label: 'PDF …', scope: 'öffnet zuerst einen Dialog', onExport: () => setDialog(true) },
                                { id: 'alles', label: 'Excel', scope: 'alle Daten', separatorBefore: true, onExport: () => warten(1200) },
                                {
                                    id: 'fehler',
                                    label: 'PDF',
                                    scope: 'zeigt einen Fehler',
                                    onExport: async () => {
                                        await warten(600);
                                        throw new Error('Beispiel');
                                    },
                                },
                            ]}
                        />
                    </Example>
                    <AlertDialog open={dialog} onOpenChange={setDialog} tone="default" title="PDF erstellen?" description="Beispiel: Hier wählt man Format und Umfang. Bis dahin ist nichts exportiert." confirmLabel="Erstellen" onConfirm={() => undefined} />
                    <Example label="Ohne Berechtigung">
                        <ExportMenu formats={[]} unavailable="Exportieren darf nur die Verwaltung." />
                    </Example>
                </div>
            }
            code={`
import { ExportMenu } from '@eduksx/ui/experimental';

<ExportMenu
  scope={\`\${zeilen.length} sichtbare Zeilen\`}
  formats={[
    { id: 'xlsx', label: 'Excel', onExport: () => herunterladen('xlsx', 'sichtbar') },
    { id: 'alles', label: 'Excel', scope: 'alle Daten', separatorBefore: true, onExport: () => herunterladen('xlsx', 'alles') },
  ]}
  unavailable={!darfExportieren && 'Exportieren darf nur die Verwaltung.'}
/>
`}
            pruefen={['Jeder Eintrag nennt Format und Umfang', 'Während des Exports gesperrt, Fehler mit Text', '«PDF …» öffnet zuerst einen Dialog und meldet nicht «Export bereit»', 'Ohne Recht steht der Grund sichtbar daneben', 'Der Server prüft das Recht und protokolliert Exporte mit Personendaten']}
        />
    );
}

// ——— Datensatz-Reiter ———

const reiter = (i: number, extra: Partial<RecordTab> = {}): RecordTab => ({ id: GERAETE[i]!.id, title: GERAETE[i]!.name, short: GERAETE[i]!.inventar.slice(-3), href: `#/datensatz-reiter?geraet=${GERAETE[i]!.id}`, ...extra });

export function DatensatzReiterSeite() {
    const [s, setS] = useState<RecordTabsState>({ open: [reiter(0, { pinned: true }), reiter(1), reiter(2, { unsaved: true })], recent: [reiter(8)], active: 'g2' });
    const [kurz, setKurz] = useState(false);
    const [abschnitt, setAbschnitt] = useState('stamm');
    const [frage, setFrage] = useState<{ tab: RecordTab; antwort: (ja: boolean) => void } | null>(null);
    const geraet = GERAETE.find((g) => g.id === s.active);
    const antworten = (ja: boolean) => {
        frage?.antwort(ja);
        setFrage(null);
    };
    return (
        <BausteinSeite
            beispiele={
                <Example label="Offene Geräte" className="grid gap-4">
                    <RecordTabs
                        label="Offene Geräte"
                        home={{ title: 'Alle Geräte', href: '#/datensatz-reiter' }}
                        state={s}
                        onChange={setS}
                        short={kurz}
                        onBeforeClose={(tab) => (tab.unsaved ? new Promise((antwort) => setFrage({ tab, antwort })) : true)}
                    />
                    {geraet ? (
                        <div className="grid gap-4 lg:grid-cols-[14rem_1fr]">
                            <RecordSections
                                active={abschnitt}
                                onSelect={setAbschnitt}
                                sections={[
                                    { id: 'stamm', title: 'Angaben', href: '#/datensatz-reiter' },
                                    { id: 'ausleihen', title: 'Ausleihen', href: '#/datensatz-reiter', count: 12 },
                                    { id: 'defekte', title: 'Defekte', href: '#/datensatz-reiter', count: 1 },
                                ]}
                            />
                            <Card>
                                <CardHeader title={geraet.name} description={geraet.ort} />
                                <CardContent className="text-sm">Inventarnummer {geraet.inventar}</CardContent>
                            </Card>
                        </div>
                    ) : (
                        <ItemList label="Alle Geräte">
                            {GERAETE.map((g, i) => (
                                <Item
                                    key={g.id}
                                    variant="plain"
                                    title={g.name}
                                    description={g.ort}
                                    actions={
                                        <Button variant="outline" size="sm" aria-label={`${g.name} öffnen`} onClick={() => setS((z) => openRecordTab(z, reiter(i)))}>
                                            Öffnen
                                        </Button>
                                    }
                                />
                            ))}
                        </ItemList>
                    )}
                    <Switch label="Kürzel statt Titel" checked={kurz} onCheckedChange={setKurz} />
                    <AlertDialog
                        open={frage !== null}
                        onOpenChange={(o) => !o && antworten(false)}
                        title={`${frage?.tab.title ?? ''} schliessen?`}
                        description="Die Änderungen sind nicht gespeichert und gehen verloren."
                        confirmLabel="Ohne Speichern schliessen"
                        onConfirm={() => antworten(true)}
                    />
                </Example>
            }
            code={`
import { RecordTabs, RecordSections, emptyRecordTabs, openRecordTab } from '@eduksx/ui/experimental';

const [reiter, setReiter] = useState(ausAdresse() ?? emptyRecordTabs);
const oeffnen = (g) => setReiter((s) => openRecordTab(s, { id: g.id, title: g.name, short: g.nr, href: \`/geraete/\${g.id}\` }));

// Das Modul führt die Adresse nach (Link teilbar, übersteht das Neuladen)
<RecordTabs label="Offene Geräte" home={{ title: 'Alle Geräte', href: '/geraete' }} state={reiter} onChange={setReiter} onBeforeClose={nachfragen} />
`}
            pruefen={[
                'Höchstens acht offen: Der neunte schiebt den ältesten nicht angehefteten nach «Zuletzt geöffnet»',
                'Schliessen mit ×, mittlerer Maustaste oder «Delete»; bei ungespeicherten Änderungen mit Rückfrage',
                'Alt+1 bis Alt+9 wechselt, Pfeiltasten in der Leiste',
                'Schmal: Auswahlliste «Geöffnet / Zuletzt geöffnet»',
            ]}
        />
    );
}

// ——— Geschützter Wert ———

export function GeschuetzterWertSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Heikle Angaben" className="max-w-2xl">
                    <dl className="grid gap-4 text-sm sm:grid-cols-[12rem_1fr]">
                        <dt className="text-muted-foreground">AHV-Nummer</dt>
                        <dd>
                            <ProtectedValue
                                label="AHV-Nummer"
                                onReveal={async () => {
                                    await warten(500);
                                    return '756.0000.0000.00';
                                }}
                            />
                        </dd>
                        <dt className="text-muted-foreground">Privatadresse</dt>
                        <dd>
                            <ProtectedValue
                                label="Privatadresse"
                                onReveal={async () => {
                                    await warten(400);
                                    throw new Error('Beispiel');
                                }}
                                notice="Beispiel mit Fehler."
                            />
                        </dd>
                        <dt className="text-muted-foreground">Notiz der Schulleitung</dt>
                        <dd>
                            <ProtectedValue label="Notiz der Schulleitung" allowed={false} deniedHint="nur Schulleitung" onReveal={async () => ''} />
                        </dd>
                    </dl>
                </Example>
            }
            code={`
import { ProtectedValue } from '@eduksx/ui/experimental';

// Der Server prüft das Recht und protokolliert, wer was wann angezeigt hat; vorher ist der Wert nicht in der Seite.
<ProtectedValue label="AHV-Nummer" allowed={rechte.ahv} deniedHint="nur Schulleitung" onReveal={() => api.anzeigen(person.id, 'ahv')} />
`}
            pruefen={['Vor «Anzeigen» steht der Wert nirgends in der Seite', 'Nach 60 Sekunden wieder verborgen', 'Ohne Recht: «Keine Berechtigung» mit Grund', 'Bildschirmleser: angesagt wird der Zustand, nicht der Wert']}
        />
    );
}

// ——— A–Z-Leiste ———

const BEGRIFFE = ['Absenz', 'Aula', 'Bibliothek', 'Beurteilung', 'Dispensation', 'Elterngespräch', 'Exkursion', 'Förderplanung', 'Gesamtkonferenz', 'Hort', 'Klassenrat', 'Lager', 'Lernbericht', 'Mittagstisch', 'Notfallplan', 'Pausenaufsicht', 'Projektwoche', 'Schulsilvester', 'Stundenplan', 'Übertritt', 'Vikariat', 'Zeugnis'];

function BegriffsListe({ praefix, klassen }: { praefix: string; klassen: string }) {
    const buchstaben = [...new Set(BEGRIFFE.map(letterOf))].sort();
    return (
        <div tabIndex={0} role="region" aria-label="Begriffe" className={`overflow-y-auto rounded-lg border border-border bg-card px-4 focus-visible:outline-2 focus-visible:outline-ring ${klassen}`}>
            {buchstaben.map((b) => (
                <section key={b} id={`${praefix}-${b}`} aria-label={`Buchstabe ${b}`} className="border-b border-border py-3 outline-none last:border-0">
                    <h3 className="text-sm font-semibold text-muted-foreground">{b}</h3>
                    <ul className="text-sm">
                        {BEGRIFFE.filter((x) => letterOf(x) === b).map((x) => (
                            <li key={x} className="py-1">
                                {x}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}

export function AlphabetLeisteSeite() {
    const da = BEGRIFFE.map(letterOf);
    const [zeile, setZeile] = useState<string | null>(null);
    const [rand, setRand] = useState<string | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Zeile über der Liste" className="grid gap-3">
                        <AlphabetBar available={da} targetId={(l) => `az-zeile-${l}`} current={zeile} onSelect={setZeile} />
                        <BegriffsListe praefix="az-zeile" klassen="h-64" />
                    </Example>
                    <Example label="Leiste am Rand (Handy)" className="max-w-sm">
                        <div className="flex h-[30rem]">
                            <BegriffsListe praefix="az-rand" klassen="h-full min-w-0 flex-1" />
                            <AlphabetBar variant="rail" label="Springen zu Buchstabe, Leiste am Rand" available={da} targetId={(l) => `az-rand-${l}`} current={rand} onSelect={setRand} />
                        </div>
                    </Example>
                </div>
            }
            code={`
import { AlphabetBar, letterOf } from '@eduksx/ui/experimental';

// Abschnitte: <section id="az-B" className="scroll-mt-24">…</section>
<AlphabetBar available={begriffe.map((b) => letterOf(b.name))} targetId={(l) => \`az-\${l}\`} />
`}
            pruefen={['Buchstaben ohne Einträge sind gesperrt', 'Eine Tab-Station, Pfeiltasten dazwischen; Enter springt und liest dort weiter', 'Handy: mit dem Finger über die Leiste fahren', 'Umlaute stehen beim Grundbuchstaben (Ü bei U)']}
        />
    );
}
