import { ListChecks } from 'lucide-react';
import { buttonClasses } from '../../../src/components/button';
import { berichtUrl, useLokal } from '../lokal';
import { alleSeiten, MENUE, type MenueGruppe } from '../menue';
import type { Entry } from '../registry';
import { SEITEN_ICONS } from '../seiten-icons';
import { SeitenStatus } from '../seiten-status';
import { Block, Code, docUrl } from '../ui';

const bereichId = (g: MenueGruppe) => `bereich-${g.id}`;

/** Zum Bereich springen; kein Anker, weil die Adresse nach # die Seite bestimmt. Fokus auf den Titel für Tastatur und Bildschirmleser. */
function springeZu(g: MenueGruppe) {
    const titel = document.getElementById(bereichId(g));
    titel?.scrollIntoView({ block: 'start' });
    titel?.focus({ preventScroll: true });
}

/** Übersicht (#372): nummeriertes Inhaltsverzeichnis nach MENUE, gleiche Bereiche und Reihenfolge wie die Seitenleiste. */
export function Uebersicht() {
    const lokal = useLokal();
    return (
        <div className="space-y-10">
            <header className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="typo-h1">Inhaltsverzeichnis</h1>
                    <a href="#/freigaben" className={buttonClasses({ variant: 'outline' })}>
                        <ListChecks aria-hidden="true" />
                        Freigaben &amp; Status
                    </a>
                </div>
                <p className="typo-lead max-w-prose text-muted-foreground">
                    Alle Regeln, Bausteine und Seitenmuster des EduKSX-Designsystems nach Bereich, mit Zweck und Stand. Ein Klick
                    öffnet die Seite mit Beispielen.
                </p>
                {lokal && (
                    <p className="text-sm text-muted-foreground">
                        Lokal ({lokal.umgebung === 'dev' ? 'DEV' : 'lokal'}) · @eduksx/ui {lokal.version} · Branch {lokal.branch || '–'} · Commit {lokal.commit || '–'}
                    </p>
                )}
                <nav aria-label="Bereiche" className="pt-2">
                    <ol className="flex flex-wrap gap-2">
                        {MENUE.map((g, i) => (
                            <li key={g.id}>
                                <button type="button" onClick={() => springeZu(g)} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
                                    <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                                    {g.titel}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
            </header>
            {MENUE.map((g, i) => (
                <Bereich key={g.id} gruppe={g} nummer={i + 1} />
            ))}
            <Block title="So prüfen">
                <ol className="max-w-prose list-decimal space-y-2 pl-5">
                    <li>
                        <strong className="font-semibold">Kopfzeile</strong> wie in jedem Modul: Suche, Ansicht und Vollbild, Farbschema,
                        Kontrast und Erscheinungsbild. Unten die Fusszeile der Module mit Version und Links.
                    </li>
                    <li>
                        <strong className="font-semibold">Vorschau</strong> neben dem Modulnamen: Handy und Tablet (je hoch und quer)
                        zeigen die Seite in Gerätegrösse; der Vergleich zeigt alle Beispiele hell und dunkel nebeneinander.
                    </li>
                    <li>Jede Seite nennt Status, massgebliches Konzept und Issues. Abweichungen oder Wünsche als Issue erfassen.</li>
                    <li>Die Einstellungen gelten nur in diesem Browser und ändern nichts für andere.</li>
                </ol>
            </Block>
            {lokal && (
                <Block title="Letzte Berichte des GUI-Testers">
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
                </Block>
            )}
            <Block title="Später">
                <p className="max-w-prose">
                    Weitere Teile des GUI-Testers (Erscheinungsbild der Instanz, Sprachwahl und Prüfseite der Übersetzungen): #44,
                    Regeln in <a href={docUrl('docs/UEBERNAHME-INTRANET-GUI.md')} className="text-link underline-offset-2 hover:underline"><Code>UEBERNAHME-INTRANET-GUI.md</Code></a>.
                </p>
            </Block>
        </div>
    );
}

function Bereich({ gruppe, nummer }: { gruppe: MenueGruppe; nummer: number }) {
    const Symbol = gruppe.symbol;
    const seiten = alleSeiten(gruppe);
    const karten = (ids: string[]) => (
        <ul className="grid gap-2 xl:grid-cols-2">
            {seiten.map((e, i) => ids.includes(e.id) && <SeitenKarte key={e.id} entry={e} nummer={`${nummer}.${i + 1}`} />)}
        </ul>
    );
    return (
        <section aria-labelledby={bereichId(gruppe)} className="space-y-4">
            <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-2">
                    <Symbol className="size-5 text-muted-foreground" aria-hidden="true" />
                    <h2 id={bereichId(gruppe)} tabIndex={-1} className="typo-h2 outline-none">
                        {`${nummer}. ${gruppe.titel}`}
                    </h2>
                    <span className="text-sm text-muted-foreground">{`${seiten.length} Seiten`}</span>
                </div>
                <p className="max-w-prose text-sm text-muted-foreground">{gruppe.text}</p>
            </div>
            {gruppe.seiten && karten(gruppe.seiten)}
            {gruppe.unter?.map((u) => (
                <div key={u.titel} className="space-y-2">
                    <h3 className="text-sm font-semibold">{u.titel}</h3>
                    {karten(u.seiten)}
                </div>
            ))}
        </section>
    );
}

function SeitenKarte({ entry, nummer }: { entry: Entry; nummer: string }) {
    const Icon = SEITEN_ICONS[entry.id];
    return (
        <li className="space-y-1 rounded-lg border border-border bg-card px-4 py-3 text-card-foreground">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-baseline gap-2">
                    <span className="text-sm text-muted-foreground tabular-nums">{nummer}</span>
                    {Icon && <Icon className="size-4 shrink-0 self-start translate-y-1 text-muted-foreground" aria-hidden="true" />}
                    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                        <a href={`#/${entry.id}`} className="min-w-0 font-semibold break-words hyphens-auto text-link underline-offset-2 hover:underline">
                            {entry.title}
                        </a>
                        {entry.code && <code className="font-mono text-xs break-all text-muted-foreground">{entry.code}</code>}
                    </span>
                </div>
                <span className="shrink-0">
                    <SeitenStatus entry={entry} />
                </span>
            </div>
            <p className="text-sm text-muted-foreground">{entry.summary}</p>
        </li>
    );
}
