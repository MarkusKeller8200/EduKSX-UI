import { useState } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button } from '../../../src/components/button';
import { AlertDialog } from '../../../src/components/dialog';
import { Checkbox } from '../../../src/components/field';
import { Markdown } from '../../../src/components/markdown';
import { ENTRIES } from '../registry';
import { MODULE, uebernahmen, type Punkt } from '../uebernahmen';
import { usePrototypen } from '../versionen';
import { VersionLink } from './aenderungen';

const titel = (id: string) => ENTRIES.find((e) => e.id === id)?.title ?? id;
const anzahlText = (n: number) => (n === 1 ? '1 Änderung' : `${n} Änderungen`);
const versionText = (p: Punkt) => (p.versionVorhanden === undefined ? 'Version des Moduls noch nicht erfasst' : p.versionVorhanden ? 'Version im Modul vorhanden' : 'Modul noch auf älterer Version');

/** Haken setzen, einzeln und gesammelt; Fehler als Hinweisbox. */
function useAbhaken() {
    const { daten, abhaken } = usePrototypen();
    const [laeuft, setLaeuft] = useState(false);
    const [fehler, setFehler] = useState('');
    const los = async (punkte: Punkt[], erledigt: boolean) => {
        setLaeuft(true);
        setFehler('');
        try {
            await abhaken(punkte, erledigt);
        } catch (e) {
            setFehler(e instanceof Error ? e.message : String(e));
            throw e;
        } finally {
            setLaeuft(false);
        }
    };
    return { daten, los, laeuft, fehler };
}

function PunktZeile({ p, name, schreiben, laeuft, onChange }: { p: Punkt; /** Beschriftung des Hakens */ name: string; schreiben: boolean; laeuft: boolean; onChange: (erledigt: boolean) => void }) {
    const stand = p.erledigt ? `erledigt${p.erledigtAm ? ` ${p.erledigtAm}` : ''}` : 'offen';
    return (
        <li className="space-y-2 py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                {schreiben ? (
                    <Checkbox label={`${name}: ${stand}`} checked={p.erledigt} disabled={laeuft} onChange={(e) => onChange(e.target.checked)} />
                ) : (
                    <span className="font-medium">{`${name}: ${stand}`}</span>
                )}
                <span className="text-muted-foreground">
                    ab <VersionLink version={p.version} /> · {versionText(p)}
                </span>
            </div>
            <Markdown source={p.text} className="max-w-prose text-sm" />
            <details className="text-sm">
                <summary className="cursor-pointer text-link underline-offset-2 hover:underline">
                    {p.dateien.length === 1 ? '1 Datei' : `${p.dateien.length} Dateien`} mit {p.bausteine.map(titel).join(', ')}
                </summary>
                <ul className="mt-2 space-y-1 border-l-2 border-border pl-4 font-mono text-xs break-all">
                    {p.dateien.map((d) => (
                        <li key={d}>{d}</li>
                    ))}
                </ul>
            </details>
        </li>
    );
}

/** Reiter «Überarbeitung» einer Baustein-Seite: Änderungen mit «Übernahme nötig», die ein Modul betreffen. */
export function UebernahmenBaustein({ id }: { id: string }) {
    const { daten, los, laeuft, fehler } = useAbhaken();
    const punkte = uebernahmen(daten).filter((p) => p.bausteine.includes(id));
    return (
        <div className="space-y-4">
            <p className="max-w-prose">
                Ein Punkt je Modul und Änderung, wenn das CHANGELOG «Übernahme nötig» sagt und das Modul den Baustein verwendet.
                Korrekturen und Erweiterungen kommen mit der neuen Paketversion von selbst. Ein ganzes Modul abhaken:{' '}
                <a href="#/freigaben" className="text-link underline">
                    Freigaben & Status
                </a>
                .
            </p>
            {fehler && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            {punkte.length === 0 ? (
                <p className="text-sm text-muted-foreground">Keine Überarbeitungen nötig.</p>
            ) : (
                <ul className="divide-y divide-border border-y border-border">
                    {punkte.map((p) => (
                        <PunktZeile key={`${p.modul}-${p.aenderung}`} p={p} name={p.modul} schreiben={daten.schreiben} laeuft={laeuft} onChange={(e) => void los([p], e).catch(() => undefined)} />
                    ))}
                </ul>
            )}
        </div>
    );
}

/** «Freigaben & Status»: alle Punkte je Modul, einzeln oder gesammelt abhaken. */
export function UebernahmenModule() {
    const { daten, los, laeuft, fehler } = useAbhaken();
    const [rueckfrage, setRueckfrage] = useState<string | null>(null);
    const alle = uebernahmen(daten);
    const offeneVon = (modul: string) => alle.filter((p) => p.modul === modul && !p.erledigt);
    const gewaehlt = rueckfrage ? offeneVon(rueckfrage) : [];
    return (
        <section className="space-y-4" aria-labelledby="uebernahmen-titel">
            <h2 id="uebernahmen-titel" className="typo-h2">
                Überarbeitungen je Modul
            </h2>
            <p className="max-w-prose text-sm text-muted-foreground">
                Nur Änderungen mit «Übernahme nötig» an Bausteinen, die das Modul verwendet. Abhaken, wenn das Modul angepasst ist.
            </p>
            {fehler && !rueckfrage && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            {Object.entries(MODULE).map(([modul, m]) => {
                const offen = offeneVon(modul);
                const erledigt = alle.filter((p) => p.modul === modul && p.erledigt);
                const zeile = (p: Punkt) => (
                    <PunktZeile key={p.aenderung} p={p} name={titel(p.key)} schreiben={daten.schreiben} laeuft={laeuft} onChange={(e) => void los([p], e).catch(() => undefined)} />
                );
                return (
                    <section key={modul} aria-labelledby={`uebernahmen-${modul}`} className="rounded-lg border border-border p-4">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                            <h3 id={`uebernahmen-${modul}`} className="typo-h3">
                                {modul}
                            </h3>
                            <span className="text-sm text-muted-foreground">
                                {m.version ? `@eduksx/ui ${m.version}` : 'Version noch nicht erfasst'} · {offen.length > 0 ? `${offen.length} offen` : 'nichts offen'}
                            </span>
                            {daten.schreiben && offen.length > 0 && (
                                <Button variant="outline" size="sm" className="ml-auto" disabled={laeuft} aria-label={`${modul}: alle abhaken`} onClick={() => setRueckfrage(modul)}>
                                    Alle abhaken
                                </Button>
                            )}
                        </div>
                        {offen.length > 0 && <ul className="divide-y divide-border">{offen.map(zeile)}</ul>}
                        {erledigt.length > 0 && (
                            <details className="mt-3 text-sm">
                                <summary className="cursor-pointer text-link underline-offset-2 hover:underline">Erledigt ({erledigt.length})</summary>
                                <ul className="divide-y divide-border">{erledigt.map(zeile)}</ul>
                            </details>
                        )}
                    </section>
                );
            })}
            <AlertDialog
                open={rueckfrage !== null}
                onOpenChange={(o) => !o && setRueckfrage(null)}
                tone="default"
                title={`${rueckfrage ?? ''}: ${anzahlText(gewaehlt.length)} abhaken?`}
                description="Die Änderungen gelten im Modul als übernommen. Einzelne lassen sich unter «Erledigt» wieder öffnen."
                confirmLabel="Abhaken"
                onConfirm={() => los(gewaehlt, true)}
            >
                {fehler && (
                    <Alert variant="destructive" announce>
                        {fehler}
                    </Alert>
                )}
            </AlertDialog>
        </section>
    );
}
