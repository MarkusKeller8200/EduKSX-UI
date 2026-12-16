import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
// @ts-expect-error Server-Modul ohne Typen (gui-tester)
import { anmeldungEinstellungen, cookieLesen, hashErzeugen, passwortAendern, passwortPruefen, sitzungErstellen, sitzungPruefen, sperreErstellen, zugangPruefen } from '../gui-tester/lib/anmeldung.mjs';
// @ts-expect-error – ohne @types/node
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
// @ts-expect-error – ohne @types/node
import { tmpdir } from 'node:os';
// @ts-expect-error – ohne @types/node
import { join } from 'node:path';
import { PasswortAendernDialog } from '../site/src/passwort-aendern';
import { AuthLayout, LoginForm } from '../src';
import { expectAccessible } from './a11y';

describe('LoginForm (KONZEPT-BAUSTEINE §2.47)', () => {
    it('meldet an, zeigt Fehler allgemein, leert das Passwort und fokussiert es', async () => {
        const pruefen = vi.fn(async ({ passwort }: { benutzer: string; passwort: string }) => (passwort === 'richtig-passwort' ? undefined : 'Benutzername oder Passwort ist falsch.'));
        const { container } = render(
            <main>
                <AuthLayout title="Anmelden" description="Beispiel">
                    <LoginForm onSubmit={pruefen} />
                </AuthLayout>
            </main>,
        );
        const user = userEvent.setup();
        const knopf = screen.getByRole('button', { name: /Anmelden/ });
        expect(knopf).toBeDisabled();
        const benutzer = screen.getByRole('textbox', { name: /Benutzername/ });
        const passwort = container.querySelector<HTMLInputElement>('input[name="password"]')!;
        expect(benutzer).toHaveAttribute('autocomplete', 'username');
        expect(passwort).toHaveAttribute('autocomplete', 'current-password');
        expect(passwort).toHaveAttribute('type', 'password');
        await user.type(benutzer, ' muster ');
        await user.type(passwort, 'falsch');
        await user.click(screen.getByRole('button', { name: 'Passwort anzeigen' }));
        expect(passwort).toHaveAttribute('type', 'text');
        await user.click(knopf);
        expect(pruefen).toHaveBeenCalledWith({ benutzer: 'muster', passwort: 'falsch' });
        expect(await screen.findByText('Benutzername oder Passwort ist falsch.')).toBeInTheDocument();
        expect(passwort).toHaveValue('');
        await expectAccessible(container);
        await user.type(passwort, 'richtig-passwort{Enter}');
        expect(pruefen).toHaveBeenLastCalledWith({ benutzer: 'muster', passwort: 'richtig-passwort' });
    });
});

describe('Anmeldung auf dem Server (gui-tester/lib/anmeldung.mjs)', () => {
    const hash = hashErzeugen('beispiel-passwort-123');
    const e = anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: hash });

    it('Hash und Zugang', () => {
        expect(hash).toMatch(/^scrypt:16384:8:1:/);
        expect(passwortPruefen('beispiel-passwort-123', hash)).toBe(true);
        expect(passwortPruefen('beispiel-passwort-124', hash)).toBe(false);
        expect(zugangPruefen(e, 'Markus', 'beispiel-passwort-123')).toBe(true);
        expect(zugangPruefen(e, 'muster', 'beispiel-passwort-123')).toBe(false);
    });

    it('DEV ohne Hash startet nicht, lokal ist die Anmeldung aus', () => {
        expect(() => anmeldungEinstellungen('dev', {})).toThrow(/DEV_PASSWORT_HASH/);
        expect(anmeldungEinstellungen('local', {})).toBeNull();
        expect(() => anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: 'markus:$2y$05$x' })).toThrow(/Format/);
    });

    it('Sitzung: signiert, läuft ab, neues Passwort meldet ab', () => {
        const jetzt = Date.UTC(2026, 11, 7);
        const wert = sitzungErstellen(e, jetzt);
        expect(sitzungPruefen(e, wert, jetzt + 1000)).toBe('markus');
        expect(sitzungPruefen(e, wert, jetzt + 8 * 86_400_000)).toBeNull();
        expect(sitzungPruefen(e, wert.slice(0, -2) + 'xx', jetzt)).toBeNull();
        const anders = anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: hashErzeugen('anderes-passwort-1') });
        expect(sitzungPruefen(anders, wert, jetzt)).toBeNull();
        expect(cookieLesen(`a=1; eduksx_dev_sitzung=${wert}; b=2`)).toBe(wert);
    });

    it('Sperre nach 5 Fehlversuchen je Adresse', () => {
        const s = sperreErstellen();
        const t = 1_000_000;
        for (let i = 0; i < 5; i++) s.fehlschlag('1.2.3.4', t);
        expect(s.warten('1.2.3.4', t)).toBeGreaterThan(0);
        expect(s.warten('5.6.7.8', t)).toBe(0);
        expect(s.warten('1.2.3.4', t + 16 * 60_000)).toBe(0);
    });
});

describe('Passwort ändern (#219)', () => {
    const alt = 'altes-passwort-123';
    const datei = () => join(mkdtempSync(join(tmpdir(), 'pw-')), 'passwort-hash');

    it('prüft aktuelles und neues Passwort, speichert den Hash und meldet andere Sitzungen ab', () => {
        const d = datei();
        const e = anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: hashErzeugen(alt), DEV_PASSWORT_DATEI: d });
        expect(e.quelle).toBe('umgebung');
        const vorher = sitzungErstellen(e);
        expect(passwortAendern(e, { aktuell: 'falsch-falsch-1', neu: 'neues-passwort-456', wiederholung: 'neues-passwort-456' })).toMatchObject({ status: 401, fehlversuch: true });
        expect(passwortAendern(e, { aktuell: alt, neu: 'kurz', wiederholung: 'kurz' }).status).toBe(400);
        expect(passwortAendern(e, { aktuell: alt, neu: 'neues-passwort-456', wiederholung: 'neues-passwort-457' }).fehler).toMatch(/Wiederholung/);
        expect(passwortAendern(e, { aktuell: alt, neu: alt, wiederholung: alt }).fehler).toMatch(/unterscheiden/);
        const r = passwortAendern(e, { aktuell: alt, neu: 'neues-passwort-456', wiederholung: 'neues-passwort-456' });
        expect(r.fehler).toBeUndefined();
        expect(zugangPruefen(r.einstellungen, 'markus', 'neues-passwort-456')).toBe(true);
        expect(zugangPruefen(r.einstellungen, 'markus', alt)).toBe(false);
        expect(sitzungPruefen(r.einstellungen, vorher)).toBeNull();
        if (!navigator.userAgent.includes('win32')) expect(statSync(d).mode & 0o777).toBe(0o600);
        // Neustart (neues Ausrollen): die Datei gilt vor DEV_PASSWORT_HASH
        const neu = anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: hashErzeugen(alt), DEV_PASSWORT_DATEI: d });
        expect(neu.quelle).toBe('app');
        expect(neu.hash).toBe(readFileSync(d, 'utf8').trim());
        expect(zugangPruefen(neu, 'markus', 'neues-passwort-456')).toBe(true);
    });

    it('ohne Datei-Pfad nicht möglich', () => {
        const e = anmeldungEinstellungen('dev', { DEV_PASSWORT_HASH: hashErzeugen(alt) });
        expect(passwortAendern(e, { aktuell: alt, neu: 'neues-passwort-456', wiederholung: 'neues-passwort-456' }).status).toBe(400);
    });

    it('Dialog: prüft Länge und Wiederholung, zeigt Fehler und Erfolg', async () => {
        const senden = vi.fn(async ({ aktuell }: { aktuell: string }) => (aktuell === alt ? undefined : 'Das aktuelle Passwort ist falsch.'));
        render(<PasswortAendernDialog open onOpenChange={() => undefined} benutzer="markus" senden={senden} />);
        const user = userEvent.setup();
        const knopf = screen.getByRole('button', { name: 'Passwort ändern' });
        expect(knopf).toBeDisabled();
        await user.type(screen.getByLabelText(/^Aktuelles Passwort/), 'falsch-falsch-1');
        await user.type(screen.getByLabelText(/^Neues Passwort\s*\*?$/), 'kurz');
        expect(screen.getByText('Noch 8 Zeichen.')).toBeInTheDocument();
        await user.type(screen.getByLabelText(/^Neues Passwort\s*\*?$/), '-lang-genug');
        await user.type(screen.getByLabelText(/wiederholen/), 'anders');
        expect(screen.getByText('Stimmt nicht mit dem neuen Passwort überein.')).toBeInTheDocument();
        expect(knopf).toBeDisabled();
        await user.clear(screen.getByLabelText(/wiederholen/));
        await user.type(screen.getByLabelText(/wiederholen/), 'kurz-lang-genug');
        await user.click(knopf);
        expect(await screen.findByText('Das aktuelle Passwort ist falsch.')).toBeInTheDocument();
        await user.clear(screen.getByLabelText(/^Aktuelles Passwort/));
        await user.type(screen.getByLabelText(/^Aktuelles Passwort/), alt);
        await user.click(screen.getByRole('button', { name: 'Passwort ändern' }));
        expect(await screen.findByText(/Passwort geändert/)).toBeInTheDocument();
        expect(senden).toHaveBeenLastCalledWith({ aktuell: alt, neu: 'kurz-lang-genug', wiederholung: 'kurz-lang-genug' });
    });
});
