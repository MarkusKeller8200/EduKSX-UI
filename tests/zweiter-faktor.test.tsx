import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Field, LoginForm } from '../src';
import { OneTimeCodeForm, OneTimeCodeInput, TwoFactorSetup } from '../src/experimental';
import { qrMatrix } from '../src/lib/qr';
import { expectAccessible } from './a11y';

const SCHLUESSEL = 'JBSWY3DPEHPK3PXP';
const ADRESSE = `otpauth://totp/Beispiel:muster@schule.example?secret=${SCHLUESSEL}&issuer=Beispiel`;
const CODES = ['AAAA-1111', 'BBBB-2222'];

beforeEach(() => vi.stubGlobal('PublicKeyCredential', class {}));
afterEach(() => vi.unstubAllGlobals());

describe('Einmalcode (#374, KONZEPT-BAUSTEINE §2.80)', () => {
    function Probe() {
        const [code, setCode] = useState('');
        return (
            <Field label="Einmalcode">
                <OneTimeCodeInput value={code} onValueChange={setCode} />
            </Field>
        );
    }
    it('ein Feld, nur Ziffern, Einfügen mit Leerzeichen', async () => {
        const { container } = render(<Probe />);
        const user = userEvent.setup();
        const feld = screen.getByRole('textbox', { name: 'Einmalcode' });
        expect(feld).toHaveAttribute('autocomplete', 'one-time-code');
        await user.type(feld, '1a2');
        expect(feld).toHaveValue('12');
        await user.clear(feld);
        await user.click(feld);
        await user.paste('123 4567');
        expect(feld).toHaveValue('123456');
        await expectAccessible(container);
    });
});

describe('Anmeldung mit Passkey und Anbietern (#374, §2.47)', () => {
    it('zeigt nur, was übergeben ist', () => {
        const { rerender } = render(<LoginForm onSubmit={() => undefined} />);
        expect(screen.queryByRole('button', { name: /Passkey/ })).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.queryByText('oder')).toBeNull();
        rerender(<LoginForm identifier="both" onSubmit={() => undefined} onPasskey={() => undefined} providers={[{ id: 'google', href: '/g' }, { id: 'kanton', label: 'Mit Kantonskonto anmelden', href: '/k' }]} />);
        expect(screen.getByRole('textbox', { name: /Benutzername oder E-Mail/ })).toHaveAttribute('autocomplete', 'username webauthn');
        expect(screen.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
            ['Mit Google anmelden', '/g'],
            ['Mit Kantonskonto anmelden', '/k'],
        ]);
        expect(screen.getByRole('link', { name: 'Mit Google anmelden' }).querySelector('img')).toHaveAttribute('alt', '');
        expect(screen.getByRole('link', { name: 'Mit Kantonskonto anmelden' }).querySelector('img, svg')).toBeNull();
    });

    it('abgebrochener Passkey: deutscher Satz statt Browsermeldung', async () => {
        const { container } = render(<LoginForm password={false} onPasskey={() => Promise.reject(new DOMException('The operation timed out', 'NotAllowedError'))} />);
        expect(screen.queryByRole('textbox')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Mit Passkey anmelden' }));
        expect(await screen.findByText(/abgebrochen oder ist nicht möglich/)).toBeInTheDocument();
        expect(screen.queryByText(/timed out/)).toBeNull();
        await expectAccessible(container);
    });

    it('Browser ohne Passkeys: Hinweis, wenn es der einzige Weg ist', () => {
        vi.unstubAllGlobals();
        render(<LoginForm password={false} onPasskey={() => undefined} />);
        expect(screen.queryByRole('button', { name: /Passkey/ })).toBeNull();
        expect(screen.getByText(/unterstützt keine Passkeys/)).toBeInTheDocument();
    });

    it('Schritt 2: falscher Code leert das Feld, Wechsel zum Wiederherstellungscode', async () => {
        const senden = vi.fn(async ({ method }: { code: string; method: string }) => (method === 'totp' ? 'Der Code stimmt nicht.' : undefined));
        const { container } = render(<OneTimeCodeForm account="muster@schule.example" onSubmit={senden} />);
        const user = userEvent.setup();
        await user.type(screen.getByRole('textbox', { name: /Einmalcode/ }), '111111{Enter}');
        expect(await screen.findByText('Der Code stimmt nicht.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: /Einmalcode/ })).toHaveValue('');
        await user.click(screen.getByRole('button', { name: 'Wiederherstellungscode verwenden' }));
        expect(screen.queryByText('Der Code stimmt nicht.')).toBeNull();
        const feld = screen.getByRole('textbox', { name: /Wiederherstellungscode/ });
        await waitFor(() => expect(feld).toHaveFocus());
        await user.type(feld, ' AAAA-1111 {Enter}');
        expect(senden).toHaveBeenLastCalledWith({ code: 'AAAA-1111', method: 'recovery' });
        await expectAccessible(container);
    });
});

describe('Zweiten Faktor einrichten (#374, §2.81)', () => {
    const aufbauen = (mehr = {}) => {
        const user = userEvent.setup();
        const kopieren = vi.spyOn(navigator.clipboard, 'writeText');
        const onDone = vi.fn();
        const onConfirm = vi.fn(async (code: string) => (code === '123456' ? { codes: CODES } : { error: 'Der Code stimmt nicht.' }));
        const r = render(<TwoFactorSetup uri={ADRESSE} secret={SCHLUESSEL} onConfirm={onConfirm} onDone={onDone} {...mehr} />);
        return { user, kopieren, onDone, onConfirm, ...r };
    };

    it('QR-Code, Schlüssel, Tresor, Bestätigung und Codes', async () => {
        const { user, kopieren, onDone, container } = aufbauen();
        expect(screen.getByRole('img', { name: /QR-Code/ })).toBeInTheDocument();
        expect(screen.getByText('JBSW Y3DP EHPK 3PXP')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Im Tresor öffnen' })).toHaveAttribute('href', ADRESSE);
        await user.click(screen.getByRole('button', { name: 'Schlüssel kopieren' }));
        expect(kopieren).toHaveBeenLastCalledWith(SCHLUESSEL);
        await expectAccessible(container);
        const feld = screen.getByRole('textbox', { name: /Einmalcode/ });
        await user.type(feld, '000000{Enter}');
        expect(await screen.findByText('Der Code stimmt nicht.')).toBeInTheDocument();
        expect(feld).toHaveValue('');
        await user.type(feld, '123456{Enter}');
        expect(await screen.findByRole('heading', { name: 'Wiederherstellungscodes speichern' })).toHaveFocus();
        expect(screen.queryByText('JBSW Y3DP EHPK 3PXP')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Alle Codes kopieren' }));
        expect(kopieren).toHaveBeenLastCalledWith('AAAA-1111\nBBBB-2222');
        expect(screen.getByRole('button', { name: 'Fertig' })).toBeDisabled();
        await user.click(screen.getByRole('checkbox'));
        await user.click(screen.getByRole('button', { name: 'Fertig' }));
        expect(onDone).toHaveBeenCalledOnce();
        await expectAccessible(container);
    });

    it('meldet «Kopiert» nicht, wenn das Kopieren scheitert', async () => {
        const { user, kopieren } = aufbauen();
        kopieren.mockRejectedValue(new Error('gesperrt'));
        await user.click(screen.getByRole('button', { name: 'Schlüssel kopieren' }));
        expect(await screen.findByText(/Kopieren ist nicht möglich/)).toBeInTheDocument();
        expect(screen.queryByText('Kopiert')).toBeNull();
    });

    it('Passkey: Hinweis zu geteilten Geräten vor dem Knopf, am Knopf angesagt (#510, PP4)', async () => {
        const { container } = aufbauen({ onPasskey: async () => ({}) });
        const knopf = screen.getByRole('button', { name: 'Passkey einrichten' });
        const hinweis = screen.getByText(/mehrere Personen nutzen/);
        expect(hinweis.compareDocumentPosition(knopf) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(knopf).toHaveAccessibleDescription(/eigene Telefon oder einen Sicherheitsschlüssel/);
        await expectAccessible(container);
    });

    it('ohne Passkey kein Hinweis zu geteilten Geräten (#510)', () => {
        aufbauen();
        expect(screen.queryByText(/mehrere Personen nutzen/)).toBeNull();
    });

    it('Passkey: ohne neue Codes direkt fertig; fremde Adressen werden nicht verlinkt', async () => {
        const { user, onDone } = aufbauen({ uri: 'https://boese.example/', onPasskey: async () => ({}) });
        expect(screen.queryByRole('link')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Passkey einrichten' }));
        await waitFor(() => expect(onDone).toHaveBeenCalledOnce());
    });
});

describe('QR-Code (src/lib/qr.ts)', () => {
    // Prüfwert einmal mit einem fremden Leser (jsQR) gegengelesen, alle 40 Versionen
    it('erzeugt eine gültige, stabile Matrix', () => {
        const m = qrMatrix(ADRESSE);
        expect((m.length - 17) % 4).toBe(0);
        const muster = m.slice(0, 7).map((z) => z.slice(0, 7).map((d) => (d ? '#' : '.')).join(''));
        expect(muster).toEqual(['#######', '#.....#', '#.###.#', '#.###.#', '#.###.#', '#.....#', '#######']);
        expect(m.map((z) => z.map((d) => (d ? 1 : 0)).join('')).join('')).toMatchSnapshot();
    });
    it('zu langer Text wirft', () => {
        expect(() => qrMatrix('x'.repeat(2331))).not.toThrow();
        expect(() => qrMatrix('x'.repeat(2332))).toThrow(RangeError);
    });
});
