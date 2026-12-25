import { ExternalLink, FileText, Play, Save, Target } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '../../../src/components/alert';
import { Button, buttonClasses } from '../../../src/components/button';
import { Field, Input } from '../../../src/components/field';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../src/components/table';
import { cn } from '../../../src/lib/cn';
import { api, berichtUrl, useLokal } from '../lokal';
import { Block, Code } from '../ui';

// GUI-Tester (#82, #97) als Seite der Testseite. Server, Prüfung und Bericht bleiben in gui-tester/.
type Regel = { id: string; titel: string; bereich: string; art: 'auto' | 'hand'; nur?: string; quelle: string };
type Katalog = { bereiche: Record<string, string>; regeln: Regel[] };
type Fund = { ansicht: string; schema: string; detail: string };
type Ergebnis = { status: string; funde?: Fund[] };
type Bericht = {
    id: string;
    adresse: string;
    zeit: string;
    ergebnisse: Record<string, Ergebnis> & { _abbrueche?: string[] };
    fotos: { datei: string; ansicht: string; schema: string }[];
    hand: Record<string, boolean>;
    zaehler: { ok: number; fehler: number; warnung: number; hand: number };
};
type Stand = { status: 'leer' | 'laeuft' | 'fertig' | 'fehler'; id?: string; adresse?: string; schritt?: string; anteil?: number; fehler?: string };

const STATUS: Record<string, { text: string; klasse: string }> = {
    ok: { text: 'erfüllt', klasse: 'text-success' },
    'hand-ok': { text: 'von Hand erfüllt', klasse: 'text-success' },
    fehler: { text: 'Fehler', klasse: 'text-destructive-foreground' },
    'hand-offen': { text: 'von Hand nicht erfüllt', klasse: 'text-destructive-foreground' },
    warnung: { text: 'Warnung', klasse: 'text-warning' },
    hand: { text: 'von Hand prüfen', klasse: 'text-muted-foreground' },
    'nicht-geprueft': { text: 'nicht geprüft', klasse: 'text-muted-foreground' },
};
const ADRESSE_KEY = 'eduksx-gui-tester:adresse';
const testseite = () => `${window.location.origin}/testseite/`;

export function GuiTester() {
    const lokal = useLokal();
    if (lokal === undefined) return <p className="text-muted-foreground">Verbindung zum GUI-Tester wird geprüft …</p>;
    if (lokal === null)
        return (
            <Alert variant="info" title="Nur lokal verfügbar">
                Der GUI-Tester braucht den lokalen Server. Im Repo <Code>.\start.ps1</Code> (Windows) bzw. <Code>./start.sh</Code>{' '}
                ausführen, dann öffnet sich diese Seite unter <Code>http://127.0.0.1:4180/</Code> mit dem GUI-Tester.
            </Alert>
        );
    return <Tester />;
}

function Tester() {
    const [katalog, setKatalog] = useState<Katalog | null>(null);
    const [adresse, setAdresse] = useState(() => {
        try {
            return localStorage.getItem(ADRESSE_KEY) ?? testseite();
        } catch {
            return testseite();
        }
    });
    const [stand, setStand] = useState<Stand>({ status: 'leer' });
    const [meldung, setMeldung] = useState<{ text: string; fehler?: boolean } | null>(null);
    const [bericht, setBericht] = useState<Bericht | null>(null);
    const [hand, setHand] = useState<Record<string, boolean>>({});
    const [repo, setRepo] = useState('MarkusKeller8200/EduKSX-UI');

    useEffect(() => {
        api<Katalog>('/api/katalog').then(setKatalog).catch((e: Error) => setMeldung({ text: e.message, fehler: true }));
        api<Stand>('/api/stand').then((s) => {
            if (s.status === 'laeuft') void warten();
        });
    }, []);

    async function warten() {
        for (;;) {
            const s = await api<Stand>('/api/stand');
            setStand(s);
            if (s.status === 'fehler') return setMeldung({ text: s.fehler ?? 'Prüfung abgebrochen.', fehler: true });
            if (s.status === 'fertig' && s.id) {
                const b = await api<Bericht>(`/api/bericht/${encodeURIComponent(s.id)}`);
                setBericht(b);
                setHand(b.hand ?? {});
                return setMeldung({ text: `Fertig: ${s.adresse}` });
            }
            await new Promise((r) => setTimeout(r, 800));
        }
    }

    async function pruefen(e: FormEvent) {
        e.preventDefault();
        setMeldung(null);
        try {
            await api('/api/pruefen', { method: 'POST', body: JSON.stringify({ adresse }) });
            try {
                localStorage.setItem(ADRESSE_KEY, adresse);
            } catch {
                /* ohne Speicher */
            }
            setStand({ status: 'laeuft', schritt: 'Start', anteil: 0 });
            await warten();
        } catch (err) {
            setStand({ status: 'leer' });
            setMeldung({ text: (err as Error).message, fehler: true });
        }
    }

    async function handSpeichern() {
        if (!bericht) return;
        try {
            const b = await api<Bericht>(`/api/bericht/${encodeURIComponent(bericht.id)}`, { method: 'PUT', body: JSON.stringify({ hand }) });
            setBericht(b);
            setMeldung({ text: 'Handprüfung im Bericht gespeichert.' });
        } catch (err) {
            setMeldung({ text: (err as Error).message, fehler: true });
        }
    }

    async function issue() {
        if (!bericht) return;
        try {
            const { link } = await api<{ link: string }>(`/api/bericht/${encodeURIComponent(bericht.id)}/issue?repo=${encodeURIComponent(repo.trim())}`);
            window.open(link, '_blank', 'noopener');
        } catch (err) {
            setMeldung({ text: (err as Error).message, fehler: true });
        }
    }

    const laeuft = stand.status === 'laeuft';
    const statusVon = (r: Regel) => {
        if (r.art === 'hand') return bericht ? (hand[r.id] === true ? 'hand-ok' : hand[r.id] === false ? 'hand-offen' : 'hand') : 'hand';
        return bericht?.ergebnisse[r.id]?.status ?? 'nicht-geprueft';
    };
    const abbrueche = bericht?.ergebnisse._abbrueche ?? [];

    return (
        <div className="space-y-10">
            <Block title="Oberfläche prüfen">
                <p className="max-w-prose text-muted-foreground">
                    Prüft eine Adresse in allen Pflicht-Ansichten hell und dunkel gegen die Regeln von EduKSX-UI. Lokal nur
                    localhost, *.localhost, *.test und freigegebene Hosts; nie PROD oder TEST.
                </p>
                <form onSubmit={pruefen} className="grid max-w-2xl gap-3">
                    <Field label="Adresse" required>
                        <Input type="url" required autoComplete="url" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" icon={<Target />} onClick={() => setAdresse(testseite())}>
                            Testseite eintragen
                        </Button>
                        <Button type="submit" icon={<Play />} loading={laeuft}>
                            Prüfen
                        </Button>
                    </div>
                </form>
                {laeuft && (
                    <div className="max-w-2xl space-y-1" role="status" aria-live="polite">
                        <p className="text-sm">Prüfe: {stand.schritt} …</p>
                        <progress max={1} value={stand.anteil ?? 0} className="h-2 w-full accent-primary-mark" aria-label="Fortschritt" />
                    </div>
                )}
                {meldung && (
                    <Alert variant={meldung.fehler ? 'destructive' : 'success'} announce className="max-w-2xl">
                        {meldung.text}
                    </Alert>
                )}
            </Block>

            {bericht && (
                <Block title="Ergebnis">
                    <dl className="flex flex-wrap gap-x-6 gap-y-1">
                        {[
                            ['Fehler', bericht.zaehler.fehler],
                            ['Warnungen', bericht.zaehler.warnung],
                            ['Erfüllt', bericht.zaehler.ok],
                            ['Von Hand offen', bericht.zaehler.hand],
                        ].map(([t, n]) => (
                            <div key={t} className="flex gap-1.5">
                                <dt className="text-muted-foreground">{t}:</dt>
                                <dd className="font-semibold">{n}</dd>
                            </div>
                        ))}
                    </dl>
                    <div className="flex flex-wrap items-end gap-2">
                        <Field label="Repo für das Issue" className="w-72">
                            <Input value={repo} onChange={(e) => setRepo(e.target.value)} />
                        </Field>
                        <Button variant="outline" icon={<ExternalLink />} onClick={issue}>
                            Issue-Entwurf öffnen
                        </Button>
                        <a className={buttonClasses({ variant: 'outline' })} href={berichtUrl(bericht.id)} target="_blank" rel="noopener">
                            <FileText aria-hidden="true" />
                            Bericht öffnen
                        </a>
                        <Button icon={<Save />} onClick={handSpeichern}>
                            Handprüfung speichern
                        </Button>
                    </div>
                    {abbrueche.length > 0 && (
                        <Alert variant="destructive" title="Nicht geladen">
                            <ul className="list-disc pl-5">{abbrueche.map((a) => <li key={a}>{a}</li>)}</ul>
                        </Alert>
                    )}
                </Block>
            )}

            <Block title="Regeln" note="Automatisch geprüfte Regeln zeigen nach einer Prüfung ihr Ergebnis; Regeln «von Hand» hakst du selbst ab und speicherst sie im Bericht.">
                {katalog && (
                    <Table scrollLabel="Regelkatalog">
                        <TableHeader>
                            <TableRow>
                                <TableHead>Status</TableHead>
                                <TableHead>Regel</TableHead>
                                <TableHead>Prüfart</TableHead>
                                <TableHead>Quelle</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {Object.entries(katalog.bereiche).flatMap(([bid, btitel]) => [
                                <TableRow key={bid}>
                                    <TableHead scope="colgroup" colSpan={4} className="bg-muted">
                                        {btitel}
                                    </TableHead>
                                </TableRow>,
                                ...katalog.regeln
                                    .filter((r) => r.bereich === bid)
                                    .map((r) => {
                                        const st = STATUS[statusVon(r)] ?? STATUS['nicht-geprueft'];
                                        const funde = bericht?.ergebnisse[r.id]?.funde ?? [];
                                        return (
                                            <TableRow key={r.id}>
                                                <TableCell className={cn('whitespace-nowrap font-semibold', st.klasse)}>{st.text}</TableCell>
                                                <TableCell>
                                                    {r.titel}
                                                    {r.nur === 'desktop' && <span className="text-xs text-muted-foreground"> (nur Desktop)</span>}
                                                    {funde.length > 0 && (
                                                        <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                                                            {funde.slice(0, 14).map((f, i) => (
                                                                <li key={i}>{`${f.ansicht} · ${f.schema}: ${f.detail}`}</li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                    {r.art === 'hand' && bericht && (
                                                        <div className="mt-1 flex gap-4" role="radiogroup" aria-label={`Handprüfung: ${r.titel}`}>
                                                            {([true, false] as const).map((wert) => (
                                                                <label key={String(wert)} className="inline-flex min-h-6 items-center gap-1.5 text-sm">
                                                                    <input type="radio" name={`hand-${r.id}`} checked={hand[r.id] === wert} onChange={() => setHand((h) => ({ ...h, [r.id]: wert }))} className="accent-primary-mark" />
                                                                    {wert ? 'erfüllt' : 'nicht erfüllt'}
                                                                </label>
                                                            ))}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="whitespace-nowrap">{r.art === 'auto' ? 'automatisch' : 'von Hand'}</TableCell>
                                                <TableCell>{r.quelle}</TableCell>
                                            </TableRow>
                                        );
                                    }),
                            ])}
                        </TableBody>
                    </Table>
                )}
            </Block>

            {bericht && bericht.fotos.length > 0 && (
                <Block title="Bildschirmfotos">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
                        {bericht.fotos.map((f) => (
                            <figure key={f.datei} className="space-y-1">
                                <img src={berichtUrl(bericht.id, f.datei)} alt={`${f.ansicht}, ${f.schema}`} loading="lazy" width={320} height={200} className="w-full rounded-md border border-border" />
                                <figcaption className="text-xs text-muted-foreground">{`${f.ansicht} · ${f.schema}`}</figcaption>
                            </figure>
                        ))}
                    </div>
                </Block>
            )}
        </div>
    );
}
