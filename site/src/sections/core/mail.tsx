import { useMemo, useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { Button } from '../../../../src/components/button';
import { Dialog } from '../../../../src/components/dialog';
import { Checkbox, Field, Input } from '../../../../src/components/field';
import { MailConnections } from '../../../../src/components/mail-connections';
import { createCoreMailClient, type MicrosoftSignInResult } from '../../../../src/lib/core-mail';
import { useLokal } from '../../lokal';
import { Code, Example } from '../../ui';
import { BausteinSeite } from '../bausteine/vorlage';
import { createDemoMailClient } from './mail-demo';
import { Verbindlichkeit } from './verbindlichkeit';

type Quelle = 'beispiel' | 'core';
const CORE_PFAD = '/core/admin/mail-connections';

/** Quelle wählen: Beispieldaten im Browser oder Testhost von EduKSX-Core (lokal, Core #108). */
function Quellenwahl({ quelle, setQuelle }: { quelle: Quelle; setQuelle: (q: Quelle) => void }) {
    return (
        <fieldset className="flex flex-wrap gap-4 text-sm">
            <legend className="mb-2 font-medium">Daten</legend>
            {(
                [
                    ['beispiel', 'Beispieldaten (nur im Browser)'],
                    ['core', 'Core-Testhost (lokal)'],
                ] as const
            ).map(([wert, text]) => (
                <label key={wert} className="inline-flex min-h-6 items-center gap-2">
                    <input type="radio" name="mail-quelle" value={wert} checked={quelle === wert} onChange={() => setQuelle(wert)} className="size-4 accent-primary-mark" />
                    {text}
                </label>
            ))}
        </fieldset>
    );
}

const ERGEBNISSE: [MicrosoftSignInResult, string][] = [
    ['connected', 'Angemeldet'],
    ['admin_consent_required', 'Admin muss zustimmen'],
    ['wrong_account', 'Anderes Konto'],
    ['denied', 'Abgebrochen'],
    ['expired', 'Zu lange gedauert'],
    ['unavailable', 'Microsoft nicht erreichbar'],
    ['failed', 'Gescheitert'],
];

/** Nachgestellte Seite von Microsoft (#522): Ergebnis wählen, zurück geht es wie bei Core über die Adresse. */
function Nachgestellt({ url, onResult, onClose }: { url: string; onResult: (id: string, r: MicrosoftSignInResult) => void; onClose: () => void }) {
    const p = new URL(url).searchParams;
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()} title="Nachgestellt: Seite von Microsoft"
            description={`Hier meldet sich sonst ${p.get('admin_consent') === 'true' ? 'zuerst der Admin und dann ' : ''}das Versandkonto an. Ergebnis wählen:`}>
            <div className="flex flex-wrap gap-2">
                {ERGEBNISSE.map(([r, text]) => (
                    <Button key={r} variant={r === 'connected' ? 'default' : 'outline'} onClick={() => onResult(p.get('connection') ?? '', r)}>{text}</Button>
                ))}
            </div>
        </Dialog>
    );
}

export function CoreMailSeite() {
    const lokal = useLokal();
    const [quelle, setQuelle] = useState<Quelle>('beispiel');
    const [pfad, setPfad] = useState(CORE_PFAD);
    const [schluessel, setSchluessel] = useState(0);
    const [betriebsApp, setBetriebsApp] = useState(false);
    const [microsoft, setMicrosoft] = useState<string | null>(null);
    const [rueckkehr, setRueckkehr] = useState(0);
    const demo = useMemo(() => createDemoMailClient(undefined, { sharedApp: betriebsApp }), [betriebsApp, quelle, schluessel]);
    const client = useMemo(() => (quelle === 'core' ? createCoreMailClient(pfad) : demo), [quelle, pfad, demo]);

    function zurueck(id: string, result: MicrosoftSignInResult) {
        demo.finishSignIn(id, result);
        const url = new URL(window.location.href);
        url.searchParams.set('mail_sign_in', result);
        url.searchParams.set('connection', id);
        window.history.replaceState(window.history.state, '', url);
        setMicrosoft(null);
        setRueckkehr((n) => n + 1);   // wie ein Neuladen: der Baustein liest das Ergebnis aus der Adresse
    }

    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Verbindlichkeit art="freiwillig" />
                    <div className="grid max-w-2xl gap-3">
                        <Quellenwahl quelle={quelle} setQuelle={(q) => { setQuelle(q); setSchluessel((s) => s + 1); }} />
                        {quelle === 'beispiel' && (
                            <Checkbox label="Der Betrieb stellt die App-Registrierung für Microsoft 365" checked={betriebsApp} onChange={(e) => setBetriebsApp(e.target.checked)} />
                        )}
                        {quelle === 'core' && (
                            <>
                                <Alert variant="info" title="Echte Endpunkte von EduKSX-Core">
                                    In EduKSX-Core <Code>bash tests/dienste/testplattform.sh ui</Code> starten (Windows:{' '}
                                    <Code>tests\dienste\testplattform.ps1 ui</Code>), hier <Code>./start.sh</Code> bzw. <Code>.\start.ps1</Code>.
                                    Testmails erscheinen in Mailpit unter <a className="text-link underline" href="http://localhost:8025" target="_blank" rel="noreferrer">localhost:8025</a>.
                                    {lokal?.core ? <> Weiterleitung aktiv: <Code>/core/</Code> → <Code>{lokal.core}</Code>.</> : null}
                                </Alert>
                                <Field label="Adresse der Endpunkte" hint="Über die Weiterleitung des lokalen Servers bzw. von «npm run site».">
                                    <Input value={pfad} onChange={(e) => setPfad(e.target.value)} onBlur={() => setSchluessel((s) => s + 1)} />
                                </Field>
                            </>
                        )}
                    </div>
                    <Example label={quelle === 'core' ? 'MailConnections gegen Core-Testhost' : 'MailConnections mit Beispieldaten'}>
                        <MailConnections key={`${quelle}-${schluessel}-${betriebsApp}-${rueckkehr}`} client={client} testRecipient="test@schule.example" navigate={quelle === 'beispiel' ? setMicrosoft : undefined} />
                    </Example>
                    {microsoft && <Nachgestellt url={microsoft} onResult={zurueck} onClose={() => { setMicrosoft(null); setRueckkehr((n) => n + 1); }} />}
                </div>
            }
            code={`
import { MailConnections } from '@eduksx/ui';
import { createCoreMailClient } from '@eduksx/ui/core';

// Endpunkte von EduKSX-Core (config eduksx.mail.routes = true, path, middleware mit Recht)
const client = createCoreMailClient('/admin/mail-connections');

<MailConnections client={client} testRecipient={user.email} />

// Modul versendet ohne eigene Verbindung über die Server-Einstellung (MAIL_*); abhängige Felder nachladen
<MailConnections client={client} fallback="server" onChange={(overview) => reloadSettings(overview)} />

// «Mit Microsoft anmelden»: nichts weiter nötig, das Ergebnis liest der Baustein aus der Adresse.
// Im Modul eduksx.mail.microsoft_return_path auf diese Seite setzen (ab Core 0.22)
`}
            pruefen={[
                'Verbindung anlegen, ändern, zum Standard machen, aus- und einschalten, löschen (Rückfrage)',
                'Vorlage füllt Anbieter, Server, Port und Verschlüsselung',
                'Anleitungen für Microsoft 365 und Infomaniak: unter der Tabelle und im Formular je nach Anbieter, Befehle lassen sich kopieren',
                'Fehler erscheinen am Feld (z. B. leerer Absender), die Meldung oben nennt den Grund',
                'Zugangsdaten nie im Klartext: nur «Gesetzt. Leer lassen = behalten.»',
                'Testmail: Erfolg setzt «geprüft»; mit Core-Testhost kommt sie in Mailpit an',
                'Beispieldaten: Server mit «unerreichbar» im Namen zeigt den Fehler der Testmail',
                'Microsoft 365: «Zugriff bei Microsoft» wechselt zwischen App mit Client-Secret und Versandkonto, Felder und Anleitung passen sich an',
                '«Mit Microsoft anmelden»: nachgestellte Seite, jedes Ergebnis gibt eine Meldung; «Admin muss zustimmen» bietet die Zustimmung gleich an',
                'Angemeldetes Versandkonto steht in der Tabelle, «Trennen» fragt nach; eine Änderung des Absenders verlangt eine neue Anmeldung',
                'Ohne Standard-Verbindung: Text je nach `fallback` («keine E-Mails» bzw. «über die Einstellung des Servers»)',
            ]}
        />
    );
}
