import { useState } from 'react';
import { Banner } from '../../../../src/components/banner';
import { Button } from '../../../../src/components/button';
import { Checkbox } from '../../../../src/components/field';
import { HoverCard } from '../../../../src/components/hover-card';
import { Skeleton, SkeletonText, Spinner } from '../../../../src/components/loading';
import { NewVersionBanner, fetchAppVersion, type AppVersion } from '../../../../src/components/new-version';
import { Popover } from '../../../../src/components/popover';
import { ToastProvider, useToast } from '../../../../src/components/toast';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seiten der Bausteine «Rückmeldung» aus dem INTRANET (#139). Beispiele mit erfundenen Daten. */

export function BannerSeite() {
    const [offen, setOffen] = useState(true);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Banner" className="space-y-3 p-0">
                    <Banner title="Wartung:">Am Samstag, 12. Dezember, 7–9 Uhr ist das Modul nicht erreichbar.</Banner>
                    <Banner variant="warning" title="Prototyp:">Daten auf diesem System werden jede Nacht zurückgesetzt.</Banner>
                    {offen ? (
                        <Banner variant="success" title="Neue Version 0.7:" action={<Button size="sm" variant="outline">Neuerungen ansehen</Button>} onDismiss={() => setOffen(false)}>
                            Mehr Bausteine und schnellere Suche.
                        </Banner>
                    ) : (
                        <div className="px-4 pb-3">
                            <Button variant="link" onClick={() => setOffen(true)}>
                                Banner wieder zeigen
                            </Button>
                        </div>
                    )}
                </Example>
            }
            code={`
import { Banner } from '@eduksx/ui';

<Banner title="Wartung:">Am Samstag ist das Modul nicht erreichbar.</Banner>
<Banner variant="success" title="Neue Version:" action={<Button size="sm" variant="outline">Ansehen</Button>} onDismiss={schliessen}>…</Banner>
`}
            pruefen={['Über der Kopfzeile bzw. direkt darunter, ganze Breite', 'Höchstens ein Banner je Seite', 'Symbol und Text, Bildschirmleser hören die Art («Warnung:»)', 'Schliessen merkt sich das Modul (nicht bei jeder Seite neu)']}
        />
    );
}

/** Neue Version (#162): Banner mit erfundener Version; «Jetzt prüfen» zeigt die ausgerollte version.json. */
export function NeueVersionSeite() {
    const [offen, setOffen] = useState(true);
    const [geprueft, setGeprueft] = useState<AppVersion | null | 'fehlt'>(null);
    const pruefen = async () => setGeprueft((await fetchAppVersion()) ?? 'fehlt');
    return (
        <BausteinSeite
            beispiele={
                <Example label="Neue Version" className="space-y-3 p-0">
                    {offen ? (
                        <NewVersionBanner latest={{ version: '0.8.0', stage: 'beta', build: '1a2b3c4' }} onReload={() => window.location.reload()} onLater={() => setOffen(false)} />
                    ) : (
                        <div className="px-4 pt-3">
                            <Button variant="link" onClick={() => setOffen(true)}>
                                Banner wieder zeigen
                            </Button>
                        </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 px-4 pb-3 text-sm">
                        <Button size="sm" variant="outline" onClick={pruefen}>
                            Ausgerollte Version jetzt prüfen
                        </Button>
                        <span role="status">
                            {geprueft === 'fehlt'
                                ? 'Keine version.json gefunden (Entwicklungsserver).'
                                : geprueft
                                  ? `Ausgerollt: ${geprueft.version}${geprueft.stage ? `-${geprueft.stage}` : ''}${geprueft.build ? ` (${geprueft.build})` : ''}`
                                  : ''}
                        </span>
                    </div>
                </Example>
            }
            code={`
import { NewVersionNotice } from '@eduksx/ui';

// einmal ganz oben in die App, vor die Kopfzeile; version.json liegt neben index.html
<NewVersionNotice current={{ version: '0.8.0', stage: 'beta', build: 'abc1234' }} />

// version.json (beim Bauen erzeugt):  { "version": "0.8.0", "stage": "beta", "build": "abc1234" }
`}
            pruefen={[
                'Erscheint oben über der Kopfzeile, ganze Breite, höchstens ein Banner',
                '«Neu laden» ist die Hauptaktion, «Später» blendet bis zur nächsten neueren Version aus',
                'Nie automatisch neu laden (Eingaben gingen verloren)',
                'Bildschirmleser hören «Neue Version verfügbar» einmal (Live-Region)',
                'Abfrage alle 5 Minuten und beim Zurückkehren in den Tab, ohne Cache',
            ]}
        />
    );
}

export function LadezustaendeSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Ladezustände" className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-3">
                        <p className="text-sm font-medium">Spinner</p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Spinner size="sm" />
                            <Spinner />
                            <Spinner size="lg" />
                            <Spinner showLabel label="Begriffe werden geladen" />
                        </div>
                        <Button loading>Speichern</Button>
                    </div>
                    <div className="space-y-3" aria-busy="true">
                        <p className="text-sm font-medium">Platzhalter in der Form des Inhalts</p>
                        <div className="flex items-center gap-3">
                            <Skeleton className="size-10 rounded-full" />
                            <div className="grid flex-1 gap-2">
                                <Skeleton className="h-4 w-1/2" />
                                <Skeleton className="h-3 w-1/3" />
                            </div>
                        </div>
                        <SkeletonText lines={3} />
                    </div>
                </Example>
            }
            code={`
import { Spinner, Skeleton, SkeletonText } from '@eduksx/ui';

<Spinner />                                  // sagt «Wird geladen» an
<div aria-busy="true"><SkeletonText lines={3} /></div>
`}
            pruefen={['Spinner nur bei kurzen Wartezeiten, Platzhalter bei Listen und Karten', 'Bildschirmleser hören «Wird geladen» einmal, Platzhalter sind stumm', 'Bei «weniger Bewegung» dreht und pulsiert nichts', 'Kein Springen der Seite, wenn der Inhalt kommt']}
        />
    );
}

export function PopoverSeite() {
    const [nurOffene, setNurOffene] = useState(false);
    const [gewaehlt, setGewaehlt] = useState(false);
    return (
        <BausteinSeite
            beispiele={
                <Example label="Popover" className="flex min-h-72 flex-wrap items-start gap-4">
                    <Popover label="Hilfe zum Kürzel" trigger={<Button variant="outline">Hilfe zum Kürzel</Button>}>
                        <p className="font-semibold">Kürzel</p>
                        <p className="mt-1 text-muted-foreground">Zwei bis vier Buchstaben, eindeutig im Modul, z. B. «MK».</p>
                    </Popover>
                    <Popover label="Filter" trigger={<Button variant="outline">Filter{gewaehlt ? ' (1)' : ''}</Button>}>
                        {(close) => (
                            <div className="grid gap-3">
                                <Checkbox label="Nur offene Einträge" checked={nurOffene} onChange={(e) => setNurOffene(e.target.checked)} />
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            setGewaehlt(nurOffene);
                                            close();
                                        }}
                                    >
                                        Übernehmen
                                    </Button>
                                    <Button size="sm" variant="ghost" onClick={close}>
                                        Abbrechen
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Popover>
                </Example>
            }
            code={`
import { Popover } from '@eduksx/ui';

<Popover label="Filter" trigger={<Button variant="outline">Filter</Button>}>
  {(close) => <… onClick={() => { übernehmen(); close(); }} />}
</Popover>
`}
            pruefen={['Öffnen mit Enter/Leertaste, Fokus springt ins Popover', 'Esc, Klick daneben oder «Übernehmen» schliessen; Fokus zurück zum Knopf', 'Knopf meldet offen/zu (aria-expanded)', 'Nur kurze Inhalte; Längeres in Dialog oder Seitenpanel']}
        />
    );
}

export function VorschaukarteSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Vorschaukarte" className="min-h-56">
                    <p className="max-w-prose">
                        Erfasst von{' '}
                        <HoverCard
                            content={
                                <span className="grid gap-1">
                                    <span className="font-semibold">Mia Muster</span>
                                    <span className="text-muted-foreground">Fachstelle ICT · mia.muster@schule.example</span>
                                </span>
                            }
                        >
                            <a href="#/vorschaukarte" className="font-medium text-link underline underline-offset-2">
                                Mia Muster
                            </a>
                        </HoverCard>{' '}
                        am 7. Dezember 2026.
                    </p>
                </Example>
            }
            code={`
import { HoverCard } from '@eduksx/ui';

<HoverCard content={<…Name, Funktion…/>}>
  <a href="/personen/12">Mia Muster</a>
</HoverCard>
`}
            pruefen={['Öffnet mit Maus (kurze Verzögerung) und beim Fokus', 'Bleibt, solange die Maus auf der Karte liegt; Esc schliesst', 'Keine Bedienelemente in der Karte; der Link führt zur ganzen Seite', 'Auf dem Handy reicht der Link allein']}
        />
    );
}

function ToastBeispiele() {
    const { toast } = useToast();
    return (
        <div className="flex flex-wrap gap-2">
            <Button onClick={() => toast({ title: 'Gespeichert', variant: 'success' })}>Erfolg</Button>
            <Button variant="outline" onClick={() => toast({ title: 'Begriff gelöscht', description: '«Schulleitung» ist im Papierkorb.', action: { label: 'Rückgängig', onClick: () => toast({ title: 'Wiederhergestellt', variant: 'success' }) } })}>
                Mit «Rückgängig»
            </Button>
            <Button variant="outline" onClick={() => toast({ title: 'Zwei Einträge haben dasselbe Kürzel', variant: 'warning' })}>
                Warnung
            </Button>
            <Button variant="destructive" onClick={() => toast({ title: 'Speichern fehlgeschlagen', description: 'Bitte später nochmals versuchen.', variant: 'destructive' })}>
                Fehler (bleibt)
            </Button>
        </div>
    );
}

export function ToastSeite() {
    return (
        <BausteinSeite
            beispiele={
                <Example label="Kurze Meldungen">
                    <ToastProvider>
                        <ToastBeispiele />
                    </ToastProvider>
                </Example>
            }
            code={`
import { ToastProvider, useToast } from '@eduksx/ui';

<ToastProvider><App /></ToastProvider>
const { toast } = useToast();
toast({ title: 'Gespeichert', variant: 'success' });
toast({ title: 'Gelöscht', action: { label: 'Rückgängig', onClick: wiederherstellen } });
`}
            pruefen={['Unten rechts, auf dem Handy unten über die Breite; höchstens drei', 'Verschwindet nach 6 s, hält bei Maus oder Fokus an; Fehler bleiben', 'Bildschirmleser lesen die Meldung vor (Fehler sofort)', 'Nie der einzige Ort einer wichtigen Angabe']}
        />
    );
}
