import { useState } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button } from '../../../src/components/button';
import { AlertDialog } from '../../../src/components/dialog';
import { Checkbox, Field, Textarea } from '../../../src/components/field';
import { ENTRIES, hatLebenszyklus } from '../registry';
import { Table } from '../ui';
import { GITHUB_TEXTE, stand, standName, standNachGithub, usePrototypen, VERSION_STATUS_LABELS } from '../versionen';

/** Seite «Freigaben & Status» (KONZEPT-BAUSTEINE 6.2, eigene Seite seit #372): lokal/DEV aus dem Speicher, sonst aus stand.json. */
const anzahlText = (n: number) => (n === 1 ? '1 Baustein' : `${n} Bausteine`);

export function FreigabenSeite() {
    const { daten, freigeben } = usePrototypen();
    const [auswahl, setAuswahl] = useState<ReadonlySet<string>>(new Set());
    const [rueckfrage, setRueckfrage] = useState(false);
    const [bemerkung, setBemerkung] = useState('');
    const [fehler, setFehler] = useState('');
    const [laeuft, setLaeuft] = useState(false);
    const [antwort, setAntwort] = useState<{ ok: boolean; text: string; url?: string } | null>(null);
    const eintraege = ENTRIES.filter(hatLebenszyklus);
    const offene = eintraege.filter((e) => stand(e.id, daten).offen).map((e) => e.id);
    const gewaehlt = offene.filter((id) => auswahl.has(id));
    const umschalten = (id: string) => {
        const neu = new Set(auswahl);
        if (!neu.delete(id)) neu.add(id);
        setAuswahl(neu);
    };
    const oeffnen = () => {
        setBemerkung('');
        setFehler('');
        setRueckfrage(true);
    };
    const auswahlFreigeben = async () => {
        setFehler('');
        setAntwort(null);
        try {
            const r = await freigeben(gewaehlt, bemerkung);
            const titel = (key: string) => ENTRIES.find((e) => e.id === key)?.title ?? key;
            const teile = [`${anzahlText(Object.keys(r.stand).length)} freigegeben.`];
            if (r.fehler.length > 0) teile.push(`Nicht freigegeben: ${r.fehler.map((f) => `${titel(f.key)} (${f.text})`).join(' ')}`);
            if (r.github) teile.push(GITHUB_TEXTE[r.github.status]);
            if (r.githubFehler) teile.push(`Nach GitHub nicht übertragen: ${r.githubFehler}`);
            setAntwort({ ok: r.fehler.length === 0 && !r.githubFehler, text: teile.join(' '), url: r.github?.url });
            setAuswahl(new Set());
        } catch (e) {
            setFehler(e instanceof Error ? e.message : String(e));
            throw e; // Rückfrage bleibt offen
        }
    };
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
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{daten.schreiben ? 'Stand aus dem Speicher des Servers.' : 'Freigegebener Stand aus dem Repo.'}</p>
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
            {daten.schreiben && offene.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <Checkbox
                        label={`Alle auswählen (${offene.length} offen)`}
                        checked={gewaehlt.length === offene.length}
                        indeterminate={gewaehlt.length > 0 && gewaehlt.length < offene.length}
                        onChange={(e) => setAuswahl(new Set(e.target.checked ? offene : []))}
                    />
                    <Button disabled={gewaehlt.length === 0} onClick={oeffnen}>
                        Auswahl freigeben
                    </Button>
                    <span className="text-sm text-muted-foreground" role="status">
                        {gewaehlt.length > 0 ? `${anzahlText(gewaehlt.length)} gewählt` : 'Nichts gewählt'}
                    </span>
                </div>
            )}
            <AlertDialog
                open={rueckfrage}
                onOpenChange={setRueckfrage}
                tone="default"
                title={`${anzahlText(gewaehlt.length)} freigeben?`}
                description="Der offene Stand wird verbindlich, der bisherige abgelöst. Modulseiten, die einen der Bausteine verwenden, werden zur Überarbeitung vorgemerkt."
                confirmLabel="Freigeben"
                onConfirm={auswahlFreigeben}
            >
                <Field label="Bemerkung" hint="Freiwillig, steht bei jedem gewählten Baustein im Verlauf.">
                    <Textarea rows={2} maxLength={1000} value={bemerkung} onChange={(e) => setBemerkung(e.target.value)} />
                </Field>
                {fehler && (
                    <Alert variant="destructive" announce>
                        {fehler}
                    </Alert>
                )}
            </AlertDialog>
            <Table head={[...(daten.schreiben ? ['Auswahl'] : []), 'Baustein', 'Verbindlich', 'In Arbeit', 'Überarbeitung', 'Wünsche']} caption="Freigaben und Status der Bausteine">
                {eintraege.map((e) => {
                    const s = stand(e.id, daten);
                    const offen = s.ueberarbeiten.filter((u) => !u.erledigt).length;
                    const wuensche = s.wuensche.filter((w) => !w.version).length;
                    return (
                        <tr key={e.id}>
                            {daten.schreiben && (
                                <td>
                                    {s.offen && (
                                        <Checkbox label={<span className="sr-only">{e.title} auswählen</span>} checked={auswahl.has(e.id)} onChange={() => umschalten(e.id)} />
                                    )}
                                </td>
                            )}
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
        </div>
    );
}
