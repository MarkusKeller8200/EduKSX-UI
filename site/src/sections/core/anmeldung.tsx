import { useRef, useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Badge } from '../../../../src/components/badge';
import { Button } from '../../../../src/components/button';
import { Dialog } from '../../../../src/components/dialog';
import { Stepper } from '../../../../src/components/stepper';
import { Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { Verbindlichkeit } from './verbindlichkeit';

/*
 * Anmeldung (#484): Ablauf des Core zum Durchklicken. Mit Absicht ohne Eingabefelder und ohne `LoginForm`: Die Seite ist
 * öffentlich, und niemand soll hier echte Zugangsdaten eintippen oder vom Passwort-Manager einfüllen lassen.
 */

/** Grenzen wie im Core: `LoginThrottle::PER_ACCOUNT`, `StepUp::MAX_MINUTES` */
const VERSUCHE = 5;
const FRISCH_MINUTEN = 10;

type Schritt = 'start' | 'code' | 'angemeldet';
type Meldung = { variant: 'success' | 'info' | 'warning' | 'destructive'; text: string };

const ENDE = { id: 'angemeldet', title: 'Angemeldet' };
const SCHRITTE = [{ id: 'passwort', title: 'Passwort' }, { id: 'code', title: 'Zweiter Faktor' }, ENDE];
const SCHRITTE_PASSKEY = [{ id: 'passkey', title: 'Passkey' }, ENDE];

function Ablauf() {
    const titel = useRef<HTMLHeadingElement>(null);
    const [schritt, setSchritt] = useState<Schritt>('start');
    const [passkey, setPasskey] = useState(false);
    const [fehlversuche, setFehlversuche] = useState(0);
    const [bestaetigtVor, setBestaetigtVor] = useState(0);
    const [dialog, setDialog] = useState(false);
    const [dialogFehler, setDialogFehler] = useState(false);
    const [meldung, setMeldung] = useState<Meldung | null>(null);
    const gesperrt = fehlversuche >= VERSUCHE;
    const frisch = bestaetigtVor <= FRISCH_MINUTEN;

    /** Der gedrückte Knopf verschwindet beim Wechsel: Fokus auf den Titel, sonst beginnt die Tastatur wieder ganz oben */
    const zumAnfang = () => titel.current?.focus({ preventScroll: true });
    const falsch = (text: string) => {
        const n = fehlversuche + 1;
        setFehlversuche(n);
        if (n >= VERSUCHE) zumAnfang();
        setMeldung({ variant: 'destructive', text: n >= VERSUCHE ? 'Zu viele Versuche. In einer Minute ist der nächste möglich.' : text });
    };
    const anmelden = (text: string, mitPasskey = false) => {
        zumAnfang();
        setSchritt('angemeldet');
        setPasskey(mitPasskey);
        setFehlversuche(0);
        setBestaetigtVor(0);
        setMeldung({ variant: 'success', text });
    };
    const ausfuehren = () => setMeldung({ variant: 'success', text: 'Aktion ausgeführt: Rolle vergeben (Beispiel).' });
    const aktion = () => {
        if (frisch) return ausfuehren();
        setMeldung(null);
        setDialogFehler(false);
        setDialog(true);
    };
    const abmelden = () => {
        zumAnfang();
        setSchritt('start');
        setPasskey(false);
        setMeldung({ variant: 'info', text: 'Abgemeldet. Auch die Bestätigung gilt nicht mehr.' });
    };

    return (
        <div className="grid gap-5">
            <div className="flex flex-wrap items-center gap-2">
                <h3 ref={titel} tabIndex={-1} className="text-lg font-semibold">Ablauf der Anmeldung</h3>
                <Badge variant="outline">Beispiel, keine Anmeldung</Badge>
            </div>
            <Stepper steps={passkey ? SCHRITTE_PASSKEY : SCHRITTE} current={schritt === 'start' ? 0 : schritt === 'code' ? 1 : SCHRITTE.length} label="Schritte der Anmeldung" />
            <div role="status" className="empty:hidden">
                {meldung && <Alert variant={meldung.variant}>{meldung.text}</Alert>}
            </div>

            {gesperrt ? (
                <div>
                    <Button variant="outline" onClick={() => { zumAnfang(); setFehlversuche(0); setMeldung({ variant: 'info', text: 'Eine Minute ist vorbei, der nächste Versuch ist möglich.' }); }}>
                        Eine Minute vergehen lassen
                    </Button>
                </div>
            ) : schritt === 'start' ? (
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid content-start gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                        <h4 className="font-semibold">Mit Passkey</h4>
                        <p>Vorgesehen für Mitarbeitende und andere Erwachsene. Ersetzt Passwort und Code. Im Core noch im Aufbau.</p>
                        <Button className="justify-self-start" onClick={() => anmelden('Mit Passkey angemeldet (Beispiel).', true)}>
                            Passkey nachstellen
                        </Button>
                    </div>
                    <div className="grid content-start gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                        <h4 className="font-semibold">Mit Passwort und Code</h4>
                        <p>Für Konten ohne Passkey-Pflicht, zum Beispiel selbst registrierte Externe.</p>
                        <div className="flex flex-wrap gap-2">
                            <Button variant="secondary" onClick={() => { zumAnfang(); setSchritt('code'); setMeldung(null); }}>
                                Richtiges Passwort nachstellen
                            </Button>
                            <Button variant="outline" onClick={() => falsch('Benutzername oder Passwort ist falsch.')}>
                                Falsches Passwort nachstellen
                            </Button>
                        </div>
                    </div>
                </div>
            ) : schritt === 'code' ? (
                <div className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                    <h4 className="font-semibold">Einmalcode aus der App</h4>
                    <p>Erst mit dem richtigen Code ist die Person angemeldet.</p>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={() => anmelden('Mit Passwort und Code angemeldet (Beispiel).')}>Richtigen Code nachstellen</Button>
                        <Button variant="outline" onClick={() => falsch('Der Code stimmt nicht oder ist abgelaufen.')}>
                            Falschen Code nachstellen
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                    <h4 className="font-semibold">Heikle Aktion</h4>
                    <p>
                        Letzte Bestätigung vor {bestaetigtVor} Minuten. {frisch ? 'Sie ist noch frisch, die Aktion geht direkt.' : `Sie ist älter als ${FRISCH_MINUTEN} Minuten, die Aktion fragt nochmals nach.`}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={aktion}>Rolle vergeben</Button>
                        <Button variant="outline" onClick={() => { setBestaetigtVor(bestaetigtVor + FRISCH_MINUTEN + 1); setMeldung(null); }}>
                            {FRISCH_MINUTEN + 1} Minuten vergehen lassen
                        </Button>
                        <Button variant="outline" onClick={abmelden}>
                            Abmelden
                        </Button>
                    </div>
                </div>
            )}

            <Dialog
                open={dialog}
                onOpenChange={setDialog}
                title="Nochmals bestätigen"
                description="Vor einer heiklen Aktion verlangt der Core eine frische Bestätigung."
                footer={
                    <>
                        <Button variant="outline" onClick={() => setDialogFehler(true)}>
                            Falschen Code nachstellen
                        </Button>
                        <Button onClick={() => { setBestaetigtVor(0); setDialog(false); ausfuehren(); }}>Richtigen Code nachstellen</Button>
                    </>
                }
            >
                {dialogFehler && (
                    <Alert variant="destructive" announce>
                        Der Code stimmt nicht oder ist abgelaufen. Die Aktion wurde nicht ausgeführt.
                    </Alert>
                )}
                <p className="text-sm">Im Modul steht hier das Feld für den Code oder der Passkey.</p>
            </Dialog>
        </div>
    );
}

export function CoreAnmeldungSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-6">
                    <Verbindlichkeit art="bedingt" wenn="sich Personen anmelden" />
                    <Example label="Zum Bedienen">
                        <Ablauf />
                    </Example>
                    <p className="max-w-prose text-sm">
                        So sehen die Felder im Modul aus, auch dort bitte keine echten Zugangsdaten eingeben:{' '}
                        <a className="text-link underline" href="#/anmeldung">
                            Anmeldung
                        </a>{' '}
                        und{' '}
                        <a className="text-link underline" href="#/zweiter-faktor">
                            Zweiten Faktor einrichten
                        </a>
                        .
                    </p>
                </div>
            }
            code={`
// Route einer heiklen Aktion im Modul: verlangt eine Bestätigung, die höchstens 10 Minuten alt ist
Route::post('/rollen', RolleVergeben::class)->middleware('eduksx.step-up');

// Oberfläche: LoginForm aus '@eduksx/ui', OneTimeCodeForm aus '@eduksx/ui/experimental'
`}
            pruefen={[
                'Falsches Passwort: Die Meldung verrät nicht, ob Benutzername oder Passwort falsch ist',
                'Fünf Fehlversuche: Die Anmeldung ist eine Minute gesperrt',
                'Direkt nach der Anmeldung geht «Rolle vergeben» ohne Rückfrage',
                'Nach 11 Minuten fragt die Aktion nochmals; mit falschem Code geschieht nichts',
                'Die Seite hat kein Eingabefeld: Echte Zugangsdaten gehören nie hierher',
                'Nach dem Neuladen beginnt der Ablauf von vorn',
            ]}
        />
    );
}
