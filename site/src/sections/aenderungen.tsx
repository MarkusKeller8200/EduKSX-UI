import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Markdown } from '../../../src/components/markdown';
import { Switch } from '../../../src/components/switch';
import { ABSCHNITTE, aenderungenVon, geaendertIn, RELEASE_URL, UNVEROEFFENTLICHT, type Aenderung } from '../aenderungen';
import { ENTRIES } from '../registry';
import { Block, Code } from '../ui';

/** Titel je Seite (erst beim Aufruf: registry.ts importiert diese Datei). */
const titel = (id: string) => ENTRIES.find((e) => e.id === id)?.title;

/** «Übernahme nötig» immer mit Symbol und Text (KONZEPT-MARKE 6.2). */
export function UebernahmeBadge() {
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium whitespace-nowrap text-foreground">
            <TriangleAlert className="size-3.5" aria-hidden="true" />
            Übernahme nötig
        </span>
    );
}

export function VersionLink({ version }: { version: string }) {
    if (version === UNVEROEFFENTLICHT) return <span>noch nicht veröffentlicht</span>;
    return (
        <a href={RELEASE_URL(version)} className="text-link tabular-nums underline-offset-2 hover:underline">
            {version}
        </a>
    );
}

function Eintrag({ e, mitVersion }: { e: Aenderung; mitVersion?: boolean }) {
    return (
        <li className="space-y-1">
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {mitVersion && <VersionLink version={e.version} />}
                <span>{e.art}</span>
                {e.uebernahme && <UebernahmeBadge />}
            </p>
            <Markdown source={e.text} className="max-w-prose text-sm" />
        </li>
    );
}

/** Seitenkopf: «Geändert in» (neueste Version mit Eintrag) – ohne Eintrag im CHANGELOG nichts. */
export function GeaendertIn({ id }: { id: string }) {
    const version = geaendertIn(id);
    if (!version) return null;
    return (
        <div className="flex items-center gap-2">
            <dt className="text-muted-foreground">Geändert in</dt>
            <dd>
                <VersionLink version={version} />
            </dd>
        </div>
    );
}

/** Seitenkopf: aufklappbare Liste aller Änderungen des Bausteins aus dem CHANGELOG. */
export function AenderungenListe({ id }: { id: string }) {
    const liste = aenderungenVon(id);
    if (liste.length === 0) return null;
    const uebernahme = liste.some((e) => e.uebernahme);
    return (
        <details className="text-sm">
            <summary className="cursor-pointer text-link underline-offset-2 hover:underline">
                Änderungen ({liste.length}){uebernahme ? ' – mit Übernahme nötig' : ''}
            </summary>
            <ul className="mt-3 space-y-4 border-l-2 border-border pl-4">
                {liste.map((e, i) => (
                    <Eintrag key={i} e={e} mitVersion />
                ))}
            </ul>
        </details>
    );
}

/** Werkzeuge › Änderungen für Module: alle Einträge je Version, mit Filter «nur Übernahme nötig». */
export function AenderungenSeite() {
    const [nurUebernahme, setNurUebernahme] = useState(false);
    const abschnitte = ABSCHNITTE.map((a) => ({ ...a, eintraege: a.eintraege.filter((e) => e.seiten.length > 0 && (!nurUebernahme || e.uebernahme)) })).filter(
        (a) => a.eintraege.length > 0,
    );
    return (
        <div className="space-y-10">
            <Block
                title="So kommen Änderungen in die Module"
                note={
                    <>
                        Regel: KONZEPT-BAUSTEINE §6.10, Entscheid DS36. Quelle dieser Seite ist <Code>CHANGELOG.md</Code>.
                    </>
                }
            >
                <ol className="max-w-prose list-decimal space-y-2 pl-5">
                    <li>
                        Module beziehen immer das ganze Paket <Code>@eduksx/ui</Code>. Es gibt nur eine Version: die Paketversion.
                    </li>
                    <li>
                        Jeder Eintrag im CHANGELOG nennt die Kennung des Bausteins (<Code>EDX-UI:&lt;seite&gt;</Code>). Muss ein Modul etwas
                        anpassen, beginnt er mit <Code>**Übernahme nötig:**</Code> und sagt, was zu tun ist.
                    </li>
                    <li>
                        <Code>release.py set X.Y.Z</Code> macht aus «Unveröffentlicht» die Version. Damit steht «Geändert in X.Y.Z» ohne
                        Handarbeit im Seitenkopf des Bausteins.
                    </li>
                    <li>
                        SemVer streng: Korrektur = Patch, Neues = Minor, «Übernahme nötig» = Major (vor 1.0.0: Minor). Ein Test prüft das.
                    </li>
                </ol>
            </Block>
            <Switch label="Nur «Übernahme nötig»" checked={nurUebernahme} onCheckedChange={setNurUebernahme} />
            {abschnitte.length === 0 && <p className="text-muted-foreground">Keine Einträge.</p>}
            {abschnitte.map((a) => (
                <section key={a.version} className="space-y-4" aria-labelledby={`v-${a.version}`}>
                    <h2 id={`v-${a.version}`} className="typo-h2 flex flex-wrap items-baseline gap-3">
                        {a.version === UNVEROEFFENTLICHT ? 'Unveröffentlicht' : <VersionLink version={a.version} />}
                        {a.datum && <span className="text-sm font-normal text-muted-foreground">{a.datum}</span>}
                    </h2>
                    <ul className="space-y-5">
                        {a.eintraege.map((e, i) => (
                            <li key={i} className="space-y-2">
                                <p className="flex flex-wrap gap-2 text-sm">
                                    {e.seiten.map((s) =>
                                        titel(s) ? (
                                            <a key={s} href={`#/${s}`} className="text-link underline-offset-2 hover:underline">
                                                {titel(s)}
                                            </a>
                                        ) : (
                                            <span key={s} className="text-muted-foreground">
                                                {s}
                                            </span>
                                        ),
                                    )}
                                </p>
                                <ul>
                                    <Eintrag e={e} />
                                </ul>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}
