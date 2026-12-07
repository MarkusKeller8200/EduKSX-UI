import { AuthLayout, LoginForm, type LoginValues } from '../../../../src/components/auth';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Seite «Anmeldung» (KONZEPT-BAUSTEINE §2.47). Beispiel mit erfundenen Zugangsdaten: richtig ist nur «muster» / «beispiel-passwort». */

async function pruefen({ benutzer, passwort }: LoginValues): Promise<string | void> {
    await new Promise((r) => setTimeout(r, 600));
    if (benutzer.toLowerCase() === 'muster' && passwort === 'beispiel-passwort') return;
    return 'Benutzername oder Passwort ist falsch.';
}

export function AnmeldungSeite() {
    return (
        <BausteinSeite
            beispiele={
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
            }
            code={`
import { AuthLayout, LoginForm } from '@eduksx/ui';

<main>
  <AuthLayout title="Anmelden" description="EduKSX-Planner – Jahresplanung" suffix="Planner">
    <LoginForm onSubmit={async ({ benutzer, passwort }) => {
      const r = await fetch('/api/anmelden', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ benutzer, passwort }) });
      if (!r.ok) return (await r.json()).fehler;   // Meldung anzeigen
      location.replace('/');
    }} />
  </AuthLayout>
</main>
`}
            pruefen={[
                'Falsches Passwort: allgemeine Meldung oben, Passwort leer, Fokus im Passwortfeld',
                'Knopf «Anmelden» gesperrt, solange ein Feld leer ist; während der Prüfung «Lädt»',
                'Auge zeigt und verbirgt das Passwort; Hinweis bei aktiver Feststelltaste',
                'Passwort-Manager schlägt Zugangsdaten vor (autocomplete)',
                'Nur mit Tastatur: Tab durch die Felder, Enter meldet an',
            ]}
        />
    );
}
