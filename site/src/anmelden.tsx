import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthLayout, LoginForm, type LoginValues } from '../../src/components/auth';
import { BrandWordmark } from '../../src/components/brand-wordmark';
import './styles.css';

/* Anmeldeseite der App auf DEV (statt Basic Auth). Der Server (gui-tester/server.mjs) prüft und setzt die Sitzung. */

const weiter = new URLSearchParams(location.search).get('weiter') ?? '/';

async function anmelden({ benutzer, passwort }: LoginValues): Promise<string | void> {
    let antwort: Response;
    try {
        antwort = await fetch('./api/anmelden', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ benutzer, passwort, weiter }) });
    } catch {
        return 'Server nicht erreichbar. Bitte später nochmals versuchen.';
    }
    const daten = (await antwort.json().catch(() => ({}))) as { fehler?: string; weiter?: string };
    if (!antwort.ok) return daten.fehler ?? (antwort.status === 404 ? 'Anmeldung gibt es nur auf dem DEV-Server.' : 'Anmeldung nicht möglich.');
    location.replace((daten.weiter ?? '/') + location.hash);
}

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <main>
        <AuthLayout
            title="Anmelden"
            description="EduKSX-UI auf dem DEV-Server: Testseite, GUI-Tester und GUI-Prototypen."
            suffix="UI"
            footer={
                <>
                    Nur Entwicklung, erfundene Daten. · Developed by <BrandWordmark brand="developer" />
                </>
            }
        >
            <LoginForm onSubmit={anmelden} />
        </AuthLayout>
        </main>
    </StrictMode>,
);
