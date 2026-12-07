import { useState } from 'react';
import { Button } from '../../../../src/components/button';
import { Breadcrumbs, ContextMenu, DropdownMenu, MoreMenu, NavMenu, SideNav, type MenuItem, type NavGroup } from '../../../../src/components/menu';
import { Pagination } from '../../../../src/components/pagination';
import { Sheet, type SheetSide } from '../../../../src/components/sheet';
import { SplitView } from '../../../../src/components/split-view';
import { Stepper } from '../../../../src/components/stepper';
import { CheckSymbol, InfoSymbol, LayoutGridSymbol, MenuSymbol } from '../../../../src/components/symbols';
import { Tabs } from '../../../../src/components/tabs';
import { Collapsible, Toggle, ToggleGroup } from '../../../../src/components/toggle';
import { Example } from '../../ui';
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

export function MenueSeite() {
    const [meldung, melden] = useMeldung();
    const [menueOffen, setMenueOffen] = useState(false);
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Seitenleiste" className="grid gap-6 md:grid-cols-[16rem_1fr]">
                        <SideNav groups={MENUE} current="begriffe-neu" />
                        <div className="space-y-4">
                            <Breadcrumbs items={[{ label: 'Begriffe' }, { label: 'Bereich Planung', href: '#/menue' }, { label: 'Neu erfassen' }]} onMenu={() => setMenueOffen(true)} />
                            <div className="flex flex-wrap items-center gap-3">
                                <DropdownMenu trigger="Aktionen" label="Aktionen zum Begriff" items={aktionen(melden)} />
                                <MoreMenu items={aktionen(melden)} label="Weitere Aktionen zu «Lernziel»" />
                            </div>
                            {meldung}
                        </div>
                    </Example>
                    <Example label="Navigationsmenü oben">
                        <NavMenu groups={MENUE} current="konten" />
                    </Example>
                    <Sheet open={menueOffen} onOpenChange={setMenueOffen} side="left" size="sm" title="Menü">
                        <SideNav groups={MENUE} current="begriffe-neu" className="bg-transparent p-0" />
                    </Sheet>
                </div>
            }
            code={`
import { SideNav, Breadcrumbs, DropdownMenu, MoreMenu, NavMenu } from '@eduksx/ui';

<SideNav groups={menue} current="begriffe-neu" />
<Breadcrumbs items={[{ label: 'Begriffe' }, { label: 'Planung', href: '…' }, { label: 'Neu' }]} onMenu={menueOeffnen} />
<DropdownMenu trigger="Aktionen" label="Aktionen zum Begriff" items={[{ id: 'loeschen', label: 'Löschen', destructive: true, onSelect }]} />
`}
            pruefen={[
                'Hauptmenüs mit eigener Farbe, Untermenüs aufklappbar, aktiver Eintrag mit aria-current="page"',
                'Aktionsmenü: Pfeiltasten, Pos1/Ende, Anfangsbuchstabe, Enter, Esc; Fokus zurück an den Knopf',
                'Gefährliche Aktionen stehen zuletzt, rot, mit Trennlinie',
                'Breadcrumbs: der erste Eintrag öffnet das Menü wieder; auf dem Handy nur erster und letzter Eintrag',
            ]}
        />
    );
}

export function SeitenpanelSeite() {
    const [seite, setSeite] = useState<SheetSide | null>(null);
    return (
        <BausteinSeite
            beispiele={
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
                            <SideNav groups={MENUE} current="start" className="bg-transparent p-0" />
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
            }
            code={`
import { Sheet } from '@eduksx/ui';

<Sheet open={offen} onOpenChange={setOffen} side="right" title="Begriff" footer={<Button>Speichern</Button>}>…</Sheet>
`}
            pruefen={['Esc, Klick daneben und «Schliessen» schliessen; Fokus zurück an den Knopf', 'Fokus bleibt im Panel, Seite dahinter gesperrt', 'Rechts Details/Bearbeiten, links Menü (Handy), unten Aktionen (Handy)']}
        />
    );
}

export function ReiterSeite() {
    return (
        <BausteinSeite
            beispiele={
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
            }
            code={`
import { Tabs } from '@eduksx/ui';

<Tabs label="Bereiche" tabs={[{ id: 'a', title: 'Übersicht', icon: <Info />, content: … }, { id: 'b', title: 'Prüfung', disabled: true, content: … }]} />
`}
            pruefen={['Pfeiltasten wechseln sofort, gesperrte Reiter werden übersprungen', 'Pos1/Ende springen an Anfang und Ende', 'Nur der gewählte Reiter ist mit Tab erreichbar, dann der Inhalt']}
        />
    );
}

export function SeitenweiseSeite() {
    const [seite, setSeite] = useState(4);
    const [kurz, setKurz] = useState(1);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Seitenweise Anzeige" className="space-y-6">
                    <div className="space-y-2">
                        <p className="text-sm">Mitteilungen {seite * 10 - 9}–{seite * 10} von 120</p>
                        <Pagination page={seite} pageCount={12} onPageChange={setSeite} label="Seiten der Mitteilungen" />
                    </div>
                    <Pagination page={kurz} pageCount={4} onPageChange={setKurz} label="Seiten des Verlaufs" />
                </Example>
            }
            code={`
import { Pagination } from '@eduksx/ui';

<Pagination page={seite} pageCount={12} onPageChange={setSeite} label="Seiten der Mitteilungen" />
`}
            pruefen={['Zurück/Weiter am Anfang bzw. Ende gesperrt', 'Lücken mit «…», erste und letzte Seite immer sichtbar', 'Aktuelle Seite mit aria-current="page"', 'Handy: nur «Seite x von y» zwischen den Knöpfen']}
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
            }
            code={`
import { ToggleGroup, Toggle, Collapsible } from '@eduksx/ui';

<ToggleGroup label="Ansicht" value={ansicht} onChange={setAnsicht} options={[{ value: 'liste', label: 'Liste' }, …]} />
<Toggle pressed={nurMeine} onPressedChange={setNurMeine}>Nur meine</Toggle>
<Collapsible title="Erweiterte Suche">…</Collapsible>
`}
            pruefen={['Umschaltgruppe: genau eine Option gewählt, aria-pressed; Symbol-Knöpfe mit Tooltip', 'Toggle: aria-pressed, Zustand auch sichtbar ohne Farbe', 'Collapsible: aria-expanded, Inhalt bleibt im Fluss der Seite']}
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

export function GeteilteAnsichtSeite() {
    const eintraege = ['Lernziel', 'Kompetenz', 'Lernfeld', 'Leistungsziel', 'Modul'];
    const [gewaehlt, setGewaehlt] = useState(eintraege[0]);
    return (
        <BausteinSeite
            beispiele={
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
            }
            code={`
import { SplitView } from '@eduksx/ui';

<SplitView label="Breite der Liste" defaultSize={35} min={20} max={70} start={<Liste />} end={<Details />} />
`}
            pruefen={['Ziehen mit Maus und Touch', 'Pfeiltasten (Shift: grosse Schritte), Pos1/Ende an die Grenzen, Doppelklick/Enter zurück', 'Grenzen für kleinste und grösste Breite', 'Handy: Bereiche untereinander, ohne Trennlinie']}
        />
    );
}
