import { AuthLayout, LoginForm, OneTimeCodeForm, type LoginProvider, type LoginValues, type OneTimeCodeValues } from '../../../../src/components/auth';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Anmeldung» (KONZEPT-BAUSTEINE §2.47). Beispiel mit erfundenen Zugangsdaten: richtig ist nur «muster» / «beispiel-passwort». */

async function pruefen({ benutzer, passwort }: LoginValues): Promise<string | void> {
    await new Promise((r) => setTimeout(r, 600));
    if (benutzer.toLowerCase() === 'muster' && passwort === 'beispiel-passwort') return;
    return 'Benutzername oder Passwort ist falsch.';
}

const ANBIETER: LoginProvider[] = ['ident', 'microsoft', 'google', 'edulog'].map((id) => ({ id, href: '#/anmeldung' }));

async function codePruefen({ code, method }: OneTimeCodeValues): Promise<string | void> {
    await new Promise((r) => setTimeout(r, 600));
    if (method === 'totp' ? code === '123456' : code === 'BEISPIEL') return;
    return 'Der Code stimmt nicht oder ist abgelaufen.';
}

const passkey = async () => {
    await new Promise((r) => setTimeout(r, 600));
    return 'Nur Beispiel: Den Passkey startet das Modul.';
};

export function AnmeldungSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                <Example label="Alle Wege" className="p-0">
                    <AuthLayout className="min-h-0 rounded-lg py-10" title="Anmelden" description="Beispiel: «muster» und «beispiel-passwort»." suffix="Planner" footer="Nur Beispiel – es wird nichts gesendet.">
                        <LoginForm identifier="both" onSubmit={pruefen} onPasskey={passkey} providers={ANBIETER} forgotHref="#/anmeldung" registerHref="#/anmeldung" />
                    </AuthLayout>
                </Example>
                <Example label="Schritt 2 mit Einmalcode" className="p-0">
                    <AuthLayout className="min-h-0 rounded-lg py-10" title="Code eingeben" description="Beispiel: Einmalcode 123456, Wiederherstellungscode BEISPIEL." suffix="Planner">
                        <OneTimeCodeForm onSubmit={codePruefen} account="muster@schule.example" onChangeAccount={() => undefined} onPasskey={passkey} />
                    </AuthLayout>
                </Example>
                <Example label="Nur Passkey und Schulkonto" className="p-0">
                    <AuthLayout className="min-h-0 rounded-lg py-10" title="Anmelden" suffix="Planner">
                        <LoginForm password={false} onPasskey={passkey} providers={[{ id: 'ident', label: 'Mit Schulkonto anmelden', href: '#/anmeldung' }]} />
                    </AuthLayout>
                </Example>
                <Example label="Anmeldeseite" className="p-0">
                    <AuthLayout
                        className="min-h-0 rounded-lg py-10"
                        title="Anmelden"
                        description="Beispiel mit erfundenen Daten: Benutzer «muster», Passwort «beispiel-passwort»."
                        suffix="Planner"
                        footer="Nur Beispiel – es wird nichts gesendet."
                    >
                        <LoginForm onSubmit={pruefen} />
                    </AuthLayout>
                </Example>
                </div>
            }
            code={`
import { AuthLayout, LoginForm } from '@eduksx/ui';
import { OneTimeCodeForm } from '@eduksx/ui/experimental';

<main>
  <AuthLayout title="Anmelden" description="EduKSX-Planner – Jahresplanung" suffix="Planner">
    <LoginForm onSubmit={async ({ benutzer, passwort }) => {
      const r = await fetch('/api/anmelden', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ benutzer, passwort }) });
      if (!r.ok) return (await r.json()).fehler;   // Meldung anzeigen
      location.replace('/');
    }}
    identifier="both"
    onPasskey={mitPasskey}                                  // WebAuthn im Modul
    providers={[{ id: 'ident', href: '/anmelden/ident' }]}  // nur eingeschaltete
    forgotHref="/passwort-vergessen" />
  </AuthLayout>
</main>

// Schritt 2, nachdem der Server das Passwort geprüft hat
<OneTimeCodeForm account={konto} onSubmit={codePruefen} onChangeAccount={abbrechen} />
`}
            pruefen={[
                'Falsches Passwort: allgemeine Meldung oben, Passwort leer, Fokus im Passwortfeld',
                'Knopf «Anmelden» gesperrt, solange ein Feld leer ist; während der Prüfung «Lädt»',
                'Auge zeigt und verbirgt das Passwort; Hinweis bei aktiver Feststelltaste',
                'Passwort-Manager schlägt Zugangsdaten vor (autocomplete)',
                'Nur übergebene Anbieter erscheinen, jeder als Link',
                'Schritt 2: Einmalcode eingeben, zum Wiederherstellungscode wechseln und zurück',
                'Nur mit Tastatur: Tab durch die Felder, Enter meldet an',
            ]}
        />
    );
}
