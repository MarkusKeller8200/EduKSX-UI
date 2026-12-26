import { useState } from 'react';
import { Button } from '../../../../src/components/button';
import { ButtonGroup } from '../../../../src/components/button-group';
import { Combobox, MultiSelect, filterOptions, normalizeSearch, type ComboboxOption } from '../../../../src/components/combobox';
import { DatePicker, formatDate } from '../../../../src/components/date-picker';
import { Checkbox, Field, NativeSelect } from '../../../../src/components/field';
import { Attachment, FileDrop } from '../../../../src/components/file-upload';
import { CopyField, InputGroup, SearchField } from '../../../../src/components/input-group';
import { DropdownMenu } from '../../../../src/components/menu';
import { Questionnaire, answerText, type Answers, type Question } from '../../../../src/components/questionnaire';
import { RadioGroup } from '../../../../src/components/radio-group';
import { Slider } from '../../../../src/components/slider';
import { AssignBoard, SortableList, type BoardItem, type SortableItem } from '../../../../src/components/sortable';
import { Switch } from '../../../../src/components/switch';
import { LayoutGridSymbol, MenuSymbol, MinusSymbol, PlusSymbol } from '../../../../src/components/symbols';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seiten der Bausteine «Eingabe» aus dem INTRANET (#137). Alle Namen und Werte erfunden. */

const PERSONEN: ComboboxOption[] = [
    'Anna Muster', 'Ben Beispiel', 'Chiara Rossi', 'Dario Keller', 'Elif Yilmaz', 'Fabienne Müller', 'Gian Bernasconi', 'Hanna Zürcher',
    'Ilir Berisha', 'Jana Novák', 'Kevin Brunner', 'Léa Favre', 'Marco Steiner', 'Nora Frei', 'Olivia Schmid', 'Pascal Weber',
].map((n, i) => ({ value: `p${i}`, label: n, hint: ['1a', '1b', '2a', '2b', '3a'][i % 5] }));

const KLASSEN: ComboboxOption[] = ['1a', '1b', '1c', '2a', '2b', '2c', '3a', '3b', '3c'].map((k) => ({ value: k, label: `Klasse ${k}` }));

export function KnopfgruppeSeite() {
    const [ansicht, setAnsicht] = useState<'liste' | 'kacheln'>('liste');
    const [fett, setFett] = useState(false);
    const [kursiv, setKursiv] = useState(true);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Knopfgruppe" className="flex flex-wrap items-center gap-4">
                    <ButtonGroup label="Exportieren">
                        <Button variant="outline">CSV</Button>
                        <Button variant="outline">Excel</Button>
                        <DropdownMenu trigger="Weitere" label="Weitere Formate" items={[{ id: 'pdf', label: 'PDF', onSelect: () => undefined }, { id: 'json', label: 'JSON', onSelect: () => undefined }]} triggerClassName="rounded-l-none" />
                    </ButtonGroup>
                    <ButtonGroup label="Ansicht">
                        <Button variant="outline" aria-pressed={ansicht === 'liste'} onClick={() => setAnsicht('liste')}>
                            <MenuSymbol /> Liste
                        </Button>
                        <Button variant="outline" aria-pressed={ansicht === 'kacheln'} onClick={() => setAnsicht('kacheln')}>
                            <LayoutGridSymbol /> Kacheln
                        </Button>
                    </ButtonGroup>
                    <ButtonGroup label="Textformat">
                        <Button variant="outline" size="icon" aria-pressed={fett} aria-label="Fett" onClick={() => setFett(!fett)}>
                            <span className="font-bold">F</span>
                        </Button>
                        <Button variant="outline" size="icon" aria-pressed={kursiv} aria-label="Kursiv" onClick={() => setKursiv(!kursiv)}>
                            <span className="italic">K</span>
                        </Button>
                    </ButtonGroup>
                    <ButtonGroup label="Zoom" orientation="vertical">
                        <Button variant="outline" size="icon" aria-label="Vergrössern">
                            <PlusSymbol />
                        </Button>
                        <Button variant="outline" size="icon" aria-label="Verkleinern">
                            <MinusSymbol />
                        </Button>
                    </ButtonGroup>
                </Example>
            }
            code={`
import { ButtonGroup, Button } from '@eduksx/ui';

<ButtonGroup label="Exportieren"><Button variant="outline">CSV</Button><Button variant="outline">Excel</Button></ButtonGroup>
<ButtonGroup label="Ansicht"><Button variant="outline" aria-pressed={liste}>Liste</Button>…</ButtonGroup>
<ButtonGroup label="Zoom" orientation="vertical">…</ButtonGroup>
`}
            pruefen={['Knöpfe ohne Abstand, gemeinsamer Rahmen, Fokus vollständig sichtbar', 'Gruppe benannt (role="group")', 'Auswahl und Ein/Aus mit aria-pressed', 'Höchstens drei bis vier Knöpfe, sonst Menü «Weitere»']}
        />
    );
}

export function EingabegruppeSeite() {
    const [suche, setSuche] = useState('');
    return (
        <BausteinSeite
            beispiele={
                <Example label="Eingabegruppe" className="grid max-w-md gap-4">
                    <Field label="Suche">
                        <SearchField value={suche} onValueChange={setSuche} placeholder="Name oder Klasse …" />
                    </Field>
                    <Field label="Benutzername" hint="Ohne Domäne eingeben.">
                        <InputGroup suffix="@schule.example" defaultValue="anna.muster" />
                    </Field>
                    <Field label="Betrag">
                        <InputGroup prefix="CHF" type="number" defaultValue="25.50" step="0.05" />
                    </Field>
                    <Field label="Einladungslink">
                        <CopyField value="https://ui-dev.example.ch/einladung/ABCD-1234" />
                    </Field>
                </Example>
            }
            code={`
import { InputGroup, SearchField, CopyField } from '@eduksx/ui';

<Field label="Suche"><SearchField value={q} onValueChange={setQ} /></Field>
<Field label="Betrag"><InputGroup prefix="CHF" type="number" /></Field>
`}
            pruefen={['Ein Rahmen für Feld und Zusatz, Fokus am ganzen Rahmen', 'Suche: Symbol, «Leeren» und Esc leeren', 'Text davor/danach wird mit vorgelesen', 'Kopieren meldet «Kopiert»']}
        />
    );
}

export function DropdownSeite() {
    const [klassen, setKlassen] = useState<string[]>(['1a']);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Dropdown" className="grid max-w-md gap-4">
                    <Field label="Bereich" required>
                        <NativeSelect placeholder="Bitte wählen" defaultValue="" required>
                            <option value="schule">Schule</option>
                            <option value="verwaltung">Verwaltung</option>
                            <option value="betrieb">Betrieb</option>
                        </NativeSelect>
                    </Field>
                    <Field label="Schuljahr">
                        <NativeSelect defaultValue="2026">
                            <option value="2025">2025/26</option>
                            <option value="2026">2026/27</option>
                        </NativeSelect>
                    </Field>
                    <Field label="Stufe" error="Bitte eine Stufe wählen.">
                        <NativeSelect placeholder="Bitte wählen" defaultValue="">
                            <option value="1">1. Klasse</option>
                            <option value="2">2. Klasse</option>
                        </NativeSelect>
                    </Field>
                    <Field label="Gesperrt" disabled>
                        <NativeSelect defaultValue="a">
                            <option value="a">Nur lesbar</option>
                        </NativeSelect>
                    </Field>
                    <div className="grid gap-1.5">
                        <p className="text-sm font-medium">Klassen (kurze Mehrfachauswahl)</p>
                        <MultiSelect label="Klassen" options={KLASSEN.slice(0, 5)} value={klassen} onChange={setKlassen} />
                    </div>
                </Example>
            }
            code={`
import { Field, NativeSelect } from '@eduksx/ui';

<Field label="Bereich" required>
  <NativeSelect placeholder="Bitte wählen" defaultValue="" required>…</NativeSelect>
</Field>
`}
            pruefen={['Ohne Vorauswahl «Bitte wählen», mit Vorauswahl, gesperrt, mit Fehler', 'Auswahlfeld des Browsers (Handy, Bildschirmleser)', 'Mehr als etwa 15 Einträge: Auswahl mit Suche', 'Mehrfachauswahl: siehe Mehrfachauswahl']}
        />
    );
}

export function OptionsfelderSeite() {
    const [ziel, setZiel] = useState<string | null>('alle');
    const [abgabe, setAbgabe] = useState<string | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Optionsfelder" className="grid gap-6">
                    <RadioGroup
                        legend="Zielgruppe"
                        value={ziel}
                        onChange={setZiel}
                        options={[
                            { value: 'alle', label: 'Alle' },
                            { value: 'lehrpersonen', label: 'Lehrpersonen', hint: 'Mit Klassenlehrpersonen.' },
                            { value: 'verwaltung', label: 'Verwaltung' },
                            { value: 'eltern', label: 'Eltern', hint: 'Erst ab Version 2.', disabled: true },
                        ]}
                    />
                    <RadioGroup
                        legend="Art der Abgabe"
                        orientation="horizontal"
                        required
                        value={abgabe}
                        onChange={setAbgabe}
                        error={abgabe ? undefined : 'Bitte eine Art wählen.'}
                        options={[
                            { value: 'papier', label: 'Auf Papier' },
                            { value: 'digital', label: 'Digital' },
                            { value: 'muendlich', label: 'Mündlich' },
                        ]}
                    />
                </Example>
            }
            code={`
import { RadioGroup } from '@eduksx/ui';

<RadioGroup legend="Zielgruppe" value={ziel} onChange={setZiel} options={[{ value: 'alle', label: 'Alle' }, …]} />
`}
            pruefen={['Genau eine Wahl, 2–5 Möglichkeiten sichtbar', 'Pfeiltasten wechseln, Tab springt in die Gruppe und hinaus', 'Untereinander und nebeneinander, Hinweis je Möglichkeit, gesperrte Möglichkeit', 'Fehler für die ganze Gruppe mit Symbol']}
        />
    );
}

export function SchalterSeite() {
    const [mail, setMail] = useState(true);
    const [push, setPush] = useState(false);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Schalter" className="grid max-w-xl gap-6 sm:grid-cols-2">
                    <div className="grid gap-4">
                        <p className="text-sm font-semibold">Schalter: gilt sofort</p>
                        <Switch checked={mail} onCheckedChange={setMail} label="E-Mail-Benachrichtigungen" hint="Bei neuen Einträgen in Ihren Bereichen." />
                        <Switch checked={push} onCheckedChange={setPush} label="Mitteilungen im Browser" showState />
                        <Switch checked={false} onCheckedChange={() => undefined} label="SMS (nicht verfügbar)" disabled />
                    </div>
                    <div className="grid content-start gap-3">
                        <p className="text-sm font-semibold">Kontrollkästchen: mit «Speichern»</p>
                        <Checkbox label="Im Glossar veröffentlichen" defaultChecked />
                        <Checkbox label="Für alle Module freigeben" />
                        <div>
                            <Button size="sm">Speichern</Button>
                        </div>
                    </div>
                </Example>
            }
            code={`
import { Switch } from '@eduksx/ui';

<Switch checked={mail} onCheckedChange={setMail} label="E-Mail-Benachrichtigungen" hint="…" />
`}
            pruefen={['role="switch" mit aria-checked; Leertaste schaltet', 'Nur für Einstellungen, die sofort gelten; in Formularen mit «Speichern» Kontrollkästchen', 'Zustand ohne Farbe erkennbar (Lage, optional «Ein»/«Aus»)', 'Beschriftung ist Teil des Klickziels']}
        />
    );
}

/** Erfundener Server: antwortet nach kurzer Zeit, bei «fehler» gar nicht. */
const personenSuchen = (q: string) =>
    new Promise<ComboboxOption[]>((ja, nein) => window.setTimeout(() => (normalizeSearch(q) === 'fehler' ? nein(new Error('Beispiel')) : ja(filterOptions(PERSONEN, q))), 600));

export function AuswahlSucheSeite() {
    const [person, setPerson] = useState<string | null>(null);
    const [fern, setFern] = useState<string | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                <Example label="Auswahl mit Suche" className="grid max-w-md gap-3">
                    <Field label="Person" hint="Tippen filtert, auch ohne Akzente: «zurcher» findet «Zürcher».">
                        <Combobox options={PERSONEN} value={person} onChange={setPerson} placeholder="Name eingeben …" />
                    </Field>
                    <p className="text-sm text-muted-foreground" aria-live="polite">
                        Gewählt: {PERSONEN.find((p) => p.value === person)?.label ?? 'niemand'}
                    </p>
                </Example>
                <Example label="Treffer vom Server" className="grid max-w-md gap-3">
                    <Field label="Person suchen" hint="Ab zwei Zeichen. «fehler» zeigt eine fehlgeschlagene Suche.">
                        <Combobox onSearch={personenSuchen} value={fern} onChange={setFern} placeholder="Name eingeben …" />
                    </Field>
                </Example>
                </div>
            }
            code={`
import { Combobox } from '@eduksx/ui';

<Field label="Person"><Combobox options={personen} value={id} onChange={setId} /></Field>

// lange Personenlisten: Treffer vom Server, nie die ganze Liste im Browser
<Field label="Person">
  <Combobox onSearch={(q, signal) => api.personen(q, { signal })} selected={person} value={person?.value ?? null} onChange={setId} />
</Field>
`}
            pruefen={['Tippen filtert ohne Akzente und Gross/Klein', 'Zusatzangabe je Eintrag (z. B. Klasse)', 'Pfeiltasten, Enter wählt, Esc schliesst', 'Anzahl Treffer wird angesagt', 'Vom Server: ab zwei Zeichen, «Wird gesucht», Fehler mit «Nochmals versuchen»']}
        />
    );
}

export function MehrfachauswahlSeite() {
    const [klassen, setKlassen] = useState<string[]>(['1a', '2b']);
    const [pflicht, setPflicht] = useState<string[]>([]);
    const [personen, setPersonen] = useState<string[]>([]);
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4">
                    <Example label="Mehrfachauswahl" className="grid max-w-md gap-3">
                        <Field label="Klassen">
                            <MultiSelect label="Klassen" options={KLASSEN} value={klassen} onChange={setKlassen} placeholder="Klassen wählen …" />
                        </Field>
                    </Example>
                    <Example label="Pflicht, Fehler und gesperrt" className="grid max-w-md gap-5">
                        <Field label="Zielgruppen" required error={pflicht.length === 0 ? 'Wähle mindestens eine Klasse.' : undefined}>
                            <MultiSelect label="Zielgruppen" options={KLASSEN} value={pflicht} onChange={setPflicht} />
                        </Field>
                        <Field label="Klassen vom Vorjahr" hint="Abgeschlossen, nicht mehr änderbar." disabled>
                            <MultiSelect label="Klassen vom Vorjahr" options={KLASSEN} value={['3a', '3b']} onChange={() => undefined} />
                        </Field>
                    </Example>
                    <Example label="Personen vom Server" className="grid max-w-md gap-3">
                        <Field label="Personen" hint="Ab zwei Zeichen.">
                            <MultiSelect label="Personen" onSearch={personenSuchen} value={personen} onChange={setPersonen} placeholder="Personen suchen …" />
                        </Field>
                    </Example>
                </div>
            }
            code={`
import { MultiSelect } from '@eduksx/ui';

<Field label="Klassen" required error={fehler}>
  <MultiSelect label="Klassen" options={klassen} value={gewaehlt} onChange={setGewaehlt} />
</Field>
`}
            pruefen={['Suche in der Liste', '«Alle» / «Keine» (bei Suche nur für die Treffer)', 'Gewählte Werte als Kennzeichen, einzeln entfernbar (24 px)', 'Esc schliesst, Fokus zurück an den Knopf', 'Pflicht, Fehler und gesperrt wie bei den anderen Feldern']}
        />
    );
}

export function DatumsauswahlSeite() {
    const [datum, setDatum] = useState<string | null>('2027-03-15');
    const [frist, setFrist] = useState<string | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Datumsauswahl" className="grid max-w-md gap-4">
                    <Field label="Rückgabe am" hint="TT.MM.JJJJ">
                        <DatePicker value={datum} onChange={setDatum} />
                    </Field>
                    <Field label="Frist" hint="Nur zwischen 01.03.2027 und 30.06.2027.">
                        <DatePicker value={frist} onChange={setFrist} min="2027-03-01" max="2027-06-30" />
                    </Field>
                    <p className="text-sm text-muted-foreground" aria-live="polite">
                        Rückgabe: {datum ? formatDate(datum) : '–'}, Frist: {frist ? formatDate(frist) : '–'}
                    </p>
                </Example>
            }
            code={`
import { DatePicker } from '@eduksx/ui';

<Field label="Rückgabe am" hint="TT.MM.JJJJ"><DatePicker value={datum} onChange={setDatum} min="2027-03-01" /></Field>
`}
            pruefen={['Eintippen TT.MM.JJJJ (auch 15.3.27) oder Kalender', 'Woche beginnt am Montag, heute unterstrichen', 'Frühestes/spätestes Datum gesperrt und geprüft', 'Ungültige Eingabe sperrt das Absenden des Formulars', 'Tastatur: Pfeile, Bild auf/ab (Shift: Jahr), Pos1/Ende, Esc']}
        />
    );
}

export function DateiHochladenSeite() {
    const [dateien, setDateien] = useState<File[]>([]);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Datei hochladen" className="grid max-w-lg gap-4">
                    <FileDrop files={dateien} onFilesChange={setDateien} accept=".csv,.xlsx,.pdf" typeLabel="CSV, Excel oder PDF" maxSize={5 * 1024 * 1024} multiple />
                    <div className="grid gap-2">
                        <p className="text-sm font-medium">Anhänge (Beispiele)</p>
                        <Attachment file={{ name: 'Geraeteliste.xlsx', size: 48_200 }} onRemove={() => undefined} />
                        <Attachment file={{ name: 'Quittung.pdf', size: 1_250_000 }} progress={45} />
                        <Attachment file={{ name: 'Bericht.pdf', size: 820_000 }} error="Verbindung unterbrochen." onRetry={() => undefined} onRemove={() => undefined} />
                        <Attachment file={{ name: 'Foto.heic', size: 3_800_000 }} error="Dateityp nicht erlaubt (erlaubt: JPG, PNG)." onRemove={() => undefined} />
                    </div>
                </Example>
            }
            code={`
import { FileDrop, Attachment } from '@eduksx/ui';

<FileDrop files={dateien} onFilesChange={setDateien} accept=".csv,.xlsx" typeLabel="CSV oder Excel" maxSize={5_000_000} multiple />
<Attachment file={datei} error="Verbindung unterbrochen." onRetry={nochmals} onRemove={entfernen} />
`}
            pruefen={['Hineinziehen oder anklicken (Enter/Leertaste)', 'Typ und Grösse werden im Browser geprüft, Fehler mit Dateiname', 'Liste mit Entfernen; Dateien bleiben bis zum Senden im Browser', 'Anhang mit Vorschaubild, Fortschritt und Fehler, «Nochmals versuchen» bei Übertragungsfehlern']}
        />
    );
}

export function SchiebereglerSeite() {
    const [anzahl, setAnzahl] = useState(12);
    const [anteil, setAnteil] = useState(60);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Schieberegler" className="grid max-w-md gap-6">
                    <Slider label="Anzahl Geräte" value={anzahl} onValueChange={setAnzahl} min={1} max={30} unit="Geräte" />
                    <Slider label="Anteil Präsenz" value={anteil} onValueChange={setAnteil} min={0} max={100} step={10} unit="%" hint="In Schritten von 10 %." />
                </Example>
            }
            code={`
import { Slider } from '@eduksx/ui';

<Slider label="Anzahl Geräte" value={n} onValueChange={setN} min={1} max={30} unit="Geräte" />
`}
            pruefen={['Wert immer sichtbar daneben, mit Einheit', 'Pfeiltasten (Schritt), Bild auf/ab, Pos1/Ende', 'Bildschirmleser hören den Wert mit Einheit']}
        />
    );
}

const WAHLFAECHER = [
    { id: 'offen', title: 'Nicht zugeteilt' },
    { id: 'kochen', title: 'Kochen', capacity: 2 },
    { id: 'theater', title: 'Theater', capacity: 3 },
    { id: 'robotik', title: 'Robotik', locked: 'Anmeldung geschlossen' },
];

export function DragDropSeite() {
    const [liste, setListe] = useState<SortableItem[]>(['Begrüssung', 'Rückblick', 'Planung Frühling', 'Verschiedenes'].map((t, i) => ({ id: `t${i}`, label: t })));
    const [karten, setKarten] = useState<BoardItem[]>([
        { id: 'k1', column: 'offen', label: 'Anna Muster' },
        { id: 'k2', column: 'offen', label: 'Ben Beispiel' },
        { id: 'k3', column: 'a', label: 'Chiara Rossi' },
        { id: 'k4', column: 'b', label: 'Dario Keller' },
    ]);
    const [tickets, setTickets] = useState<BoardItem[]>([
        { id: 't1', column: 'neu', label: 'Beamer Zimmer 12' },
        { id: 't2', column: 'arbeit', label: 'Laptop-Akku' },
        { id: 't3', column: 'erledigt', label: 'Drucker Lehrerzimmer' },
    ]);
    const [wahl, setWahl] = useState<BoardItem[]>([
        { id: 'w1', column: 'offen', label: 'Anna Muster' },
        { id: 'w2', column: 'offen', label: 'Ben Beispiel' },
        { id: 'w3', column: 'kochen', label: 'Chiara Rossi' },
        { id: 'w4', column: 'kochen', label: 'Dario Keller', locked: 'Fest zugeteilt' },
        { id: 'w5', column: 'theater', label: 'Elin Graf' },
    ]);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Liste umsortieren" className="max-w-md">
                        <SortableList label="Traktanden" items={liste} onReorder={setListe} />
                    </Example>
                    <Example label="Zuordnen">
                        <AssignBoard
                            label="Einteilung in Gruppen"
                            columns={[
                                { id: 'offen', title: 'Nicht eingeteilt' },
                                { id: 'a', title: 'Gruppe A' },
                                { id: 'b', title: 'Gruppe B' },
                            ]}
                            items={karten}
                            onMove={(id, col) => setKarten((k) => k.map((x) => (x.id === id ? { ...x, column: col } : x)))}
                        />
                    </Example>
                    <Example label="Kanban">
                        <AssignBoard
                            label="Tickets"
                            columns={[
                                { id: 'neu', title: 'Neu' },
                                { id: 'arbeit', title: 'In Arbeit' },
                                { id: 'erledigt', title: 'Erledigt' },
                            ]}
                            items={tickets}
                            onMove={(id, col) => setTickets((k) => k.map((x) => (x.id === id ? { ...x, column: col } : x)))}
                        />
                    </Example>
                    <Example label="Plätze, gesperrte Ziele und Bestätigung">
                        <AssignBoard
                            label="Wahlfächer"
                            columns={WAHLFAECHER}
                            items={wahl}
                            onMove={async (id, col) => {
                                await new Promise((r) => window.setTimeout(r, 800));
                                if (col === 'theater') return { error: 'Theater ist inzwischen voll belegt.' };
                                setWahl((k) => k.map((x) => (x.id === id ? { ...x, column: col } : x)));
                            }}
                        />
                    </Example>
                    <Example label="Nur ansehen">
                        <AssignBoard label="Wahlfächer, nur ansehen" columns={WAHLFAECHER} items={wahl} onMove={() => undefined} readOnly />
                    </Example>
                </div>
            }
            code={`
import { SortableList, AssignBoard } from '@eduksx/ui';

<SortableList label="Traktanden" items={liste} onReorder={setListe} />
<AssignBoard label="Einteilung" columns={gruppen} items={karten} onMove={(id, spalte) => …} />

// Plätze, gesperrte Ziele und Bestätigung durch den Server
<AssignBoard
  label="Wahlfächer"
  columns={[{ id: 'kochen', title: 'Kochen', capacity: 12 }, { id: 'robotik', title: 'Robotik', locked: 'Anmeldung geschlossen' }]}
  items={karten}
  onMove={async (id, spalte) => { const r = await api.zuteilen(id, spalte); if (!r.ok) return { error: r.grund }; neuLaden(); }}
  readOnly={!darfZuteilen}
/>
`}
            pruefen={[
                'Alles geht auch ohne Ziehen: Griff + Leertaste/Pfeile/Leertaste, Esc bricht ab; Knöpfe «Nach oben/unten»',
                'Zuordnen und Kanban: Karte ziehen oder «Nach …» wählen',
                'Volle und gesperrte Spalten nehmen nichts an, der Grund steht dabei',
                'Lehnt der Server ab, bleibt die Karte am alten Ort und der Grund erscheint',
                'Jede Änderung wird angesagt',
                'Dateien: Datei hochladen; Tabellen-Spalten: Spaltenmenü',
            ]}
        />
    );
}

const FRAGEN: Question[] = [
    { id: 'zufrieden', type: 'single', title: 'Wie zufrieden sind Sie mit dem neuen Modul?', required: true, options: ['Sehr zufrieden', 'Zufrieden', 'Teils', 'Unzufrieden'].map((l, i) => ({ value: String(i), label: l })) },
    { id: 'nutzen', type: 'multi', title: 'Wofür nutzen Sie es?', hint: 'Mehrere Antworten möglich.', options: ['Planung', 'Absprachen', 'Material', 'Anderes'].map((l, i) => ({ value: String(i), label: l })) },
    { id: 'wunsch', type: 'text', title: 'Was wünschen Sie sich?', maxLength: 500 },
];

export function FragebogenSeite() {
    const [gesendet, setGesendet] = useState<Answers | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Fragebogen" className="max-w-xl">
                    {gesendet ? (
                        <div className="grid gap-3">
                            <p className="text-sm font-medium">Danke! Gesendet (nur in diesem Browser):</p>
                            <ul className="list-disc pl-5 text-sm">
                                {FRAGEN.map((f) => (
                                    <li key={f.id}>
                                        {f.title} – {answerText(f, gesendet[f.id])}
                                    </li>
                                ))}
                            </ul>
                            <div>
                                <Button variant="outline" onClick={() => setGesendet(null)}>
                                    Nochmals
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <Questionnaire title="Umfrage zum Modul" questions={FRAGEN} onSubmit={setGesendet} />
                    )}
                </Example>
            }
            code={`
import { Questionnaire } from '@eduksx/ui';

<Questionnaire title="Umfrage" questions={[{ id: 'a', type: 'single', title: '…', required: true, options }, …]} onSubmit={senden} />
`}
            pruefen={['Eine Frage pro Schritt, «Frage x von y» und Balken', 'Pflichtfragen mit Fehlermeldung, freiwillige mit «Überspringen»', 'Übersicht mit «Ändern» je Frage vor «Absenden»', 'Fokus auf die Überschrift der neuen Frage']}
        />
    );
}
