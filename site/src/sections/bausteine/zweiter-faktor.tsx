import { useState } from 'react';
import { Alert } from '../../../../src/components/alert';
import { AuthLayout } from '../../../../src/components/auth';
import { Button } from '../../../../src/components/button';
import { Field } from '../../../../src/components/field';
import { OneTimeCodeInput } from '../../../../src/components/one-time-code';
import { RecoveryCodes, TwoFactorSetup, type TwoFactorResult } from '../../../../src/components/two-factor';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seiten «Einmalcode» (KONZEPT-BAUSTEINE §2.80) und «Zweiten Faktor einrichten» (§2.81). Schlüssel und Codes sind erfunden. */

export const BEISPIEL_CODE = '123456';
const SCHLUESSEL = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const ADRESSE = `otpauth://totp/EduKSX%20Beispiel:muster@schule.example?secret=${SCHLUESSEL}&issuer=EduKSX%20Beispiel&algorithm=SHA1&digits=6&period=30`;
const CODES = ['7KQM-4XRT', 'B9WD-2HNP', 'M3VC-8JLS', 'T6YF-5GZA', 'R2NX-9PKD', 'H8LB-3WQE', 'C5SJ-7TMV', 'Z4GP-6FYR'];

const warten = () => new Promise((r) => setTimeout(r, 600));

async function bestaetigen(code: string): Promise<TwoFactorResult> {
    await warten();
    return code === BEISPIEL_CODE ? { codes: CODES } : { error: 'Der Code stimmt nicht oder ist abgelaufen. Bitte den nächsten Code eingeben.' };
}

async function passkey(): Promise<TwoFactorResult> {
    await warten();
    return { codes: CODES };
}

function Einrichten() {
    const [fertig, setFertig] = useState(false);
    if (fertig) {
        return (
            <div className="grid gap-4">
                <Alert variant="success" announce>
                    Zweiter Faktor eingerichtet.
                </Alert>
                <Button variant="outline" onClick={() => setFertig(false)}>
                    Beispiel neu starten
                </Button>
            </div>
        );
    }
    return <TwoFactorSetup uri={ADRESSE} secret={SCHLUESSEL} onConfirm={bestaetigen} onPasskey={passkey} onDone={() => setFertig(true)} />;
}

function Codes() {
    const [fertig, setFertig] = useState(false);
    return fertig ? (
        <Button variant="outline" onClick={() => setFertig(false)}>
            Codes nochmals zeigen
        </Button>
    ) : (
        <RecoveryCodes codes={CODES} onDone={() => setFertig(true)} className="max-w-sm" />
    );
}

export function ZweiterFaktorSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Zweiten Faktor einrichten" className="p-0">
                        <AuthLayout className="min-h-0 rounded-lg py-10" title="Zweiter Faktor" description="Beispiel mit erfundenem Schlüssel: Der Code zur Bestätigung ist 123456." footer="Nur Beispiel – es wird nichts gesendet.">
                            <Einrichten />
                        </AuthLayout>
                    </Example>
                    <Example label="Wiederherstellungscodes">
                        <Codes />
                    </Example>
                </div>
            }
            code={`
import { TwoFactorSetup } from '@eduksx/ui/experimental';

// uri und schluessel kommen vom Server; er prüft den Code und gibt die Wiederherstellungscodes einmal zurück
<TwoFactorSetup
  uri={uri}
  secret={schluessel}
  onConfirm={async (code) => {
    const r = await senden('/konto/zwei-faktor', { code });
    return r.ok ? { codes: r.codes } : { error: r.fehler };
  }}
  onPasskey={passkeyEinrichten}   // weglassen, wenn das Modul keine Passkeys anbietet
  onDone={() => location.assign('/konto')}
/>
`}
            pruefen={[
                'Vor «Passkey einrichten» steht der Hinweis zu geteilten Geräten mit eigenem Telefon und Sicherheitsschlüssel; das Vorleseprogramm liest ihn auch am Knopf vor',
                'QR-Code lässt sich mit der Authenticator-App oder dem Passwort-Tresor scannen, auch dunkel',
                '«Schlüssel kopieren» legt den Schlüssel ohne Leerzeichen in die Zwischenablage',
                'Falscher Code: Meldung am Feld, Feld leer, Fokus im Feld',
                'Code 123456: Wiederherstellungscodes erscheinen, «Alle Codes kopieren» kopiert alle, je Zeile einen',
                '«Fertig» ist gesperrt, bis das Speichern bestätigt ist',
            ]}
        />
    );
}

function Feld({ start = '', fehler, gesperrt }: { start?: string; fehler?: string; gesperrt?: boolean }) {
    const [code, setCode] = useState(start);
    return (
        <Field label="Einmalcode" hint="Sechs Ziffern aus der Authenticator-App oder dem Passwort-Tresor." error={fehler} disabled={gesperrt} required>
            <OneTimeCodeInput value={code} onValueChange={setCode} />
        </Field>
    );
}

export function EinmalcodeSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="grid gap-4 lg:grid-cols-2">
                    <Example label="Leer">
                        <Feld />
                    </Example>
                    <Example label="Teilweise ausgefüllt">
                        <Feld start="123" />
                    </Example>
                    <Example label="Fehler">
                        <Feld start="123456" fehler="Der Code stimmt nicht oder ist abgelaufen." />
                    </Example>
                    <Example label="Gesperrt">
                        <Feld start="123456" gesperrt />
                    </Example>
                </div>
            }
            code={`
import { Field } from '@eduksx/ui';
import { OneTimeCodeInput } from '@eduksx/ui/experimental';

<Field label="Einmalcode" required error={fehler}>
  <OneTimeCodeInput value={code} onValueChange={setCode} />
</Field>
`}
            pruefen={[
                'Ziffern füllen die Kästchen der Reihe nach, Buchstaben werden ignoriert',
                '«123 456» einfügen füllt alle sechs Stellen',
                'Rücktaste löscht die letzte Ziffer',
                'Auf dem Handy erscheint die Zifferntastatur',
            ]}
        />
    );
}
