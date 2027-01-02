import { useMemo, useState } from 'react';
import { AppHeader } from '../../../../src/components/app-header';
import { Alert } from '../../../../src/components/alert';
import { APPEARANCE_DEFAULTS } from '../../../../src/components/appearance';
import { Button } from '../../../../src/components/button';
import { EntrySwitch } from '../../../../src/components/entry-switch';
import { DatabaseSchema, type SchemaTable } from '../../../../src/components/database-schema';
import { EnvironmentVariables, type EnvironmentGroup } from '../../../../src/components/environment-variables';
import { Checkbox, Field, Input } from '../../../../src/components/field';
import { FormActions } from '../../../../src/components/form-page';
import { HeaderTools, pagesFromNav, type HeaderTool } from '../../../../src/components/header-tools';
import { PageAccess, type PageAccessEntry } from '../../../../src/components/page-access';
import { RouterLinks } from '../../../../src/components/router-links';
import type { NavGroup } from '../../../../src/components/side-nav';
import { FreshnessNotice, useFreshness } from '../../../../src/components/freshness';
import { StepUpDialog, useStepUp, type StepUpAfter } from '../../../../src/components/step-up-dialog';
import { ToggleGroup } from '../../../../src/components/toggle';
import type { ViewWidth } from '../../../../src/components/view-width-toggle';
import { useLeaveGuard } from '../../../../src/lib/edit-guard';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Bausteine für die Module, 0.19.0 (#474–#478, #480–#482). Alle Namen, Werte und Adressen erfunden. */

const LINK = 'text-link underline underline-offset-4';

function Meldung({ text }: { text: string }) {
    return (
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {text}
        </p>
    );
}

/* ---------- Links ohne Neuladen (#474) ---------- */

export function LinksOhneNeuladenSeite() {
    const [meldung, melden] = useState('Noch kein Link gewählt.');
    return (
        <BausteinSeite
            beispiele={
                <Example label="Links über den Router" className="grid gap-3">
                    <RouterLinks visit={(href) => melden(`Der Router öffnet ${href}, ohne die Seite neu zu laden.`)} className="grid gap-3">
                        <ul className="grid list-disc gap-1 pl-5 text-sm">
                            <li>
                                <a className={LINK} href="/klassen?seite=2">
                                    Klassen, Seite 2
                                </a>{' '}
                                (Router)
                            </li>
                            <li>
                                <a className={LINK} href="data:text/csv;charset=utf-8,Name%0AMuster" download="liste.csv">
                                    Liste als CSV
                                </a>{' '}
                                (Download, bleibt beim Browser)
                            </li>
                            <li>
                                <a className={LINK} href="https://www.example.org/">
                                    www.example.org
                                </a>{' '}
                                (fremde Adresse, bleibt beim Browser)
                            </li>
                        </ul>
                    </RouterLinks>
                    <Meldung text={meldung} />
                </Example>
            }
            code={`
import { RouterLinks } from '@eduksx/ui/experimental';
import { router } from '@inertiajs/react';            // das Modul bringt seinen Router mit

// einmal um den App-Rahmen
<RouterLinks visit={(href) => router.visit(href)} ignore={(a) => a.pathname.startsWith('/api/')}>
  <SidebarLayout … />
</RouterLinks>
`}
            pruefen={[
                'Klick auf «Klassen, Seite 2»: Die Zeile darunter nennt die Adresse, die Seite lädt nicht neu',
                'Strg-Klick bzw. ⌘-Klick und mittlere Maustaste öffnen einen neuen Tab',
                '«Liste als CSV» startet den Download, die fremde Adresse öffnet der Browser',
                'Tab und Enter wirken wie bei jedem Link',
            ]}
        />
    );
}

/* ---------- Rückfrage bei Zurück und Vor (#477) ---------- */

function RueckfrageBeispiel() {
    const [name, setName] = useState('');
    const [meldung, melden] = useState('');
    const { leave, question } = useLeaveGuard({
        dirty: name !== '',
        onDiscard: () => {
            setName('');
            melden('Änderungen verworfen.');
        },
    });
    return (
        <Example label="Formular mit Rückfrage bei Zurück" className="grid gap-4">
            <p className="max-w-prose text-sm text-muted-foreground">Zuerst «Schritt im Verlauf anlegen» wählen, dann etwas eingeben und «Zurück» im Browser drücken.</p>
            <div>
                <Button
                    variant="outline"
                    onClick={() => {
                        // Einträge mit Zustand, wie sie der Router eines Moduls anlegt
                        window.history.replaceState({ schritt: 1 }, '');
                        window.history.pushState({ schritt: 2 }, '');
                        melden('Schritt angelegt. «Zurück» im Browser führt jetzt zum vorherigen Schritt dieser Seite.');
                    }}
                >
                    Schritt im Verlauf anlegen
                </Button>
            </div>
            <Field label="Name der Klasse" id="zurueck-name">
                <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <FormActions
                dirty={name !== ''}
                onSave={() => {
                    setName('');
                    melden('Gespeichert.');
                }}
                onCancel={() => leave(() => melden('Formular verlassen.'))}
            />
            <Meldung text={meldung} />
            {question}
        </Example>
    );
}

export function ZurueckRueckfrageSeite() {
    return (
        <BausteinSeite
            beispiele={<RueckfrageBeispiel />}
            code={`
import { installBackGuard, useLeaveGuard } from '@eduksx/ui/experimental';

// app.tsx: einmal, vor dem Router
installBackGuard();
createInertiaApp({ … });

// Formularseite
const { leave, question } = useLeaveGuard({ dirty, saving, onDiscard: zuruecksetzen });
<FormActions dirty={dirty} onSave={speichern} onCancel={() => leave(() => router.visit('/klassen'))} />
{question}

// EditSheet und SplitEditView fragen von selbst, sobald installBackGuard() aufgerufen ist
`}
            pruefen={[
                'Mit Eingabe «Zurück» im Browser drücken: Es folgt die Rückfrage «Änderungen verwerfen?», die Seite bleibt stehen',
                '«Weiter bearbeiten» lässt die Eingabe stehen; ein zweites «Zurück» fragt wieder',
                '«Verwerfen» leert die Eingabe und geht zum vorherigen Schritt; danach dasselbe mit «Vor»',
                'Ohne Eingabe führt «Zurück» ohne Rückfrage zurück',
            ]}
        />
    );
}

/* ---------- Eintrag wechseln (#478) ---------- */

const KLASSEN = ['Klasse 1a', 'Klasse 1b', 'Klasse 2a', 'Klasse 2b', 'Klasse 3a'].map((name, i) => ({ id: String(i), name }));
const KLASSEN_TEXTE = { previous: 'Vorherige Klasse', next: 'Nächste Klasse', noPrevious: 'Keine vorherige Klasse', noNext: 'Keine nächste Klasse' };

export function EintragWechselnSeite() {
    const [klasse, setKlasse] = useState('3');
    const name = KLASSEN.find((k) => k.id === klasse)!.name;
    const wechsel = { entries: KLASSEN, current: klasse, onSelect: setKlasse, label: 'Klasse wechseln', listLabel: 'Klassen', texts: KLASSEN_TEXTE };
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Klasse wechseln" className="flex min-h-72 flex-wrap items-start justify-between gap-3">
                        <h3 className="text-lg font-semibold" aria-live="polite">
                            {name}
                        </h3>
                        <EntrySwitch {...wechsel} />
                    </Example>
                    <Example label="Ohne Rahmen und während des Ladens" className="flex flex-wrap items-center gap-6">
                        <EntrySwitch {...wechsel} quiet />
                        <EntrySwitch {...wechsel} busy />
                    </Example>
                </div>
            }
            code={`
import { EntrySwitch } from '@eduksx/ui/experimental';

// Reihenfolge wie in der Liste, nach Filter und Sortierung
<EntrySwitch entries={klassen} current={klasse.id} onSelect={(id) => leave(() => router.visit(\`/klassen/\${id}\`))}
  label="Klasse wechseln" listLabel="Klassen"
  texts={{ previous: 'Vorherige Klasse', next: 'Nächste Klasse', noPrevious: 'Keine vorherige Klasse', noNext: 'Keine nächste Klasse' }} />
`}
            pruefen={[
                'Pfeile folgen der Reihenfolge der Liste und nennen im Tooltip das Ziel',
                'Bei «Klasse 3a» ist «Weiter» gesperrt, bleibt aber sichtbar und behält den Fokus',
                'Menü in der Mitte: alle Klassen, die geöffnete mit Haken und «(geöffnet)»; Pfeiltasten, Anfangsbuchstabe und Enter wirken',
                'Zum Abarbeiten einer Liste mit Stand und «Überspringen» dient «Liste abarbeiten»',
            ]}
        />
    );
}

/* ---------- Erneute Bestätigung (#476) ---------- */

const RICHTIG = '123456';

function BestaetigungBeispiel({ after, label }: { after: StepUpAfter; label: string }) {
    const [text, setText] = useState('Bitte bis Freitag erledigen');
    const [frisch, setFrisch] = useState(false);
    const [meldung, melden] = useState('');
    const stepUp = useStepUp();
    // Beispiel für den Server: Er verlangt die Bestätigung, bis ein Code gestimmt hat
    const senden = async () => (frisch ? 'gelöscht' : 'bestätigen');
    const loeschen = async () => {
        melden('');
        if (after === 'repeat') {
            const antwort = await stepUp.run(senden, (a) => a === 'bestätigen');
            melden(antwort === null ? 'Abgebrochen, nichts geändert.' : 'Bestätigt und Protokoll gelöscht.');
            return;
        }
        if ((await senden()) === 'gelöscht') melden('Protokoll gelöscht.');
        else melden((await stepUp.request()) ? 'Bestätigt. Bitte «Protokoll löschen» nochmals wählen.' : 'Abgebrochen, nichts geändert.');
    };
    return (
        <Example label={label} className="grid gap-4">
            <Field label="Bemerkung" id={`bestaetigung-${after}`} hint="Bleibt während der Bestätigung stehen.">
                <Input value={text} onChange={(e) => setText(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
                <Button variant="destructive" onClick={loeschen}>
                    Protokoll löschen
                </Button>
                {frisch && (
                    <Button variant="outline" onClick={() => setFrisch(false)}>
                        Bestätigung ablaufen lassen
                    </Button>
                )}
            </div>
            <Meldung text={meldung} />
            <StepUpDialog
                {...stepUp.dialog}
                onConfirm={async ({ code }) => {
                    await new Promise((r) => setTimeout(r, 400));
                    if (code !== RICHTIG) return 'Der Code stimmt nicht. Bitte den nächsten Code abwarten und nochmals eingeben.';
                    setFrisch(true);
                }}
                onPasskey={after === 'repeat' ? () => 'Im Beispiel ist kein Passkey hinterlegt.' : undefined}
            />
        </Example>
    );
}

/* Ablauf ausserhalb der Seite (#506): Der Server ist hier die Uhr des Browsers. */
const jetzt = () => Date.now() / 1000;

function AblaufBeispiel() {
    const [auth, setAuth] = useState(() => ({ serverNow: jetzt(), freshUntil: jetzt() + 100 }));
    const freshness = useFreshness(auth);
    const gilt = (sekunden: number) => setAuth({ serverNow: jetzt(), freshUntil: jetzt() + sekunden });
    return (
        <Example label="Bestätigung beim Anmeldedienst: Hinweis vor und nach dem Ablauf" className="grid gap-4">
            <FreshnessNotice freshness={freshness} href="#/erneute-bestaetigung" validMinutes={10} />
            <Field label="Bemerkung" id="bestaetigung-ablauf" hint="Bleibt stehen, weil die Bestätigung im neuen Tab geschieht.">
                <Input defaultValue="Bitte bis Freitag erledigen" />
            </Field>
            <div className="flex flex-wrap gap-2">
                <Button disabled={!freshness.canChange}>Speichern</Button>
                <Button variant="outline" onClick={() => gilt(600)}>
                    Beispiel: bestätigt
                </Button>
                <Button variant="outline" onClick={() => gilt(100)}>
                    Beispiel: läuft bald ab
                </Button>
                <Button variant="outline" onClick={() => gilt(0)}>
                    Beispiel: abgelaufen
                </Button>
            </div>
        </Example>
    );
}

export function ErneuteBestaetigungSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Alert>Im Beispiel gilt der Code {RICHTIG}. Ob eine Bestätigung nötig ist und ob der Code stimmt, entscheidet im Modul allein der Server.</Alert>
                    <BestaetigungBeispiel after="manual" label="Aktion danach selbst nochmals auslösen" />
                    <BestaetigungBeispiel after="repeat" label="Aktion läuft danach von selbst weiter, mit Passkey" />
                    <AblaufBeispiel />
                </div>
            }
            code={`
import { StepUpDialog, useStepUp } from '@eduksx/ui/experimental';

const stepUp = useStepUp();

// Aktion danach wiederholen, genau einmal; null = abgebrochen
const antwort = await stepUp.run(() => loeschen(id), (a) => a.status === 423);

// oder: Person löst die Aktion selbst nochmals aus
if (antwort.status === 423) await stepUp.request();

<StepUpDialog {...stepUp.dialog}                          // sagt von selbst, was danach geschieht
  onConfirm={async ({ code }) => (await pruefen(code)).fehler}   // Meldung bei Fehler, sonst nichts
  onPasskey={mitPasskey} />                                 // weglassen: ohne Passkey

// Bestätigung beim Anmeldedienst (andere Seite): Zeiten vom Server in Sekunden, einmal je Seite
const freshness = useFreshness({
  serverNow: auth.now,
  freshUntil: auth.freshUntil,
  onRefresh: () => router.reload({ only: ['auth'] }),       // nie die ganze Seite, sonst gehen Eingaben verloren
});
<FreshnessNotice freshness={freshness} href="/portal/bestaetigen?zurueck=/portal/rollen" unsaved={dirty} validMinutes={10} />
<Button disabled={!freshness.canChange}>Speichern</Button>  // nur Anzeigehilfe, der Server prüft immer
`}
            pruefen={[
                'Falscher Code: Meldung im Fenster, das Feld ist leer und hat den Fokus',
                `Code ${RICHTIG}: Fenster schliesst, die Bemerkung steht noch da, der Fokus ist wieder auf «Protokoll löschen»`,
                'Abbrechen, Esc und Klick daneben: «Abgebrochen, nichts geändert.»',
                'Oben muss die Aktion nochmals gewählt werden, unten läuft sie von selbst weiter',
                'Handy: Fenster ganz im Bild, Zifferntastatur',
                'Ablauf: «läuft bald ab» und «abgelaufen» ändern den Hinweis und «Speichern», die Bemerkung und der Fokus bleiben',
            ]}
        />
    );
}

/* ---------- Werkzeuge der Kopfzeile (#475) ---------- */

const WERKZEUGE: { value: HeaderTool; label: string }[] = [
    { value: 'search', label: 'Suche' },
    { value: 'view', label: 'Ansicht' },
    { value: 'fullscreen', label: 'Vollbild' },
    { value: 'colorScheme', label: 'Farbschema' },
    { value: 'contrast', label: 'Kontrast' },
    { value: 'appearance', label: 'Erscheinungsbild' },
];
const MENUE: NavGroup[] = [
    { id: 'personen', label: 'Personen', items: [{ id: 'klassen', label: 'Klassen', href: '#/kopfzeilen-werkzeuge' }] },
    { id: 'planung', label: 'Planung', items: [{ id: 'stundenplan', label: 'Stundenplan', href: '#/stundenplan' }] },
];
const SEITEN = pagesFromNav(MENUE);

export function KopfzeilenWerkzeugeSeite() {
    const [view, setView] = useState<ViewWidth>('optimized');
    const [ohne, setOhne] = useState<HeaderTool[]>([]);
    const werkzeuge = { pages: SEITEN, onNavigate: (href: string) => window.location.assign(href), view, onViewChange: setView, omit: ohne };
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Kopfzeile mit allen Werkzeugen" className="grid gap-4">
                        <div className="overflow-hidden rounded-md border border-border">
                            <AppHeader product="Glossary" homeUrl="#/kopfzeilen-werkzeuge" mobileActions={<HeaderTools {...werkzeuge} show="mobile" />}>
                                <HeaderTools {...werkzeuge} show="desktop" />
                            </AppHeader>
                        </div>
                        <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
                            <legend className="mb-2 text-sm font-medium">Zeigen</legend>
                            {WERKZEUGE.map((w) => (
                                <Checkbox key={w.value} label={w.label} checked={!ohne.includes(w.value)} onChange={() => setOhne((alt) => (alt.includes(w.value) ? alt.filter((x) => x !== w.value) : [...alt, w.value]))} />
                            ))}
                        </fieldset>
                    </Example>
                    <Example label="Zweites Modul mit Vorgaben der Schule" className="overflow-hidden p-0">
                        <AppHeader product="Planner" homeUrl="#/kopfzeilen-werkzeuge" mobileActions={<HeaderTools show="mobile" omit={['search']} />}>
                            <HeaderTools show="desktop" omit={['search', 'view']} appearance={{ defaults: { ...APPEARANCE_DEFAULTS, align: 'center' }, defaultsLabel: 'Vorgabe der Schule: zentriert' }} />
                        </AppHeader>
                    </Example>
                </div>
            }
            code={`
import { HeaderTools, pagesFromNav } from '@eduksx/ui/experimental';

const seiten = useMemo(() => pagesFromNav(menue), [menue]);     // Menü schon nach Rechten gefiltert
const werkzeuge = {
  pages: seiten, onNavigate: (href) => router.visit(href),
  view, onViewChange: setView, sideNav: true,
  appearance: { defaults: vorgabenDerSchule, defaultsLabel: 'Vorgabe der Schule' },
  omit: ['fullscreen'],                                          // weglassen ohne Lücke
  developer: auth.can['system.develop'],
};
<AppHeader product="Registry" mobileMenu={…} mobileActions={<HeaderTools {...werkzeuge} show="mobile" />}>
  <HeaderTools {...werkzeuge} show="desktop" />
</AppHeader>
`}
            pruefen={[
                'Reihenfolge und Abstände sind in beiden Kopfzeilen gleich: Suche, Ansicht, Vollbild, Farbschema, Kontrast, Erscheinungsbild',
                'Häkchen entfernen: Das Werkzeug verschwindet ohne Lücke, sein Befehl fehlt auch in der Suche',
                'Handy: Suche, «Darstellung» (Farbschema und Kontrast) und Erscheinungsbild bleiben erreichbar',
                'Suche findet «Klassen» und «Stundenplan» sowie «Farbschema: Dunkel»',
            ]}
        />
    );
}

/* ---------- Umgebungsvariablen (#480) ---------- */

const UMGEBUNG: EnvironmentGroup[] = [
    {
        id: 'anwendung',
        label: 'Anwendung',
        variables: [
            { name: 'APP_NAME', visible: true, value: 'EduKSX-Muster', description: 'Name des Moduls in Kopfzeile und Mails', origin: 'Datei .env' },
            { name: 'APP_ENV', visible: true, value: 'test', description: 'Umgebung: dev, test oder prod', origin: 'Umgebung' },
            { name: 'APP_KEY', set: true, description: 'Schlüssel für Sitzungen und verschlüsselte Felder', origin: 'Umgebung' },
            { name: 'APP_TIMEZONE', visible: true, value: 'Europe/Zurich', description: 'Zeitzone der Anzeige', origin: 'Vorgabe' },
        ],
    },
    {
        id: 'mail',
        label: 'Mail',
        variables: [
            { name: 'MAIL_HOST', visible: true, value: 'mail.muster.example', description: 'Mailserver', origin: 'Datei .env' },
            { name: 'MAIL_PASSWORD', set: false, description: 'Passwort für den Mailserver', origin: 'Umgebung' },
            { name: 'MAIL_REPLY_TO', visible: true, value: null, description: 'Antwortadresse; ohne Wert gilt der Absender', origin: 'Vorgabe' },
        ],
    },
    { id: 'weitere', label: 'Weitere', variables: [{ name: 'PARTNER_TOKEN', set: true, description: 'Nicht in der Positivliste, gilt darum als geheim', origin: 'Umgebung' }] },
];

export function UmgebungsvariablenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Umgebungsvariablen nach Gruppen">
                    <EnvironmentVariables groups={UMGEBUNG} />
                </Example>
            }
            code={`
import { EnvironmentVariables, type EnvironmentGroup } from '@eduksx/ui/experimental';

const groups: EnvironmentGroup[] = [{ id: 'app', label: 'Anwendung', variables: [
  { name: 'APP_ENV', visible: true, value: 'test', description: 'Umgebung', origin: 'Umgebung' },  // auf der Positivliste
  { name: 'APP_KEY', set: true, description: 'Schlüssel für Sitzungen' },   // geheim: kein Feld für den Wert
] }];
<EnvironmentVariables groups={groups} />

// Pflicht auf dem Server: Positivliste, eigenes Recht, frischer zweiter Faktor, no-store, Aufruf im Protokoll
`}
            pruefen={[
                'APP_KEY und PARTNER_TOKEN zeigen nur «gesetzt», MAIL_PASSWORD und MAIL_REPLY_TO «nicht gesetzt»',
                'Suche nach «mail» und Filter «Nur nicht gesetzte» wirken zusammen; Zurücksetzen hebt beides auf',
                'Kein Export, nichts lässt sich ändern',
                'Handy: eine Karte je Variable; hell, dunkel und Kontrast lesbar',
            ]}
        />
    );
}

/* ---------- Datenbankschema (#481) ---------- */

const id = { name: 'id', type: 'bigint', key: 'primary' as const, description: 'Eindeutige Nummer' };
const zu = (name: string, table: string, description?: string) => ({ name, type: 'bigint', references: { table, column: 'id' }, description });
const SCHEMA: SchemaTable[] = [
    { name: 'schulen', description: 'Eine Zeile je Schule', columns: [id, { name: 'name', type: 'varchar(120)', description: 'Name der Schule' }, { name: 'kuerzel', type: 'varchar(12)', key: 'unique' }] },
    { name: 'schuljahre', description: 'Beginn und Ende je Schuljahr', columns: [id, { name: 'beginn', type: 'date' }, { name: 'ende', type: 'date' }] },
    { name: 'klassen', description: 'Klassen je Schule und Schuljahr', columns: [id, zu('schule_id', 'schulen', 'Schule der Klasse'), zu('schuljahr_id', 'schuljahre'), { name: 'name', type: 'varchar(40)' }, { name: 'aktiv', type: 'boolean', default: 'true' }] },
    { name: 'raeume', description: 'Zimmer und andere Räume', columns: [id, zu('schule_id', 'schulen'), { name: 'name', type: 'varchar(40)' }] },
    { name: 'faecher', description: 'Fächer nach Lehrplan', columns: [id, zu('ober_fach_id', 'faecher', 'Übergeordnetes Fach'), { name: 'name', type: 'varchar(80)' }] },
    { name: 'lektionen', description: 'Eine Zeile je Lektion im Stundenplan', columns: [id, zu('klasse_id', 'klassen'), zu('fach_id', 'faecher'), zu('raum_id', 'raeume'), { name: 'wochentag', type: 'smallint' }, { name: 'bemerkung', type: 'text', nullable: true }, { name: 'erfasst_von', type: 'bigint', references: { hidden: true } }] },
    { name: 'einstellungen', description: 'Einstellungen des Moduls', columns: [{ name: 'schluessel', type: 'varchar(80)', key: 'primary' }, { name: 'wert', type: 'json', nullable: true }] },
];

export function DatenbankschemaSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Schema mit Diagramm und Tabellen">
                    <DatabaseSchema tables={SCHEMA} />
                </Example>
            }
            code={`
import { DatabaseSchema, type SchemaTable } from '@eduksx/ui/experimental';

const tables: SchemaTable[] = [{ name: 'klassen', description: 'Klassen je Schule', columns: [
  { name: 'id', type: 'bigint', key: 'primary' },
  { name: 'schule_id', type: 'bigint', references: { table: 'schulen', column: 'id' }, description: 'Schule der Klasse' },
] }];
<DatabaseSchema tables={tables} />
<DatabaseSchema tables={freigegeben} defaultView="tables" headingLevel={2} />   // öffentliche Seite: nur einzeln freigegebene,
// Verweise auf andere Tabellen als references: { hidden: true }
`}
            pruefen={[
                'Diagramm: Pfeile führen von der verweisenden Spalte zur anderen Tabelle, «faecher» verweist auf sich selbst',
                'Mit Tab und Enter eine Tabelle wählen: Linien hervorgehoben, alle Spalten darunter als Tabelle',
                '«Alle Spalten», Vergrössern und Verkleinern; die Fläche lässt sich mit den Pfeiltasten rollen',
                'Reiter «Tabellen» zeigt dieselben Angaben ohne Diagramm; Suche nach «schule_id» findet zwei Tabellen',
                'Handy: Die Tabellen stehen zuerst; hell, dunkel und Kontrast lesbar',
            ]}
        />
    );
}

/* ---------- Zugriff je Seite (#482) ---------- */

const ZUGRIFF: PageAccessEntry[] = [
    { id: 'klassen', page: 'Klassen', href: '#/zugriff-je-seite', area: 'Personen', permission: 'classes.view', permissionLabel: 'Klassen ansehen', roles: ['Schulleitung', 'Schulverwaltung', 'Lehrperson'], otherWays: [{ label: 'PDF «Klassenliste»' }, { label: 'Export CSV', permission: 'classes.export' }] },
    { id: 'pensen', page: 'Pensen', href: '#/zugriff-je-seite', area: 'Personen', permission: 'workloads.view', permissionLabel: 'Pensen ansehen', roles: ['Schulleitung'], otherWays: [{ label: 'Export CSV', permission: 'workloads.export' }] },
    { id: 'rollen', page: 'Berechtigungen und Rollen', area: 'Administration', permission: 'roles.manage', permissionLabel: 'Rollen verwalten', roles: ['Administration'] },
    { id: 'umgebung', page: 'Umgebungsvariablen', area: 'Administration', permission: 'environment.view', permissionLabel: 'Umgebung ansehen', roles: [] },
    { id: 'profil', page: 'Eigenes Profil', area: 'Allgemein', permission: null, roles: [] },
    { id: 'impressum', page: 'Impressum', area: 'Allgemein', permission: null, openTo: 'public', roles: [] },
];
const ROLLEN = ['Administration', 'Schulleitung', 'Schulverwaltung', 'Lehrperson'];

export function ZugriffJeSeiteSeite() {
    const [recht, setRecht] = useState<'ohne' | 'mit'>('ohne');
    const anzahl = useMemo(() => (recht === 'mit' ? { Administration: 2, Schulleitung: 3, Schulverwaltung: 4, Lehrperson: 41 } : undefined), [recht]);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Seiten mit Recht, Rollen und weiteren Wegen" className="grid gap-4">
                    <ToggleGroup
                        label="Recht der Benutzerverwaltung"
                        options={[
                            { value: 'ohne', label: 'Ohne Benutzerverwaltung' },
                            { value: 'mit', label: 'Mit Benutzerverwaltung (Anzahl je Rolle)' },
                        ]}
                        value={recht}
                        onChange={setRecht}
                        className="justify-self-start"
                    />
                    <PageAccess entries={ZUGRIFF} roles={ROLLEN} roleCounts={anzahl} />
                </Example>
            }
            code={`
import { PageAccess, type PageAccessEntry } from '@eduksx/ui/experimental';

const entries: PageAccessEntry[] = [{ id: 'klassen', page: 'Klassen', href: '/klassen', area: 'Personen',
  permission: 'classes.view', permissionLabel: 'Klassen ansehen', roles: ['Schulleitung', 'Lehrperson'],
  otherWays: [{ label: 'Export CSV', permission: 'classes.export' }] }];
<PageAccess entries={entries} roles={rollen} linkComponent={InertiaLink}
  roleCounts={auth.can['users.manage'] ? anzahlJeRolle : undefined} />   // Anzahl nur mit diesem Recht, geprüft auf dem Server
`}
            pruefen={[
                'Je Seite Recht in Worten und als Kennung, Rollen als Kennzeichen; keine Namen von Personen',
                'Filter «Lehrperson»: Klassen, Eigenes Profil und Impressum bleiben; Suche nach «export» findet Klassen und Pensen',
                'Anzahl je Rolle erscheint nur mit «Mit Benutzerverwaltung»',
                '«Umgebungsvariablen» zeigt «keine Rolle», «Impressum» «Ohne Anmeldung»',
                'Handy: eine Karte je Seite',
            ]}
        />
    );
}
