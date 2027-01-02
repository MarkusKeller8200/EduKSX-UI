import { cn } from '../../../../src/lib/cn';
import { useState } from 'react';
import { Button } from '../../../../src/components/button';
import { BookOpen, Building2, CalendarDays, CircleQuestionMark, FlaskConical, Landmark, ListChecks, LogOut, MonitorSmartphone, Network, Printer, Settings, ShoppingCart, SunMoon, User, Users } from 'lucide-react';
import { BrandWordmark } from '../../../../src/components/brand-wordmark';
import { Breadcrumbs, ContextMenu, DropdownMenu, MoreMenu, NavMenu, type MenuItem } from '../../../../src/components/menu';
import {
    SIDEBAR_OVERLAY_LABELS,
    setSidebarOverlay,
    SideNav,
    SideNavHeader,
    SideNavLanguage,
    SideNavUser,
    SideNavVersion,
    SidebarLayout,
    useSidebarOverlaySetting,
    type NavGroup,
    type SideNavVariant,
    type SidebarOverlay,
} from '../../../../src/components/side-nav';
import { EditSheet } from '../../../../src/components/edit-sheet';
import { Field, Input, Textarea } from '../../../../src/components/field';
import { MorePages } from '../../../../src/components/more-pages';
import { Pagination } from '../../../../src/components/pagination';
import { Sheet, type SheetSide } from '../../../../src/components/sheet';
import { SplitEditView } from '../../../../src/components/split-edit-view';
import { SplitView } from '../../../../src/components/split-view';
import { Stepper } from '../../../../src/components/stepper';
import { CheckSymbol, InfoSymbol, LayoutGridSymbol, MenuSymbol } from '../../../../src/components/symbols';
import { Tabs, type TabItem } from '../../../../src/components/tabs';
import { Collapsible, Toggle, ToggleGroup } from '../../../../src/components/toggle';
import { TextButton } from '../../../../src/components/text-button';
import { AuswahlKnoepfeBeispiel, HilfeBeispiel } from './registry-runde-2';
import { useTabParam } from '../../../../src/lib/tab-param';
import { Example } from '../../ui';
import { PROFILBILD } from './profilbild';
import { BausteinSeite } from './vorlage';

/* Seiten der Bausteine «Navigation & Aufbau» aus dem INTRANET (#136). Beispiele mit erfundenen Daten. */

function useMeldung() {
    const [text, setText] = useState('');
    const anzeige = (
        <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
            {text}
        </p>
    );
    return [anzeige, setText] as const;
}

const aktionen = (melden: (t: string) => void): MenuItem[] => [
    { id: 'oeffnen', label: 'Öffnen', onSelect: () => melden('«Öffnen» gewählt') },
    { id: 'umbenennen', label: 'Umbenennen', shortcut: 'F2', onSelect: () => melden('«Umbenennen» gewählt') },
    { id: 'loeschen', label: 'Löschen', destructive: true, onSelect: () => melden('«Löschen» gewählt (würde nachfragen)') },
    { id: 'kopieren', label: 'Kopieren', shortcut: 'Ctrl+D', onSelect: () => melden('«Kopieren» gewählt') },
    { id: 'archiv', label: 'Archivieren', disabled: true, onSelect: () => undefined },
];

/** Menü oben: sechs Hauptpunkte sind die Obergrenze (KONZEPT-BAUSTEINE 2.17b). */
const MENUE_OBEN: NavGroup[] = [
    { id: 'o-start', label: 'Übersicht', icon: <Landmark />, href: '#/menue' },
    { id: 'o-lernende', label: 'Lernende', icon: <Users />, items: [{ id: 'o-alle', label: 'Alle Lernenden', href: '#/menue' }, { id: 'o-neu', label: 'Neu erfassen', href: '#/menue' }] },
    { id: 'o-klassen', label: 'Klassen', icon: <BookOpen />, href: '#/menue' },
    { id: 'o-zuteilung', label: 'Zuteilung', icon: <ListChecks />, href: '#/menue' },
    { id: 'o-kalender', label: 'Kalender', icon: <CalendarDays />, href: '#/menue' },
    { id: 'o-einstellungen', label: 'Einstellungen', icon: <Settings />, items: [{ id: 'o-konten', label: 'Konten', href: '#/menue' }, { id: 'o-schule', label: 'Schule', href: '#/menue' }] },
];

const MENUE: NavGroup[] = [
    { id: 'start', label: 'Start', href: '#/menue', color: 'var(--chart-1)' },
    {
        id: 'begriffe',
        label: 'Begriffe',
        color: 'var(--chart-2)',
        items: [
            { id: 'begriffe-alle', label: 'Alle Begriffe', href: '#/menue' },
            { id: 'begriffe-neu', label: 'Neu erfassen', href: '#/menue' },
            { id: 'begriffe-pruefen', label: 'Zu prüfen', href: '#/menue' },
        ],
    },
    {
        id: 'verwaltung',
        label: 'Verwaltung',
        color: 'var(--chart-4)',
        items: [
            { id: 'konten', label: 'Konten', href: '#/menue' },
            { id: 'einstellungen', label: 'Einstellungen', href: '#/menue' },
        ],
    },
];

/* Seitenleiste mit allen Möglichkeiten aus 2.17a (#174): drei Ebenen, geplant, extern, Fachanwendung. Erfundene Bereiche. */
const LEISTE: NavGroup[] = [
    {
        id: 'personen',
        label: 'Personen & Organisation',
        short: 'Personen',
        icon: <Users />,
        color: 'var(--chart-2)',
        items: [
            { id: 'p-liste', label: 'Personen', href: '#/menue', icon: <Users /> },
            { id: 'p-klassen', label: 'Klassen', href: '#/menue', icon: <ListChecks /> },
        ],
    },
    {
        id: 'unterricht',
        label: 'Unterricht',
        icon: <BookOpen />,
        color: 'var(--chart-3)',
        items: [
            { id: 'u-plan', label: 'Stundenplan', href: '#/menue', icon: <CalendarDays /> },
            {
                id: 'u-fach',
                label: 'Fachanwendungen',
                icon: <MonitorSmartphone />,
                items: [
                    { id: 'u-fach-a', label: 'Lernplattform', href: '#/menue', collapse: true },
                    { id: 'u-fach-b', label: 'Bibliothek (extern)', href: 'https://example.org', external: 'tab' },
                    { id: 'u-fach-c', label: 'Rechner (Fenster)', href: 'https://example.org', external: 'window', windowSize: { width: 50, height: 70 } },
                ],
            },
        ],
    },
    {
        id: 'bestellen',
        label: 'Bestellen',
        icon: <ShoppingCart />,
        color: 'var(--chart-4)',
        items: [
            { id: 'b-material', label: 'Material', href: '#/menue', icon: <ShoppingCart /> },
            { id: 'b-geraete', label: 'Geräte', href: '#/menue', icon: <MonitorSmartphone />, planned: true },
        ],
    },
    {
        id: 'verwaltung',
        label: 'Verwaltung',
        icon: <Landmark />,
        color: 'var(--chart-5)',
        items: [
            { id: 'v-raeume', label: 'Räume', href: '#/menue', icon: <Building2 /> },
            { id: 'v-anlaesse', label: 'Anlässe', href: '#/menue', icon: <CalendarDays /> },
        ],
    },
    { id: 'einstellungen', label: 'Einstellungen', short: 'Optionen', icon: <Settings />, href: '#/menue' },
    {
        id: 'prototyp',
        label: 'Prototyp',
        icon: <FlaskConical />,
        items: [{ id: 'pr-status', label: 'Freigaben & Status', href: '#/menue', icon: <ListChecks /> }],
    },
];

const SPRACHEN = [
    { code: 'de-CH', label: 'Deutsch' },
    { code: 'fr-CH', label: 'Français' },
    { code: 'it-CH', label: 'Italiano' },
    { code: 'en-GB', label: 'English' },
];

const VARIANTEN: Record<SideNavVariant, string> = { schlicht: 'Schlicht', flaeche: 'Fläche', balken: 'Balken' };

/** Anzahl offener Einträge (#446): zugeklappt steht die Summe am Hauptmenü */
const MIT_ANZAHL: NavGroup[] = [
    {
        id: 'a-schule',
        label: 'Schule',
        icon: <User />,
        color: 'var(--chart-1)',
        items: [
            { id: 'a-klassen', label: 'Klassen' },
            { id: 'a-rueck', label: 'Rückmeldungen der Eltern und Erziehungsberechtigten', count: 3 },
            { id: 'a-antraege', label: 'Anträge', count: 120 },
            { id: 'a-leer', label: 'Mahnungen', count: 0 },
        ],
    },
    { id: 'a-admin', label: 'Verwaltung', icon: <Settings />, color: 'var(--chart-2)', items: [{ id: 'a-import', label: 'Importe', count: 4 }, { id: 'a-konten', label: 'Konten', count: 2 }] },
    { id: 'a-hilfe', label: 'Hilfe', icon: <CircleQuestionMark />, color: 'var(--chart-3)', href: '#/menue', count: 1, countLabel: 'neu' },
];

function Leiste({ variant }: { variant: SideNavVariant }) {
    // Eigenständig: folgt nicht der Seitenleiste der Testseite (eingeklappt), Fläche wie ausserhalb von `SidebarLayout`
    return <SideNav groups={LEISTE} current="u-plan" variant={variant} iconOnly={false} className="rounded-lg bg-sidebar p-2" label={`Hauptmenü, Variante ${VARIANTEN[variant]}`} />;
}

function Rahmen({ variant, modus, mitText, mitBild, melden }: { variant: SideNavVariant; mitText: boolean; mitBild: boolean; modus: 'desk' | 'mobile'; melden: (t: string) => void }) {
    const [sprache, setSprache] = useState('de-CH');
    return (
        <div className="overflow-hidden rounded-lg border border-border" style={{ height: '36rem' }}>
            <SidebarLayout
                forceMode={modus}
                collapsedText={mitText}
                height="36rem"
                header={<SideNavHeader brand={<BrandWordmark suffix="Intranet" className="text-lg" />} module="intranet" organization="Schule Musterdorf" homeHref="#/menue" />}
                nav={<SideNav groups={LEISTE} current="u-plan" variant={variant} storageKey="beispiel" />}
                footer={
                    <>
                        <SideNavVersion version="0.9.0" build="4a20da5" stage="Developer Release" stageTitle="7 Änderungen seit 0.8.0 – Ziel 0.10.0" note="Prototyp" href="#/menue" />
                        <SideNavLanguage languages={SPRACHEN} value={sprache} onChange={setSprache} />
                        <SideNavUser
                            name="Alex Muster"
                            detail="alex@schule.example"
                            image={mitBild ? PROFILBILD : undefined}
                            role="Lehrperson"
                            items={[
                                { id: 'profil', label: 'Profil', icon: <User />, onSelect: () => melden('«Profil» gewählt') },
                                { id: 'einstellungen', label: 'Einstellungen', icon: <Settings />, onSelect: () => melden('«Einstellungen» gewählt') },
                                { id: 'darstellung', label: 'Darstellung', icon: <SunMoon />, onSelect: () => melden('«Darstellung» gewählt') },
                                { id: 'hilfe', label: 'Hilfe', icon: <CircleQuestionMark />, onSelect: () => melden('«Hilfe» gewählt') },
                                { id: 'sitemap', label: 'Sitemap', icon: <Network />, onSelect: () => melden('«Sitemap» gewählt') },
                                { id: 'abmelden', label: 'Abmelden', icon: <LogOut />, separatorBefore: true, onSelect: () => melden('«Abmelden» gewählt') },
                            ]}
                        />
                    </>
                }
                topbar={<Breadcrumbs label="Pfad im Beispiel" items={[{ label: 'Unterricht' }, { label: 'Stundenplan' }]} />}
            >
                <div className="space-y-2 p-4 text-sm">
                    <p className="font-medium">Inhalt der Seite</p>
                    <p className="text-muted-foreground">Ctrl/⌘ B oder der Knopf links oben klappt die Seitenleiste auf die Hauptmenüs ein; ein Klick auf ein Hauptmenü öffnet seine Seiten daneben. Die Trennlinie am rechten Rand ändert die Breite (Ziehen, Pfeiltasten, Doppelklick).</p>
                </div>
            </SidebarLayout>
        </div>
    );
}

export function MenueSeite() {
    const [meldung, melden] = useMeldung();
    const [menueOffen, setMenueOffen] = useState(false);
    const [variant, setVariant] = useState<SideNavVariant>('flaeche');
    const [modus, setModus] = useState<'desk' | 'mobile'>('desk');
    const [mitText, setMitText] = useState(true);
    const [mitBild, setMitBild] = useState(true);
    const ueberlagernd = useSidebarOverlaySetting();
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Seitenleiste in drei Varianten" className="grid gap-6 md:grid-cols-3">
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Variante «Schlicht»</p>
                            <Leiste variant="schlicht" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Variante «Fläche»</p>
                            <Leiste variant="flaeche" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Variante «Balken» (Vorgabe)</p>
                            <Leiste variant="balken" />
                        </div>
                    </Example>
                    <Example label="Seitenleiste mit Anzahl" className="flex flex-wrap items-start gap-6">
                        {(['schlicht', 'flaeche', 'balken'] as const).map((v) => (
                            <div key={v} className="w-64 max-w-full">
                                <SideNav groups={MIT_ANZAHL} current="a-klassen" variant={v} iconOnly={false} label={`Hauptmenü mit Anzahl, ${VARIANTEN[v]}`} className="rounded-lg bg-sidebar p-2" />
                            </div>
                        ))}
                        <div className="w-24">
                            <SideNav groups={MIT_ANZAHL} current="a-klassen" variant="schlicht" iconOnly label="Hauptmenü mit Anzahl, eingeklappt" className="rounded-lg bg-sidebar p-1.5" />
                        </div>
                        <div className="w-14">
                            <SideNav groups={MIT_ANZAHL} current="a-klassen" variant="flaeche" iconOnly iconText={false} label="Hauptmenü mit Anzahl, nur Symbole" className="rounded-lg bg-sidebar p-1.5" />
                        </div>
                    </Example>
                    <Example label="Eingeklappt mit Text und nur Symbole" className="flex flex-wrap gap-6">
                        {(['schlicht', 'flaeche', 'balken'] as const).flatMap((v) =>
                            [true, false].map((text) => (
                                <div key={`${v}-${text}`} className="space-y-1">
                                    <p className="text-xs font-medium text-muted-foreground">
                                        {VARIANTEN[v]}
                                        {text ? '' : ', Symbole'}
                                    </p>
                                    <SideNav groups={LEISTE} current="u-plan" variant={v} iconOnly iconText={text} label={`Hauptmenü eingeklappt, ${VARIANTEN[v]}, ${text ? 'mit Text' : 'nur Symbole'}`} className={cn('rounded-lg bg-sidebar p-1.5', text ? 'w-24' : 'w-14')} />
                                </div>
                            )),
                        )}
                    </Example>
                    <div className="flex flex-wrap items-center gap-3">
                        <ToggleGroup
                            label="Variante"
                            value={variant}
                            onChange={setVariant}
                            options={[
                                { value: 'schlicht', label: 'Schlicht' },
                                { value: 'flaeche', label: 'Fläche' },
                                { value: 'balken', label: 'Balken' },
                            ]}
                        />
                        <ToggleGroup
                            label="Gerät"
                            value={modus}
                            onChange={setModus}
                            options={[
                                { value: 'desk', label: 'Desktop' },
                                { value: 'mobile', label: 'Handy' },
                            ]}
                        />
                        <ToggleGroup
                            label="Eingeklappt"
                            value={mitText ? 'text' : 'symbole'}
                            onChange={(v: string) => setMitText(v === 'text')}
                            options={[
                                { value: 'text', label: 'Eingeklappt: mit Text' },
                                { value: 'symbole', label: 'Eingeklappt: nur Symbole' },
                            ]}
                        />
                        <ToggleGroup
                            label="Person"
                            value={mitBild ? 'bild' : 'initialen'}
                            onChange={(v: string) => setMitBild(v === 'bild')}
                            options={[
                                { value: 'bild', label: 'Person: mit Bild' },
                                { value: 'initialen', label: 'Person: Initialen' },
                            ]}
                        />
                        <ToggleGroup
                            label="Menü überlagernd"
                            value={ueberlagernd}
                            onChange={(v: SidebarOverlay) => setSidebarOverlay(v)}
                            options={(Object.keys(SIDEBAR_OVERLAY_LABELS) as SidebarOverlay[]).map((k) => ({ value: k, label: `Überlagernd: ${SIDEBAR_OVERLAY_LABELS[k]}` }))}
                        />
                    </div>
                    <Example label="Seitenleiste mit Kopf und Fuss">
                        <Rahmen variant={variant} modus={modus} mitText={mitText} mitBild={mitBild} melden={melden} />
                    </Example>
                    {meldung}
                    <Example label="Aktionsmenü und Breadcrumbs" className="space-y-4">
                        <Breadcrumbs items={[{ label: 'Begriffe' }, { label: 'Bereich Planung', href: '#/menue' }, { label: 'Neu erfassen' }]} onMenu={() => setMenueOffen(true)} />
                        <div className="flex flex-wrap items-center gap-3">
                            <DropdownMenu trigger="Aktionen" label="Aktionen zum Begriff" items={aktionen(melden)} />
                            <MoreMenu items={aktionen(melden)} label="Weitere Aktionen zu «Lernziel»" />
                        </div>
                    </Example>
                    <Example label="Gesperrte Aktion mit Grund und Symbolknopf" className="flex flex-wrap items-center gap-3">
                        <DropdownMenu
                            trigger="Klasse 1a"
                            label="Aktionen zur Klasse 1a"
                            items={[
                                { id: 'oeffnen', label: 'Öffnen', onSelect: () => melden('«Öffnen» gewählt') },
                                { id: 'abschliessen', label: 'Abschliessen', disabled: true, disabledReason: 'Zuerst alle Kinder zuteilen', onSelect: () => melden('darf nicht erscheinen') },
                                { id: 'archiv', label: 'Archivieren', disabled: true, onSelect: () => undefined },
                            ]}
                        />
                        <DropdownMenu trigger={<Printer />} label="Drucken" chevron={false} items={[{ id: 'liste', label: 'Klassenliste', onSelect: () => melden('«Klassenliste» gewählt') }, { id: 'etiketten', label: 'Etiketten', onSelect: () => melden('«Etiketten» gewählt') }]} />
                    </Example>
                    <Example label="Navigationsmenü oben">
                        <NavMenu groups={MENUE} current="konten" />
                    </Example>
                    <Example label="Menü oben mit Symbolen und Fläche">
                        <NavMenu groups={MENUE_OBEN} current="o-klassen" label="Menü oben mit Fläche" variant="flaeche" icons overflow="more" />
                    </Example>
                    <Example label="Menü oben, Rest unter «Mehr»">
                        <div className="max-w-96">
                            <NavMenu groups={MENUE_OBEN} current="o-konten" label="Menü oben mit Mehr" overflow="more" />
                        </div>
                    </Example>
                    <Sheet open={menueOffen} onOpenChange={setMenueOffen} side="left" size="sm" title="Menü">
                        <SideNav groups={MENUE} current="begriffe-neu" iconOnly={false} label="Hauptmenü im Seitenpanel" className="bg-transparent p-0" />
                    </Sheet>
                </div>
            }
            code={`
import { SidebarLayout, SideNav, SideNavHeader, SideNavVersion, SideNavLanguage, SideNavUser, Breadcrumbs } from '@eduksx/ui';

<SidebarLayout
  header={<SideNavHeader brand={<BrandWordmark suffix="Intranet" />} module="intranet" organization="Schule Musterdorf" />}
  nav={<SideNav groups={menue} current="u-plan" variant="flaeche" storageKey="intranet" />}
  footer={<>
    <SideNavVersion version="0.9.0" build="4a20da5" stage="Developer Release" href="/versionen" />
    <SideNavLanguage languages={sprachen} value={sprache} onChange={setSprache} />
    <SideNavUser name="Alex Muster" image={person.bild} email="alex@schule.example" role="Lehrperson" items={personMenue} />
  </>}
  topbar={<Breadcrumbs items={pfad} />}
>
  {seite}
</SidebarLayout>

{/* Menü oben: höchstens sechs Hauptpunkte und eine Unterebene, sonst Seitenleiste */}
<NavMenu groups={menue} current="klassen" variant="flaeche" icons overflow="more" />
`}
            pruefen={[
                'Varianten «Fläche» und «Balken»: Farben nur aus Tokens, Schrift in Textfarbe; im Kontrastmodus Fläche ohne Tönung mit Rahmen',
                'Steuerung: «Alle Menüs auf-/zuklappen» und «Nur ein Menü offen»; Zustand bleibt nach Neuladen (am Bildschirm)',
                'Zugeklappte Gruppe mit der aktuellen Seite zeigt einen Punkt (Bildschirmleser: «enthält die aktuelle Seite»)',
                'Höchstens drei Ebenen; «geplant» gedämpft; externe Links mit Symbol, neuer Tab bzw. neues Fenster',
                'Ctrl/⌘ B klappt ein: ein Eintrag je Hauptmenü, Klick öffnet die Seiten daneben, Esc schliesst', 'Trennlinie: Ziehen, Pfeiltasten 16 px, Doppelklick = 256 px',
                'Überlagernd und Handy: Seitenleiste im Seitenpanel von links; auf dem Handy Wischen öffnet und schliesst',
                'Kopf und Fuss stehen fest, nur die Menüs scrollen; Person öffnet ihr Menü nach oben',
                'Menü oben: höchstens sechs Hauptpunkte; was nicht passt, steht unter «Mehr», Esc und Klick daneben schliessen',
                'Aktionsmenü: Pfeiltasten, Pos1/Ende, Anfangsbuchstabe, Enter, Esc; Gefährliches zuletzt',
            ]}
        />
    );
}

function BearbeitenBeispiel() {
    const [offen, setOffen] = useState(false);
    const [gespeichert, setGespeichert] = useState('Klasse 1a');
    const [name, setName] = useState(gespeichert);
    const [speichert, setSpeichert] = useState(false);
    return (
        <Example label="Bearbeiten mit Rückfrage" className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => (setName(gespeichert), setOffen(true))}>
                {gespeichert} bearbeiten
            </Button>
            <EditSheet
                open={offen}
                onOpenChange={setOffen}
                title="Klasse bearbeiten"
                dirty={name !== gespeichert}
                saving={speichert}
                onDiscard={() => setName(gespeichert)}
                onSave={() => {
                    setSpeichert(true);
                    window.setTimeout(() => {
                        setSpeichert(false);
                        setGespeichert(name);
                        setOffen(false);
                    }, 800);
                }}
            >
                <Field label="Name der Klasse">
                    <Input value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
            </EditSheet>
        </Example>
    );
}

type Ort = 'links' | 'rechts' | 'gross';

/** Ort des Eingabefensters auf grossen Bildschirmen (#468): beim Klick, bei wenig Platz oben, rechtsbündig oder in der Mitte. */
function OrtBeispiel() {
    const [offen, setOffen] = useState(false);
    const [ort, setOrt] = useState<Ort>('links');
    const [frist, setFrist] = useState('');
    const oeffnen = (o: Ort) => {
        setOrt(o);
        setFrist('');
        setOffen(true);
    };
    const gross = ort === 'gross';
    return (
        <Example label="Eingabefenster beim Klick oder in der Mitte" className="grid gap-3">
            <p className="text-sm text-muted-foreground">Ab 1280 Pixel Fensterbreite. Scrolle einen Link an den unteren Rand, dann öffnet das Fenster oberhalb.</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <TextButton onClick={() => oeffnen('links')}>Frist ändern</TextButton>
                <TextButton onClick={() => oeffnen('gross')}>Lehrperson zuweisen (gross)</TextButton>
                <TextButton onClick={() => oeffnen('rechts')}>Frist am rechten Rand</TextButton>
            </div>
            <EditSheet open={offen} onOpenChange={setOffen} size={gross ? 'lg' : 'md'} title={gross ? 'Lehrperson zuweisen' : 'Frist ändern'} description="Klassenliste der Gemeinde Musterwil" dirty={frist !== ''} onSave={() => setOffen(false)}>
                <Field label={gross ? 'Name' : 'Neue Frist'}>
                    <Input value={frist} onChange={(e) => setFrist(e.target.value)} />
                </Field>
                {gross &&
                    ['E-Mail', 'Telefon', 'Notiz'].map((f) => (
                        <Field key={f} label={f}>
                            {f === 'Notiz' ? <Textarea rows={4} /> : <Input />}
                        </Field>
                    ))}
            </EditSheet>
        </Example>
    );
}

export function SeitenpanelSeite() {
    const [seite, setSeite] = useState<SheetSide | null>(null);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Seitenpanel" className="flex flex-wrap gap-3">
                        <Button variant="outline" onClick={() => setSeite('right')}>
                            Details von rechts
                        </Button>
                        <Button variant="outline" onClick={() => setSeite('left')}>
                            <MenuSymbol /> Menü von links
                        </Button>
                        <Button variant="outline" onClick={() => setSeite('bottom')}>
                            Aktionen von unten
                        </Button>
                        <Sheet
                            open={seite !== null}
                            onOpenChange={(o) => !o && setSeite(null)}
                            side={seite ?? 'right'}
                            title={seite === 'left' ? 'Menü' : seite === 'bottom' ? 'Aktionen' : 'Begriff «Lernziel»'}
                            description={seite === 'right' ? 'Zuletzt geändert am 3. Dezember durch Anna Muster.' : undefined}
                            footer={
                                seite === 'right' ? (
                                    <>
                                        <Button variant="outline" onClick={() => setSeite(null)}>
                                            Abbrechen
                                        </Button>
                                        <Button onClick={() => setSeite(null)}>Speichern</Button>
                                    </>
                                ) : undefined
                            }
                        >
                            {seite === 'left' ? (
                                <SideNav groups={MENUE} current="start" iconOnly={false} className="bg-transparent p-0" />
                            ) : seite === 'bottom' ? (
                                <div className="grid gap-2">
                                    {['Teilen', 'Kopieren', 'Archivieren'].map((a) => (
                                        <Button key={a} variant="ghost" className="justify-start" onClick={() => setSeite(null)}>
                                            {a}
                                        </Button>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm">Ein Lernziel beschreibt, was die Lernenden am Ende einer Einheit können. Beispieltext ohne echte Daten.</p>
                            )}
                        </Sheet>
                    </Example>
                    <BearbeitenBeispiel />
                    <OrtBeispiel />
                    <HilfeBeispiel />
                </div>
            }
            code={`
import { Sheet } from '@eduksx/ui';

<Sheet open={offen} onOpenChange={setOffen} side="right" title="Begriff" footer={<Button>Speichern</Button>}>…</Sheet>

// Bearbeiten: Fuss, Eingabetaste und Rückfrage «Änderungen verwerfen?» sind dabei. Ab 1280 Pixel öffnet das Fenster beim
// auslösenden Knopf (size sm, md) oder in der Mitte (lg). Eigene Formulare im Sheet: placement="auto"
import { EditSheet } from '@eduksx/ui/experimental';
<EditSheet open={offen} onOpenChange={setOffen} title="Klasse bearbeiten" dirty={dirty} saving={speichert} onSave={speichern} onDiscard={zuruecksetzen}>…</EditSheet>

// Hilfesymbol neben dem Feld
import { HelpSheet } from '@eduksx/ui/experimental';
<HelpSheet label="Beurteilungskriterien anzeigen" title="Beurteilungskriterien" href="/anleitung">…</HelpSheet>
`}
            pruefen={['Esc, Klick daneben und «Schliessen» schliessen; Fokus zurück an den Knopf', 'Fokus bleibt im Panel, Seite dahinter gesperrt', 'Rechts Details, links Menü (Handy), unten Aktionen (Handy)', 'Eingabefenster ab 1280 Pixel: beim Klick unterhalb, ohne Platz oberhalb oder rechtsbündig, sonst in der Mitte; schmaler am rechten Rand']}
        />
    );
}

const SEITE_REITER: TabItem[] = [
    { id: 'angaben', title: 'Angaben', hint: 'Angaben fehlen', content: <p className="text-sm">Die Telefonnummer fehlt noch.</p> },
    { id: 'kinder', title: 'Kinder', content: <p className="text-sm">24 Kinder in dieser Klasse.</p> },
    { id: 'dokumente', title: 'Dokumente', content: <p className="text-sm">Noch keine Dokumente.</p> },
];

export function ReiterSeite() {
    const [reiter, setReiter] = useTabParam(SEITE_REITER, 'reiter');
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Reiter">
                        <Tabs
                            label="Bereiche des Begriffs"
                            tabs={[
                                { id: 'uebersicht', title: 'Übersicht', icon: <InfoSymbol />, content: <p className="text-sm">Kurzbeschreibung und Status.</p> },
                                { id: 'verlauf', title: 'Verlauf', icon: <LayoutGridSymbol />, content: <p className="text-sm">Änderungen der letzten 30 Tage.</p> },
                                { id: 'pruefung', title: 'Prüfung', disabled: true, content: null },
                                { id: 'notizen', title: 'Notizen', content: <p className="text-sm">Keine Notizen.</p> },
                            ]}
                        />
                        <p className="mt-4 text-xs text-muted-foreground">«Prüfung» ist gesperrt, bis der Begriff erfasst ist.</p>
                    </Example>
                    <Example label="Reiter einer Seite mit Hinweis">
                        <Tabs label="Bereiche der Klasse" size="lg" tabs={SEITE_REITER} value={reiter} onValueChange={setReiter} />
                        <p className="mt-4 text-xs text-muted-foreground">Der Punkt heisst «Angaben fehlen». Die Wahl steht in der Adresse und bleibt nach dem Neuladen.</p>
                    </Example>
                </div>
            }
            code={`
import { Tabs } from '@eduksx/ui';

<Tabs label="Bereiche" tabs={[{ id: 'a', title: 'Übersicht', icon: <Info />, content: … }, { id: 'b', title: 'Prüfung', disabled: true, content: … }]} />

// Reiter einer Seite: Hinweis auf Offenes, Wahl in der Adresse (?tab=…)
import { useTabParam } from '@eduksx/ui/experimental';
const [reiter, setReiter] = useTabParam(tabs);
<Tabs label="Bereiche der Klasse" size="lg" tabs={[{ id: 'angaben', title: 'Angaben', hint: 'Angaben fehlen', content: … }]} value={reiter} onValueChange={setReiter} />
`}
            pruefen={['Pfeiltasten wechseln sofort, gesperrte Reiter werden übersprungen', 'Pos1/Ende springen an Anfang und Ende', 'Nur der gewählte Reiter ist mit Tab erreichbar, dann der Inhalt', 'Neu laden öffnet denselben Reiter der Seite, unbekannte Werte den ersten']}
        />
    );
}

export function SeitenweiseSeite() {
    const [seite, setSeite] = useState(4);
    const [kurz, setKurz] = useState(1);
    const [protokoll, setProtokoll] = useState(1);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                <Example label="Seitenweise Anzeige" className="space-y-6">
                    <div className="space-y-2">
                        <p className="text-sm">Mitteilungen {seite * 10 - 9}–{seite * 10} von 120</p>
                        <Pagination page={seite} pageCount={12} onPageChange={setSeite} label="Seiten der Mitteilungen" />
                    </div>
                    <Pagination page={kurz} pageCount={4} onPageChange={setKurz} label="Seiten des Verlaufs" />
                </Example>
                <Example label="Ohne Gesamtzahl" className="space-y-6">
                    <MorePages
                        label="Seiten des Protokolls"
                        page={protokoll}
                        hasNext={protokoll < 3}
                        previous={{ label: 'Neuere', onClick: () => setProtokoll((p) => p - 1) }}
                        next={{ label: 'Ältere', onClick: () => setProtokoll((p) => p + 1) }}
                    />
                    <MorePages label="Seiten der Liste mit Zeiger" previous={{ href: null }} next={{ href: '#seitenweise' }} />
                </Example>
                </div>
            }
            code={`
import { Pagination } from '@eduksx/ui';
import { MorePages } from '@eduksx/ui/experimental';

<Pagination page={seite} pageCount={12} onPageChange={setSeite} label="Seiten der Mitteilungen" />

// Zahl der Seiten nicht bekannt, z. B. Protokoll
<MorePages page={seite} hasNext={mehr} label="Seiten des Protokolls"
  previous={{ label: 'Neuere', onClick: zurueck }} next={{ label: 'Ältere', onClick: weiter }} />

// Zeiger (CursorPagination des Core): Adressen vom Server, null = gibt es nicht
<MorePages previous={{ href: prev }} next={{ href: next }} />
`}
            pruefen={['Zurück/Weiter am Anfang bzw. Ende gesperrt', 'Lücken mit «…», erste und letzte Seite immer sichtbar', 'Aktuelle Seite mit aria-current="page"', 'Handy: nur «Seite x von y» zwischen den Knöpfen', 'Ohne Gesamtzahl: Erste, mittlere und letzte Seite sperren den nicht möglichen Knopf, der Fokus bleibt in der Navigation']}
        />
    );
}

export function SchrittanzeigeSeite() {
    const schritte = [
        { id: 'auswahl', title: 'Geräte wählen', description: '12 Geräte' },
        { id: 'personen', title: 'Personen zuordnen' },
        { id: 'pruefen', title: 'Prüfen' },
        { id: 'abschliessen', title: 'Abschliessen', description: 'Quittung als PDF' },
    ];
    const [aktuell, setAktuell] = useState(1);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Schrittanzeige" className="space-y-6">
                    <Stepper steps={schritte} current={aktuell} label="Geräteausgabe" />
                    <div className="flex justify-between gap-2">
                        <Button variant="outline" onClick={() => setAktuell((a) => Math.max(0, a - 1))} disabled={aktuell === 0}>
                            Zurück
                        </Button>
                        <Button onClick={() => setAktuell((a) => Math.min(schritte.length, a + 1))} disabled={aktuell === schritte.length}>
                            {aktuell >= schritte.length - 1 ? 'Abschliessen' : 'Weiter'}
                        </Button>
                    </div>
                    <Stepper steps={schritte.slice(0, 3)} current={1} orientation="vertical" label="Import (untereinander)" />
                </Example>
            }
            code={`
import { Stepper } from '@eduksx/ui';

<Stepper steps={[{ id: 'a', title: 'Geräte wählen' }, …]} current={1} label="Geräteausgabe" />
`}
            pruefen={['Erledigt (Haken), aktuell (fett, aria-current="step"), offen (grau) – auch als Text für Bildschirmleser', 'Zurück/Weiter darunter, Hauptaktion rechts', 'Handy: Schritte untereinander']}
        />
    );
}

export function UmschalterSeite() {
    const [ansicht, setAnsicht] = useState<'liste' | 'karten'>('liste');
    const [zeitraum, setZeitraum] = useState<'woche' | 'monat' | 'jahr'>('monat');
    const [nurMeine, setNurMeine] = useState(false);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                <Example label="Umschalter und Aufklappen" className="space-y-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <ToggleGroup
                            label="Ansicht"
                            iconOnly
                            value={ansicht}
                            onChange={setAnsicht}
                            options={[
                                { value: 'liste', label: 'Liste', icon: <MenuSymbol /> },
                                { value: 'karten', label: 'Karten', icon: <LayoutGridSymbol /> },
                            ]}
                        />
                        <ToggleGroup
                            label="Zeitraum"
                            value={zeitraum}
                            onChange={setZeitraum}
                            options={[
                                { value: 'woche', label: 'Woche' },
                                { value: 'monat', label: 'Monat' },
                                { value: 'jahr', label: 'Jahr' },
                            ]}
                        />
                        <Toggle pressed={nurMeine} onPressedChange={setNurMeine} icon={nurMeine ? <CheckSymbol /> : undefined}>
                            Nur meine
                        </Toggle>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        Ansicht: {ansicht === 'liste' ? 'Liste' : 'Karten'}, Zeitraum: {zeitraum}, nur meine: {nurMeine ? 'ja' : 'nein'}
                    </p>
                    <Collapsible title="Erweiterte Suche">
                        <p>Weitere Filter: Bereich, Status, geändert seit. Beispieltext.</p>
                    </Collapsible>
                </Example>
                <AuswahlKnoepfeBeispiel />
                </div>
            }
            code={`
import { ToggleGroup, Toggle, Collapsible } from '@eduksx/ui';

<ToggleGroup label="Ansicht" value={ansicht} onChange={setAnsicht} options={[{ value: 'liste', label: 'Liste' }, …]} />
<Toggle pressed={nurMeine} onPressedChange={setNurMeine}>Nur meine</Toggle>
<Collapsible title="Erweiterte Suche">…</Collapsible>

// Je Zeile A, B oder C, mit Tasten
import { ChoiceButtons } from '@eduksx/ui/experimental';
<ChoiceButtons label="Einteilung für Anna Muster" set="einteilung" clearable value={wahl} onChange={setWahl} options={[{ value: 'A', label: 'A' }, …]} />
`}
            pruefen={['Auswahl als Knöpfe: A, B, C und Entf, links/rechts ändert die Wahl, auf/ab wechselt die Zeile, Gesperrtes nennt den Grund', 'Umschaltgruppe: genau eine Option gewählt, aria-pressed; Symbol-Knöpfe mit Tooltip', 'Toggle: aria-pressed, Zustand auch sichtbar ohne Farbe', 'Collapsible: aria-expanded, Inhalt bleibt im Fluss der Seite']}
        />
    );
}

export function KontextmenueSeite() {
    const [meldung, melden] = useMeldung();
    const zeilen = ['Lernziel', 'Kompetenz', 'Lernfeld'];
    return (
        <BausteinSeite
            beispiele={
                <Example label="Kontextmenü" className="space-y-3">
                    <ul className="divide-y divide-border rounded-md border border-border">
                        {zeilen.map((z) => (
                            <li key={z}>
                                <ContextMenu items={aktionen((t) => melden(`${z}: ${t}`))} label={`Aktionen zu «${z}»`} className="flex items-center justify-between gap-2 px-3 py-2">
                                    <button type="button" className="cursor-pointer rounded-sm text-left text-sm hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                                        {z}
                                    </button>
                                    <MoreMenu items={aktionen((t) => melden(`${z}: ${t}`))} label={`Weitere Aktionen zu «${z}»`} />
                                </ContextMenu>
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-muted-foreground">Rechtsklick, langes Drücken, Shift+F10 oder Menütaste auf einer Zeile – oder der Knopf «…».</p>
                    {meldung}
                </Example>
            }
            code={`
import { ContextMenu, MoreMenu } from '@eduksx/ui';

<ContextMenu items={aktionen} label="Aktionen zu «Lernziel»">
  <button>Lernziel</button>
  <MoreMenu items={aktionen} label="Weitere Aktionen zu «Lernziel»" />
</ContextMenu>
`}
            pruefen={['Rechtsklick, langes Drücken (Touch), Shift+F10 und Menütaste öffnen dasselbe Menü', 'Immer zusätzlich der sichtbare Knopf «…» mit denselben Aktionen', 'Menü bleibt im Fenster; Esc schliesst, Fokus zurück']}
        />
    );
}

const GESPRAECHE = Array.from({ length: 24 }, (_, i) => ({ id: `g${i + 1}`, name: `Gespräch ${i + 1}`, klasse: i % 2 ? 'Klasse 6b' : 'Klasse 6a' }));

/** Liste mit einfahrender Eingabe (#469) */
function EinfahrendeEingabeBeispiel() {
    const [raeume, setRaeume] = useState<Record<string, string>>({});
    const [id, setId] = useState<string | null>(null);
    const [raum, setRaum] = useState('');
    const oeffnen = (n: string) => {
        setId(n);
        setRaum(raeume[n] ?? '');
    };
    const g = GESPRAECHE.find((x) => x.id === id);
    return (
        <Example label="Liste mit einfahrender Eingabe">
            <SplitEditView
                height="30rem"
                open={g !== undefined}
                onOpenChange={(o) => !o && setId(null)}
                entryKey={id ?? undefined}
                title={g ? `${g.name} planen` : ''}
                description={g?.klasse}
                dirty={g !== undefined && raum !== (raeume[g.id] ?? '')}
                onDiscard={() => setRaum(id ? (raeume[id] ?? '') : '')}
                onSave={() => {
                    if (!id) return;
                    setRaeume({ ...raeume, [id]: raum });
                    setId(null);
                }}
                list={(leave) => (
                    <ul aria-label="Gespräche" className="grid gap-1 p-1">
                        {GESPRAECHE.map((x) => (
                            <li key={x.id}>
                                <button
                                    type="button"
                                    aria-current={x.id === id ? 'true' : undefined}
                                    onClick={() => x.id !== id && leave(() => oeffnen(x.id))}
                                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=true]:bg-accent aria-[current=true]:font-semibold"
                                >
                                    <span>{x.name}</span>
                                    <span className="text-muted-foreground">{raeume[x.id] ? `Raum ${raeume[x.id]}` : x.klasse}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            >
                <Field label="Raum">
                    <Input value={raum} onChange={(e) => setRaum(e.target.value)} />
                </Field>
            </SplitEditView>
        </Example>
    );
}

export function GeteilteAnsichtSeite() {
    const eintraege = ['Lernziel', 'Kompetenz', 'Lernfeld', 'Leistungsziel', 'Modul'];
    const [gewaehlt, setGewaehlt] = useState(eintraege[0]);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Geteilte Ansicht" className="p-0">
                        <SplitView
                            label="Breite der Liste"
                            defaultSize={35}
                            min={20}
                            max={70}
                            height="18rem"
                            start={
                                <ul className="p-2">
                                    {eintraege.map((e) => (
                                        <li key={e}>
                                            <button
                                                type="button"
                                                aria-current={e === gewaehlt ? 'true' : undefined}
                                                onClick={() => setGewaehlt(e)}
                                                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring aria-[current=true]:bg-accent aria-[current=true]:font-semibold"
                                            >
                                                {e}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            }
                            end={
                                <div className="space-y-2 p-4">
                                    <h3 className="typo-h3">{gewaehlt}</h3>
                                    <p className="text-sm text-muted-foreground">Details zum gewählten Eintrag. Beispieltext ohne echte Daten.</p>
                                </div>
                            }
                        />
                    </Example>
                    <EinfahrendeEingabeBeispiel />
                </div>
            }
            code={`
import { SplitView } from '@eduksx/ui';

<SplitView label="Breite der Liste" defaultSize={35} min={20} max={70} start={<Liste />} end={<Details />} />

// Liste ohne Auswahl ganz breit, die Eingabe fährt von rechts herein. Felder gesteuert halten: Wird der Platz knapp,
// wechselt die Eingabe ins Seitenpanel.
import { SplitEditView } from '@eduksx/ui/experimental';
<SplitEditView open={eintrag !== null} onOpenChange={schliessen} entryKey={eintrag?.id} title="Gespräch planen" dirty={dirty} saving={speichert} onSave={speichern} onDiscard={zuruecksetzen}
  list={(leave) => <Liste onSelect={(e) => leave(() => setEintrag(e))} />}>…</SplitEditView>
`}
            pruefen={['Ziehen mit Maus und Touch', 'Pfeiltasten (Shift: grosse Schritte), Pos1/Ende an die Grenzen, Doppelklick/Enter zurück', 'Grenzen für kleinste und grösste Breite', 'Handy: Bereiche untereinander, ohne Trennlinie', 'Einfahrende Eingabe: Breite bleibt nach dem Neuladen, nächster Eintrag fragt bei Änderungen nach, unter 1000 Pixel Platz als Seitenpanel (Ansicht «Breit» wählen)']}
        />
    );
}
