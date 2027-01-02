import { useRef, useState } from 'react';
import { AccountManagement } from '../../../../src/components/account-management';
import { Alert } from '../../../../src/components/alert';
import { Badge, type BadgeVariant } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Checkbox, Field, NativeSelect } from '../../../../src/components/field';
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '../../../../src/components/table';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { KONTEN } from './admin-demo';
import { Verbindlichkeit } from './verbindlichkeit';

/*
 * Konten (#484): Einladung, Registrierung und Freigabe nach KONZEPT-ANMELDUNG §3b (RG1–RG10). Adressen sind erfunden und nur
 * wählbar, nie frei einzugeben. Beim Abschluss wird die Adresse auch im Speicher der Seite gelöscht (RG6).
 */

type Stufe = 'off' | 'invitation' | 'approval' | 'open';
type Status = 'unconfirmed' | 'pending_approval' | 'invited' | 'accepted' | 'rejected' | 'revoked' | 'expired';
type Anfrage = { id: number; art: 'Einladung' | 'Registrierung'; status: Status; adresse: string | null; rolle: string | null };

const STUFEN: [Stufe, string][] = [
    ['off', 'aus'],
    ['invitation', 'nur Einladung'],
    ['approval', 'Selbstregistrierung mit Freigabe'],
    ['open', 'Selbstregistrierung ohne Freigabe'],
];
const ADRESSEN = ['person-a@schule.example', 'person-b@schule.example', 'person-c@schule.example'];
const EXTERNE = ['extern-a@verein.example', 'extern-b@verein.example', 'extern-c@verein.example'];
const ROLLEN = ['Mitglied', 'Redaktion', 'Administration'];
const VIER_AUGEN = new Set(['Administration']);

const STATUS: Record<Status, { text: string; variant: BadgeVariant }> = {
    unconfirmed: { text: 'Adresse nicht bestätigt', variant: 'outline' },
    pending_approval: { text: 'wartet auf Freigabe', variant: 'warning' },
    invited: { text: 'Link versendet', variant: 'info' },
    accepted: { text: 'angenommen', variant: 'success' },
    rejected: { text: 'abgelehnt', variant: 'outline' },
    revoked: { text: 'widerrufen', variant: 'outline' },
    expired: { text: 'verfallen', variant: 'outline' },
};
const START: Anfrage[] = [
    { id: 1, art: 'Einladung', status: 'invited', adresse: ADRESSEN[0], rolle: 'Redaktion' },
    { id: 2, art: 'Registrierung', status: 'pending_approval', adresse: EXTERNE[0], rolle: null },
    { id: 3, art: 'Einladung', status: 'accepted', adresse: null, rolle: 'Mitglied' },
];

function Ablauf() {
    const liste = useRef<HTMLDivElement>(null);
    const [stufe, setStufe] = useState<Stufe>('approval');
    const [hinweis, setHinweis] = useState(true);
    const [anfragen, setAnfragen] = useState(START);
    const [adresse, setAdresse] = useState(ADRESSEN[1]);
    const [rolle, setRolle] = useState(ROLLEN[0]);
    const [freigabeRolle, setFreigabeRolle] = useState(ROLLEN[0]);
    const [meldung, setMeldung] = useState<string | null>(null);
    // Ohne hinterlegten Datenschutzhinweis gilt immer «aus» (RG8)
    const gilt: Stufe = hinweis ? stufe : 'off';
    const selbst = gilt === 'approval' || gilt === 'open';
    const offeneAdressen = new Set(anfragen.map((a) => a.adresse));
    const naechste = EXTERNE.find((e) => !offeneAdressen.has(e));

    const neu = (a: Omit<Anfrage, 'id'>) => setAnfragen([{ ...a, id: Math.max(0, ...anfragen.map((x) => x.id)) + 1 }, ...anfragen]);
    const aendern = (id: number, teil: Partial<Anfrage>, text: string) => {
        // Der gedrückte Knopf verschwindet: Fokus auf die Liste, sonst beginnt die Tastatur wieder ganz oben
        liste.current?.focus({ preventScroll: true });
        setAnfragen(anfragen.map((a) => (a.id === id ? { ...a, ...teil } : a)));
        setMeldung(text);
    };
    /** Abschluss leert die Adresse (RG6) */
    const abschliessen = (id: number, status: Status, text: string) => aendern(id, { status, adresse: null }, text);
    const einladen = () => {
        if (offeneAdressen.has(adresse)) return setMeldung('Für diese Adresse ist schon eine Anfrage offen.');
        const vierAugen = VIER_AUGEN.has(rolle);
        neu({ art: 'Einladung', status: vierAugen ? 'pending_approval' : 'invited', adresse, rolle });
        setMeldung(vierAugen ? 'Die Einladung wartet auf eine zweite Person. Bis dahin geht keine Mail hinaus.' : 'Einladung erstellt. Der Link gilt einmal und 7 Tage.');
    };
    const registrieren = () => {
        if (!naechste) return;
        neu({ art: 'Registrierung', status: 'unconfirmed', adresse: naechste, rolle: null });
        setMeldung('Registrierung eingegangen. Ohne bestätigte Adresse gibt es keinen Zugang.');
    };
    const freigeben = (a: Anfrage) => {
        const ziel = a.rolle ?? freigabeRolle;
        aendern(a.id, { status: 'invited', rolle: ziel }, a.art === 'Einladung' ? 'Die zweite Person hat bestätigt, der Link ist versendet.' : `Freigegeben mit der Rolle ${ziel}. Der Link zum Aktivieren gilt 72 Stunden.`);
    };
    const verfallen = () => {
        // Unbestätigte Anfragen verschwinden ganz, die übrigen behalten nur den Ausgang
        setAnfragen(anfragen.filter((a) => a.status !== 'unconfirmed').map((a) => (a.status === 'invited' || a.status === 'pending_approval' ? { ...a, status: 'expired', adresse: null } : a)));
        setMeldung('Alle offenen Anfragen sind verfallen, ihre Adressen gelöscht. Unbestätigte Registrierungen sind ganz weg.');
    };

    const knoepfe = (a: Anfrage) => {
        const wer = `${a.art} ${a.adresse ?? ''}`.trim();
        const k = (text: string, tun: () => void) => (
            <Button key={text} size="sm" variant="outline" aria-label={`${text}: ${wer}`} onClick={tun}>
                {text}
            </Button>
        );
        const ablehnen = k('Ablehnen', () => abschliessen(a.id, 'rejected', 'Abgelehnt. Die Person erhält eine neutrale Mail ohne Begründung, die Adresse ist gelöscht.'));
        const widerrufen = k('Widerrufen', () => abschliessen(a.id, 'revoked', 'Widerrufen. Der Link gilt nicht mehr, die Adresse ist gelöscht.'));
        // Ist die Stufe zu niedrig, lehnt der Core Bestätigen, Freigeben und Annehmen ab; beenden geht immer
        const moeglich = a.art === 'Einladung' ? gilt !== 'off' : selbst;
        if (!moeglich) return a.status === 'pending_approval' ? [ablehnen] : a.status === 'invited' ? [widerrufen] : a.status === 'unconfirmed' ? <span className="text-muted-foreground">verfällt von selbst</span> : null;
        if (a.status === 'unconfirmed')
            return [
                k('Adresse bestätigen (nachstellen)', () =>
                    gilt === 'open' ? aendern(a.id, { status: 'invited', rolle: 'Mitglied' }, 'Adresse bestätigt. Ohne Freigabe geht der Link zum Aktivieren direkt hinaus.') : aendern(a.id, { status: 'pending_approval' }, 'Adresse bestätigt. Die Registrierung wartet jetzt auf die Freigabe.')
                ),
            ];
        if (a.status === 'pending_approval')
            return [k(a.art === 'Einladung' ? 'Als zweite Person bestätigen' : 'Freigeben', () => freigeben(a)), ablehnen];
        if (a.status === 'invited')
            return [k('Annahme nachstellen', () => abschliessen(a.id, 'accepted', 'Angenommen. Erst jetzt entsteht das Konto; in dieser Liste ist die Adresse gelöscht.')), widerrufen];
        return null;
    };

    return (
        <div data-slot="konten-ablauf" className="grid gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">Einladungen und Registrierungen</h3>
                <Button variant="outline" onClick={() => { setStufe('approval'); setHinweis(true); setAnfragen(START); setMeldung(null); }}>
                    Beispiel zurücksetzen
                </Button>
            </div>
            <div className="grid items-start gap-4 sm:grid-cols-2">
                <Field label="Registrierung" hint={gilt === 'open' ? 'Diese Stufe braucht den Spam-Schutz.' : 'Einstellung des Moduls, ab Werk aus.'}>
                    <NativeSelect value={stufe} onChange={(e) => setStufe(e.target.value as Stufe)}>
                        {STUFEN.map(([wert, text]) => (
                            <option key={wert} value={wert}>
                                {text}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
                <Checkbox label="Datenschutzhinweis ist hinterlegt" hint="Ohne ihn bleibt die Registrierung aus." checked={hinweis} onChange={(e) => setHinweis(e.target.checked)} />
            </div>

            {gilt === 'off' ? (
                <Alert title="Registrierung ist aus">Neue Einladungen und Registrierungen sind nicht möglich, offene Anfragen lassen sich nur noch beenden.</Alert>
            ) : (
                <div className="grid gap-4 rounded-lg border border-border bg-card p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Adresse" hint="Erfunden und nur zur Auswahl.">
                            <NativeSelect value={adresse} onChange={(e) => setAdresse(e.target.value)}>
                                {ADRESSEN.map((a) => (
                                    <option key={a}>{a}</option>
                                ))}
                            </NativeSelect>
                        </Field>
                        <Field label="Rolle der Einladung" hint="«Administration» braucht eine zweite Person.">
                            <NativeSelect value={rolle} onChange={(e) => setRolle(e.target.value)}>
                                {ROLLEN.map((r) => (
                                    <option key={r}>{r}</option>
                                ))}
                            </NativeSelect>
                        </Field>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={einladen}>Einladen</Button>
                        {selbst && (
                            <Button variant="secondary" disabled={!naechste} onClick={registrieren}>
                                Registrierung nachstellen
                            </Button>
                        )}
                        <Button variant="outline" onClick={verfallen}>
                            Fristen ablaufen lassen
                        </Button>
                    </div>
                </div>
            )}

            <div role="status" className="empty:hidden">
                {meldung && <Alert>{meldung}</Alert>}
            </div>

            {anfragen.some((a) => a.status === 'pending_approval' && a.art === 'Registrierung') && (
                <Field label="Rolle bei der Freigabe" hint="Gilt für die nächste freigegebene Registrierung." className="max-w-sm">
                    <NativeSelect value={freigabeRolle} onChange={(e) => setFreigabeRolle(e.target.value)}>
                        {ROLLEN.filter((r) => !VIER_AUGEN.has(r)).map((r) => (
                            <option key={r}>{r}</option>
                        ))}
                    </NativeSelect>
                </Field>
            )}

            <div ref={liste} tabIndex={-1} className="min-w-0" role="group" aria-label="Liste der Anfragen">
                <Table scrollLabel="Anfragen, scrollbar" aria-label="Einladungen und Registrierungen">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Art</TableHead>
                            <TableHead>Adresse</TableHead>
                            <TableHead>Rolle</TableHead>
                            <TableHead>Stand</TableHead>
                            <TableHead>Aktion</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {anfragen.length === 0 && <TableEmpty colSpan={5} />}
                        {anfragen.map((a) => (
                            <TableRow key={a.id}>
                                <TableCell>{a.art}</TableCell>
                                <TableCell>{a.adresse ?? <span className="text-muted-foreground">gelöscht</span>}</TableCell>
                                <TableCell>{a.rolle ?? <span className="text-muted-foreground">noch keine</span>}</TableCell>
                                <TableCell>
                                    <Badge variant={STATUS[a.status].variant}>{STATUS[a.status].text}</Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex flex-wrap gap-2">{knoepfe(a) ?? <span className="text-muted-foreground">abgeschlossen</span>}</div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <p className="max-w-prose text-sm text-muted-foreground">Abgeschlossene Einträge zeigen nur noch den Ausgang. Der Core löscht sie nach höchstens 30 Tagen ganz.</p>
        </div>
    );
}

/** Konten verwalten (#495): `AccountManagement` mit erfundenen Daten */
function Verwalten() {
    const [daten, setDaten] = useState(KONTEN);
    return (
        <AccountManagement
            data={daten}
            onStep={async (s) => {
                if (s.step === 'lock' || s.step === 'unlock') return setDaten((d) => ({ ...d, items: d.items.map((k) => (k.id === s.id ? { ...k, locked: s.step === 'lock', lock_reason: s.step === 'lock' ? s.reason : null } : k)) }));
                setDaten((d) => ({ ...d, pending_resets: d.pending_resets.filter((z) => z.id !== s.id) }));
                if (s.step === 'reject') return;
                return { result: { reset: { status: 'issued', code: s.step === 'confirm' || ('with_code' in s && s.with_code) ? 'BEISPIEL-CODE' : null } } };
            }}
        />
    );
}

export function CoreKontenSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="freiwillig" />
                    <Example label="Zum Bedienen">
                        <Ablauf />
                    </Example>
                    <Example label="Konten verwalten (zum Bedienen)">
                        <Verwalten />
                    </Example>
                </div>
            }
            code={`
// Im Modul: Einladen braucht das Recht accounts.invite, Freigeben das Recht accounts.approve
app(AccountRequests::class)->invite(…);
app(AccountRequests::class)->approve(…);

// Adresse und Name einer Anfrage nur an Personen mit diesen Rechten ausliefern

// Konten verwalten: Seite «Konten» aus EduKSX-Core ab 0.22.0, Prop accounts
import { AccountManagement } from '@eduksx/ui/experimental';
<AccountManagement data={accounts} onStep={(s) => senden(\`/admin/konten/\${s.step}\`, s)} />
`}
            pruefen={[
                'Einladen als «Administration»: Es braucht zuerst eine zweite Person',
                'Registrierung nachstellen: zuerst Adresse bestätigen, dann freigeben oder ablehnen',
                'Nach Annahme, Ablehnung, Widerruf und Verfall ist die Adresse gelöscht',
                'Ohne Datenschutzhinweis bleibt die Registrierung aus, offene Anfragen lassen sich nur beenden',
                'Es gibt kein freies Feld für eine Adresse; auf dem Handy lässt sich die Tabelle seitlich schieben',
                'Konten verwalten: Sperren verlangt einen festen Grund, das eigene Konto hat keine Knöpfe, ein Code erscheint genau einmal',
                'Nach dem Neuladen steht wieder die Ausgangslage',
            ]}
        />
    );
}
