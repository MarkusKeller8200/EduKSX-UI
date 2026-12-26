import { useState, type ReactNode } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Button, buttonClasses } from '../../../../src/components/button';
import { Checkbox, Field, NativeSelect, Textarea } from '../../../../src/components/field';
import { useEntry } from '../../entry-context';
import { useKiCode } from '../../ki';
import { Tabs } from '../../tabs';
import { Block, IssueLinks, REPO, Table } from '../../ui';
import { ART_LABELS, GITHUB_TEXTE, stand, standName, standNameVon, usePrototypen, VERSION_STATUS_LABELS, type Schrittart, type VersionStatus } from '../../versionen';
import { GeaendertIn } from '../aenderungen';

/** Status einer Version mit Text (nie nur Farbe). */
export function VersionBadge({ status }: { status: VersionStatus }) {
    return <span className="inline-flex rounded-full border border-border px-2 py-0.5 text-xs font-medium whitespace-nowrap">{VERSION_STATUS_LABELS[status]}</span>;
}

/** Adresse für einen neuen Wunsch zum Baustein: Ideen-Vorlage, Titel mit dem Baustein. */
export const wunschUrl = (title: string) => `${REPO}/issues/new?template=idee.yml&title=${encodeURIComponent(`Idee: Wunsch ${title} – `)}`;
export const wuenscheUrl = (title: string) => `${REPO}/issues?q=${encodeURIComponent(`is:issue label:idee "Wunsch ${title}"`)}`;

/** Fehler eines Schritts als Hinweisbox; Erfolg als kurze Meldung (Bildschirmleser über `announce`). */
function useSchritt() {
    const { daten, ausfuehren } = usePrototypen();
    const [fehler, setFehler] = useState<string | null>(null);
    const [meldung, setMeldung] = useState<string | null>(null);
    const [link, setLink] = useState<string | null>(null);
    const [laeuft, setLaeuft] = useState(false);
    const los = async (id: string, art: Schrittart, body: Record<string, unknown>, erfolg: string) => {
        setLaeuft(true);
        setFehler(null);
        setMeldung(null);
        setLink(null);
        try {
            const r = await ausfuehren(id, art, body);
            setMeldung([erfolg, r.github && GITHUB_TEXTE[r.github.status]].filter(Boolean).join(' '));
            setLink(r.github?.url ?? null);
            if (r.githubFehler) setFehler(`Nach GitHub nicht übertragen: ${r.githubFehler}`);
            return true;
        } catch (e) {
            setFehler(e instanceof Error ? e.message : String(e));
            return false;
        } finally {
            setLaeuft(false);
        }
    };
    const rueckmeldung = (
        <>
            {fehler && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            {meldung && (
                <Alert variant="success" announce onDismiss={() => setMeldung(null)}>
                    {meldung}
                    {link && (
                        <>
                            {' '}
                            <a href={link} className="text-link underline">
                                Pull Request öffnen
                            </a>
                        </>
                    )}
                </Alert>
            )}
        </>
    );
    return { daten, los, laeuft, rueckmeldung };
}

const NUR_ANSEHEN = 'Nur zum Ansehen (Stand aus dem Repo). Freigaben und Wünsche auf dem DEV-Server erfassen; sie erscheinen hier nach dem Merge und dem nächsten Update.';

/** Schritte der offenen Version bzw. neue Version anlegen (KONZEPT-BAUSTEINE 6.3). */
function VersionSchritte({ id }: { id: string }) {
    const { daten, los, laeuft, rueckmeldung } = useSchritt();
    const s = stand(id, daten);
    const [bemerkung, setBemerkung] = useState('');
    const [art, setArt] = useState('korrektur');
    const [aenderungen, setAenderungen] = useState('');
    const [gewaehlt, setGewaehlt] = useState<string[]>([]);
    const [fehlt, setFehlt] = useState<string | null>(null);
    if (!daten.schreiben) return <p className="text-sm text-muted-foreground">{NUR_ANSEHEN}</p>;
    const offeneWuensche = s.wuensche.filter((w) => !w.version);
    const schritt = async (aktion: 'pruefen' | 'zurueck' | 'freigeben', text: string) => {
        if (aktion === 'zurueck' && !bemerkung.trim()) return setFehlt('Bemerkung angeben: Was muss die Entwicklung ändern?');
        setFehlt(null);
        if (await los(id, 'status', { aktion, bemerkung }, text)) setBemerkung('');
    };
    return (
        <div className="max-w-prose space-y-4 rounded-lg border border-border p-4">
            {s.offen ? (
                <>
                    <h3 className="typo-h3">
                        {standName(s.offen)} · {VERSION_STATUS_LABELS[s.offen.status]}
                    </h3>
                    <Field label="Bemerkung" hint={s.offen.status === 'pruefung' ? 'Pflicht bei «Zurück an Entwicklung».' : 'Optional.'} error={fehlt ?? undefined}>
                        <Textarea value={bemerkung} onChange={(e) => setBemerkung(e.target.value)} maxLength={1000} />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                        {s.offen.status === 'entwicklung' && (
                            <Button loading={laeuft} onClick={() => schritt('pruefen', `${standName(s.offen!)} ist in Prüfung.`)}>
                                Zur Prüfung geben
                            </Button>
                        )}
                        {s.offen.status === 'pruefung' && (
                            <>
                                <Button loading={laeuft} onClick={() => schritt('freigeben', `${standName(s.offen!)} ist freigegeben und verbindlich.`)}>
                                    Freigeben
                                </Button>
                                <Button variant="outline" loading={laeuft} onClick={() => schritt('zurueck', `${standName(s.offen!)} ist zurück in der Entwicklung.`)}>
                                    Zurück an Entwicklung
                                </Button>
                            </>
                        )}
                    </div>
                </>
            ) : (
                <form
                    className="space-y-4"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (!aenderungen.trim()) return setFehlt('Beschreiben, was sich ändert.');
                        setFehlt(null);
                        if (await los(id, 'version', { art, aenderungen, wuensche: gewaehlt }, 'Neuer Stand angelegt (Entwicklung).')) {
                            setAenderungen('');
                            setGewaehlt([]);
                        }
                    }}
                >
                    <h3 className="typo-h3">Neuer Stand</h3>
                    <Field label="Art der Änderung" required hint="Bestimmt, welche Stelle der Paketversion steigt; im CHANGELOG mit Kennung eintragen.">
                        <NativeSelect value={art} onChange={(e) => setArt(e.target.value)}>
                            <option value="korrektur">Korrektur (Patch)</option>
                            <option value="erweiterung">Erweiterung (Minor)</option>
                            <option value="uebernahme">Übernahme nötig (Major)</option>
                        </NativeSelect>
                    </Field>
                    <Field label="Was ändert sich?" required error={fehlt ?? undefined}>
                        <Textarea value={aenderungen} onChange={(e) => setAenderungen(e.target.value)} maxLength={1000} />
                    </Field>
                    {offeneWuensche.length > 0 && (
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">Offene Wünsche übernehmen</legend>
                            {offeneWuensche.map((w) => (
                                <Checkbox
                                    key={w.id}
                                    label={w.text}
                                    checked={gewaehlt.includes(w.id)}
                                    onChange={(e) => setGewaehlt((g) => (e.target.checked ? [...g, w.id] : g.filter((x) => x !== w.id)))}
                                />
                            ))}
                        </fieldset>
                    )}
                    <Button type="submit" loading={laeuft}>
                        Stand anlegen
                    </Button>
                </form>
            )}
            {rueckmeldung}
        </div>
    );
}

function Versionen({ id }: { id: string }) {
    const { daten } = usePrototypen();
    const s = stand(id, daten);
    return (
        <div className="space-y-6">
            <dl className="grid max-w-prose grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Verbindlich</dt>
                <dd>{s.verbindlich ? standName(s.verbindlich) : 'noch kein freigegebener Stand'}</dd>
                <dt className="text-muted-foreground">Offen</dt>
                <dd>{s.offen ? `${standName(s.offen)} (${VERSION_STATUS_LABELS[s.offen.status]})` : '–'}</dd>
                <GeaendertIn id={id} />
            </dl>
            <VersionSchritte id={id} />
            {[...s.versionen].reverse().map((v) => (
                <div key={v.version} className="space-y-2">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {standName(v)} {v.art && <span className="text-sm font-normal text-muted-foreground">{ART_LABELS[v.art] ?? v.art}</span>} <VersionBadge status={v.status} /> <IssueLinks issues={v.issues} />
                    </p>
                    {v.aenderungen && <p className="max-w-prose text-sm">{v.aenderungen}</p>}
                    {s.wuensche.some((w) => w.version === v.version) && (
                        <p className="max-w-prose text-sm text-muted-foreground">
                            Aus Wünschen: {s.wuensche.filter((w) => w.version === v.version).map((w) => w.text).join(' · ')}
                        </p>
                    )}
                    {v.verlauf.length > 0 && (
                        <Table head={['Datum', 'Person', 'Status', 'Bemerkung']} caption={`Verlauf ${standName(v)}`}>
                            {v.verlauf.map((st, i) => (
                                <tr key={i}>
                                    <td className="whitespace-nowrap tabular-nums">{st.datum}</td>
                                    <td className="whitespace-nowrap">{st.person}</td>
                                    <td><VersionBadge status={st.status} /></td>
                                    <td className="min-w-48">{st.bemerkung}</td>
                                </tr>
                            ))}
                        </Table>
                    )}
                </div>
            ))}
            <p className="max-w-prose text-sm text-muted-foreground">
                Status Entwicklung → Prüfung → Freigegeben. Keine Versionsnummer je Baustein (DS36): Es zählt die Paketversion von
                @eduksx/ui, «Geändert in» kommt aus dem CHANGELOG. Höchstens ein Stand ist offen; bis zu seiner Freigabe bleibt der
                zuletzt freigegebene verbindlich.
            </p>
        </div>
    );
}

function Ueberarbeitung({ id }: { id: string }) {
    const { daten, los, laeuft, rueckmeldung } = useSchritt();
    const { ueberarbeiten, verbindlich } = stand(id, daten);
    return (
        <div className="space-y-4">
            <p className="max-w-prose">
                Nach einer Freigabe werden alle Seiten der Module, die den Baustein verwenden, als «zu überarbeiten» vorgemerkt,
                einzeln angepasst und abgehakt. Eine neue Freigabe ersetzt die Liste.
            </p>
            {ueberarbeiten.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    {verbindlich ? 'Keine offenen Überarbeitungen.' : 'Noch keine Freigabe – nichts vorgemerkt.'}
                </p>
            ) : (
                <Table head={['Modul', 'Seite', 'Version', 'Stand']} caption="Zu überarbeiten">
                    {ueberarbeiten.map((u) => (
                        <tr key={`${u.modul}-${u.seite}`}>
                            <td>{u.modul}</td>
                            <td className="break-all">{u.seite}</td>
                            <td className="whitespace-nowrap">{u.version ? standNameVon(id, u.version, daten) : '–'}</td>
                            <td>
                                {daten.schreiben ? (
                                    <Checkbox
                                        label={u.erledigt ? `erledigt${u.erledigtAm ? ` ${u.erledigtAm}` : ''}` : 'offen'}
                                        aria-label={`${u.modul} ${u.seite} überarbeitet`}
                                        checked={u.erledigt}
                                        disabled={laeuft}
                                        onChange={(e) => los(id, 'ueberarbeitung', { modul: u.modul, seite: u.seite, erledigt: e.target.checked }, e.target.checked ? 'Als erledigt abgehakt.' : 'Wieder offen.')}
                                    />
                                ) : u.erledigt ? (
                                    `erledigt${u.erledigtAm ? ` ${u.erledigtAm}` : ''}`
                                ) : (
                                    'offen'
                                )}
                            </td>
                        </tr>
                    ))}
                </Table>
            )}
            {rueckmeldung}
        </div>
    );
}

/** Reiter «Verwendet in» (#134): Modulseiten, die den Baustein heute importieren, unabhängig von einer Freigabe. */
function VerwendetIn({ id }: { id: string }) {
    const { daten } = usePrototypen();
    const { verwendung } = stand(id, daten);
    const module = [...new Set(verwendung.map((v) => v.modul))];
    return (
        <div className="space-y-4">
            <p className="max-w-prose">
                Seiten der Module, die den Baustein aus <code>@eduksx/ui</code> importieren. Nach einer Freigabe werden sie zur
                Überarbeitung vorgemerkt. Der Stand kommt wöchentlich aus den Modul-Repos (Workflow «Verwendet in»).
            </p>
            {verwendung.length === 0 ? (
                <p className="text-sm text-muted-foreground">Noch in keinem Modul verwendet.</p>
            ) : (
                <>
                    <p className="text-sm text-muted-foreground">
                        {verwendung.length} {verwendung.length === 1 ? 'Seite' : 'Seiten'} in {module.join(', ')}
                    </p>
                    <Table head={['Modul', 'Datei']} caption={`Verwendet in (${verwendung.length})`}>
                        {verwendung.map((v) => (
                            <tr key={`${v.modul}-${v.seite}`}>
                                <td className="whitespace-nowrap">{v.modul}</td>
                                <td className="break-all font-mono text-sm">{v.seite}</td>
                            </tr>
                        ))}
                    </Table>
                </>
            )}
        </div>
    );
}

function Wuensche({ id, title }: { id: string; title: string }) {
    const { daten, los, laeuft, rueckmeldung } = useSchritt();
    const { wuensche } = stand(id, daten);
    const [text, setText] = useState('');
    const [fehlt, setFehlt] = useState<string | null>(null);
    return (
        <div className="space-y-4">
            <p className="max-w-prose">
                Wünsche zum Baustein werden hier erfasst (Text, Person, Datum) und beim Anlegen der nächsten Version übernommen
                («in Stand vom …»). Ein Wunsch ist kein Entwicklungsauftrag.
            </p>
            {wuensche.length === 0 ? (
                <p className="text-sm text-muted-foreground">Noch keine Wünsche.</p>
            ) : (
                <Table head={['Datum', 'Person', 'Wunsch', 'Stand']} caption={`Wünsche zu ${title}`}>
                    {wuensche.map((w) => (
                        <tr key={w.id}>
                            <td className="whitespace-nowrap tabular-nums">{w.datum}</td>
                            <td className="whitespace-nowrap">{w.person}</td>
                            <td className="min-w-48">{w.text}</td>
                            <td className="whitespace-nowrap">{w.version ? `in ${standNameVon(id, w.version, daten)}` : 'offen'}</td>
                        </tr>
                    ))}
                </Table>
            )}
            {daten.schreiben ? (
                <form
                    className="max-w-prose space-y-3"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        if (!text.trim()) return setFehlt('Wunsch beschreiben.');
                        setFehlt(null);
                        if (await los(id, 'wunsch', { text }, 'Wunsch erfasst.')) setText('');
                    }}
                >
                    <Field label="Neuer Wunsch" error={fehlt ?? undefined}>
                        <Textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
                    </Field>
                    <Button type="submit" loading={laeuft}>
                        Wunsch erfassen
                    </Button>
                </form>
            ) : (
                <div className="flex flex-wrap items-center gap-2">
                    <a className={buttonClasses({ variant: 'outline' })} href={wunschUrl(title)}>
                        Wunsch als Idee in GitHub erfassen
                    </a>
                    <span className="text-sm text-muted-foreground">{NUR_ANSEHEN}</span>
                </div>
            )}
            {rueckmeldung}
        </div>
    );
}

/**
 * Gerüst einer Baustein-Seite nach dem GUI-Tester des INTRANET (DS13, #44): Reiter Beispiele, Status & Verlauf,
 * Überarbeitung, Verwendet in, Wünsche. Beispiele immer in <Example>, damit hell/dunkel, Theme und Vergleich greifen.
 */
export function BausteinSeite({ beispiele, code, pruefen }: { beispiele: ReactNode; code: string; pruefen: string[] }) {
    const entry = useEntry();
    useKiCode(code);
    const id = entry?.id ?? '';
    const title = entry?.title ?? 'Baustein';
    const beispielTeil = (
        <div className="space-y-8">
            {/* Bildvergleich (#144) nimmt genau diesen Bereich auf */}
            <div data-slot="baustein-beispiele">
                <Block title="Beispiele">{beispiele}</Block>
            </div>
            <Block title="Verwendung">
                <pre tabIndex={0} aria-label="Beispielcode" className="overflow-x-auto rounded-lg border border-border bg-muted p-4 text-sm focus-visible:outline-2 focus-visible:outline-ring">
                    <code>{code.trim()}</code>
                </pre>
            </Block>
            <Block title="Zum Prüfen" note="In allen Ansichten und Geräten der Kopfzeile, hell und dunkel, in jedem Theme, nur mit Tastatur.">
                <ul className="max-w-prose list-disc space-y-1 pl-5">
                    {[...pruefen, 'Hell und dunkel lesbar, Farben nur über Tokens', 'Handy und Tablet hoch/quer: nichts läuft über'].map((p) => (
                        <li key={p}>{p}</li>
                    ))}
                </ul>
            </Block>
        </div>
    );
    return (
        <Tabs
            label={`${title}: Bereiche`}
            tabs={[
                { id: 'beispiele', title: 'Beispiele', content: beispielTeil },
                { id: 'versionen', title: 'Status & Verlauf', content: <Versionen id={id} /> },
                { id: 'ueberarbeitung', title: 'Überarbeitung', content: <Ueberarbeitung id={id} /> },
                { id: 'verwendet', title: 'Verwendet in', content: <VerwendetIn id={id} /> },
                { id: 'wuensche', title: 'Wünsche', content: <Wuensche id={id} title={title} /> },
            ]}
        />
    );
}
