import { useState } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button } from '../../../src/components/button';
import { ENTRIES, hatLebenszyklus } from '../registry';
import { alleSeiten, MENUE, ortVon } from '../menue';
import { berichtUrl, useLokal } from '../lokal';
import { SeitenStatus } from '../seiten-status';
import { Block, Code, docUrl, IssueLinks, Table } from '../ui';
import { GITHUB_TEXTE, stand, standName, standNachGithub, usePrototypen, VERSION_STATUS_LABELS } from '../versionen';

export function Uebersicht() {
    return (
        <div className="space-y-10">
            <header className="space-y-3 border-b border-border pb-6">
                <h1 className="typo-h1">Testseite des EduKSX-Designsystems</h1>
                <p className="typo-lead max-w-prose text-muted-foreground">
                    Alle grafischen und UI-Entscheide zum Anschauen und Abnehmen: Tokens, Marke und Bausteine, hell und dunkel,
                    auf Handy, Tablet und Desktop.
                </p>
            </header>
            <Hauptmenue />
            <Block title="So prüfen">
                <ol className="max-w-prose list-decimal space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold">Kopfzeile</strong> wie in jedem Modul: Suche, Ansicht und Vollbild, Farbschema
                        (Idee #17), Kontrast und Erscheinungsbild. Unten die Fusszeile der Module mit Version und Links.
                    </li>
                    <li>
                        <strong className="font-semibold">Vorschau</strong> unter der Kopfzeile: Handy und Tablet (je hoch und quer)
                        zeigen die Seite in Gerätegrösse (Idee #19); der Vergleich zeigt alle Beispiele hell und dunkel
                        nebeneinander.
                    </li>
                    <li>Jede Seite nennt Status, massgebliches Konzept und Issues. Abweichungen oder Wünsche als Issue erfassen.</li>
                    <li>Die Einstellungen gelten nur in diesem Browser und ändern nichts für andere.</li>
                </ol>
            </Block>
            {MENUE.map((g) => (
                <Block key={g.id} title={g.titel}>
                    <Table head={['Seite', 'Status', 'Inhalt', 'Issues']} caption={`Inhalt: ${g.titel}`}>
                        {alleSeiten(g).map((e) => (
                            <tr key={e.id}>
                                <td className="whitespace-nowrap">
                                    {ortVon(e.id).unter && <span className="block text-xs text-muted-foreground">{ortVon(e.id).unter}</span>}
                                    <a href={`#/${e.id}`} className="font-medium text-link underline-offset-2 hover:underline">
                                        {e.title}
                                    </a>
                                </td>
                                <td><SeitenStatus entry={e} /></td>
                                <td className="min-w-56">{e.summary}</td>
                                <td><IssueLinks issues={e.issues} /></td>
                            </tr>
                        ))}
                    </Table>
                </Block>
            ))}
            <FreigabenStatus />
            <Block title="Später">
                <p className="max-w-prose">
                    Weitere Teile des GUI-Testers (Erscheinungsbild der Instanz, Sprachwahl und Prüfseite der Übersetzungen): #44,
                    Regeln in <a href={docUrl('docs/UEBERNAHME-INTRANET-GUI.md')} className="text-link underline-offset-2 hover:underline"><Code>UEBERNAHME-INTRANET-GUI.md</Code></a>.
                </p>
            </Block>
        </div>
    );
}

/** Übersicht «Freigaben & Status» (KONZEPT-BAUSTEINE 6.2): lokal/DEV aus dem Speicher, sonst aus stand.json. */
function FreigabenStatus() {
    const { daten } = usePrototypen();
    const [laeuft, setLaeuft] = useState(false);
    const [antwort, setAntwort] = useState<{ ok: boolean; text: string; url?: string } | null>(null);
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
        <Block
            title="Freigaben & Status"
            note={`GUI-Prototypen (DS13, DS25, DS36): verbindlicher und offener Stand, offene Überarbeitungen und Wünsche je Baustein. ${daten.schreiben ? 'Stand aus dem Speicher des Servers.' : 'Freigegebener Stand aus dem Repo.'}`}
        >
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
            <Table head={['Baustein', 'Verbindlich', 'In Arbeit', 'Überarbeitung', 'Wünsche']} caption="Freigaben und Status der Bausteine">
                {ENTRIES.filter(hatLebenszyklus).map((e) => {
                    const s = stand(e.id, daten);
                    const offen = s.ueberarbeiten.filter((u) => !u.erledigt).length;
                    const wuensche = s.wuensche.filter((w) => !w.version).length;
                    return (
                        <tr key={e.id}>
                            <td className="whitespace-nowrap">
                                <a href={`#/${e.id}`} className="font-medium text-link underline-offset-2 hover:underline">
                                    {e.title}
                                </a>
                            </td>
                            <td className="whitespace-nowrap">{s.verbindlich ? standName(s.verbindlich) : '–'}</td>
                            <td className="whitespace-nowrap">{s.offen ? `${standName(s.offen)} · ${VERSION_STATUS_LABELS[s.offen.status]}` : '–'}</td>
                            <td>{offen > 0 ? `${offen} offen` : 'keine'}</td>
                            <td>{wuensche > 0 ? `${wuensche} offen` : 'keine'}</td>
                        </tr>
                    );
                })}
            </Table>
        </Block>
    );
}

const KACHELN: { id: string; titel: string; text: string }[] = [
    { id: 'guideline', titel: 'Guideline', text: 'Wann was eingesetzt wird, mit Beispielen.' },
    { id: 'farben', titel: 'Grundlagen', text: 'Farben, Kontrast, Themes, Typografie, Abstände, Ansichten.' },
    { id: 'designlabor', titel: 'Designlabor', text: 'Prototypen, Wortmarken, Animationen und alle 30 Campus-Motive vergleichen.' },
    { id: 'wortmarken', titel: 'Marke', text: 'Wortmarken, Schreibweisen und Icons.' },
    { id: 'button', titel: 'Bausteine', text: 'Alle Bausteine von @eduksx/ui zum Ausprobieren.' },
    { id: 'kalender', titel: 'Planner', text: 'Kalender, Termine, Zeitstrahl, Ressourcen und Stundenplan.' },
    { id: 'ki-unterhaltung', titel: 'KI', text: 'Unterhaltung, Quellen und Ablauf, Datenschutz und Freigabe.' },
    { id: 'gui-tester', titel: 'GUI-Tester', text: 'Oberflächen gegen alle Regeln prüfen (nur lokal).' },
    { id: 'schriftgewichte', titel: 'Prüfseiten', text: 'Schriftgewichte (M7) und weitere Vergleiche.' },
];

/** Hauptmenü (#97): Einstieg in alle Teile; lokal zusätzlich Stand und letzte Berichte des GUI-Testers. */
function Hauptmenue() {
    const lokal = useLokal();
    return (
        <Block title="Hauptmenü">
            {lokal && (
                <p className="text-sm text-muted-foreground">
                    Lokal ({lokal.umgebung === 'dev' ? 'DEV' : 'lokal'}) · @eduksx/ui {lokal.version} · Branch {lokal.branch || '–'} · Commit {lokal.commit || '–'}
                </p>
            )}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {KACHELN.map((k) => (
                    <li key={k.id}>
                        <a href={`#/${k.id}`} className="grid h-full gap-1 rounded-lg border border-border bg-card p-4 text-card-foreground hover:border-primary-mark hover:bg-accent">
                            <span className="font-semibold text-link">{k.titel}</span>
                            <span className="text-sm text-muted-foreground">{k.text}</span>
                        </a>
                    </li>
                ))}
            </ul>
            {lokal && (
                <div className="space-y-2">
                    <h3 className="typo-h3">Letzte Berichte des GUI-Testers</h3>
                    {lokal.berichte.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Noch keine Berichte.</p>
                    ) : (
                        <ul className="list-disc space-y-1 pl-5 text-sm">
                            {lokal.berichte.map((b) => (
                                <li key={b.id}>
                                    <a href={berichtUrl(b.id)} className="text-link underline-offset-2 hover:underline">{b.adresse}</a>
                                    <span className="text-muted-foreground">{` · ${b.zeit} · Fehler ${b.zaehler.fehler}, Warnungen ${b.zaehler.warnung}`}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </Block>
    );
}
