import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { LoginForm, Table, TableBody, TableCell, TableRow } from '../src';
import { createPasskey, MorePages, OperatorDetails, PasskeyList, passkeyFailureText, signInWithPasskey, StepUpDialog, TwoFactorSetup, WideContent, type PasskeyActionResult, type PasskeyEntry } from '../src/experimental';
import { CodeBlock } from '../src/components/code-block';
import { expectAccessible } from './a11y';

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.cookie = 'XSRF-TOKEN=; max-age=0';
});

describe('Angaben zur Betreiberin (#497)', () => {
    const alle = { name: 'Schule Musterwil', address: 'Schulstrasse 1\n8000 Musterwil', contact: 'info@schule.example', privacyContact: ['Stelle', 'https://schule.example/datenschutz'] };
    it('zeigt alle Angaben, E-Mail und Webadresse als Link, keine Warnung', async () => {
        const { container } = render(<OperatorDetails operator={alle} />);
        expect(screen.getAllByRole('definition')).toHaveLength(4);
        expect(screen.getByRole('link', { name: 'info@schule.example' })).toHaveAttribute('href', 'mailto:info@schule.example');
        expect(screen.getByRole('link', { name: /datenschutz/ })).toHaveAttribute('href', 'https://schule.example/datenschutz');
        expect(screen.getByText('8000 Musterwil')).toBeInTheDocument();
        expect(screen.queryByText('Angaben fehlen')).toBeNull();
        await expectAccessible(container);
    });
    it('nennt fehlende und leere Angaben beim Namen, nur für die verlangten Felder', () => {
        const { rerender } = render(<OperatorDetails operator={{ ...alle, address: [' '], contact: null }} missingHint="Unter Einstellungen" />);
        expect(screen.getByText('Noch nicht erfasst: Anschrift, Kontakt.')).toBeInTheDocument();
        expect(screen.getByText('Unter Einstellungen')).toBeInTheDocument();
        rerender(<OperatorDetails operator={{}} fields={['name']} labels={{ name: 'Schule' }} />);
        expect(screen.getByText('Noch nicht erfasst: Schule.')).toBeInTheDocument();
        expect(document.querySelector('dl')).toBeNull();
    });
    it('hängt keine Mail-Parameter an und verlinkt kein javascript:', () => {
        render(<OperatorDetails operator={{ name: 'javascript:alert(1)', contact: 'a?bcc=x@schule.example' }} />);
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(screen.getByRole('link')).toHaveAttribute('href', 'mailto:a%3Fbcc%3Dx@schule.example');
    });
});

describe('Breite Inhalte (#501)', () => {
    let breite = 0;
    let melden: (() => void)[] = [];
    beforeEach(() => {
        melden = [];
        vi.stubGlobal('ResizeObserver', class {
            constructor(cb: () => void) { melden.push(cb); }
            observe() {}
            disconnect() {}
        });
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
        vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => breite);
    });
    const tabelle = (label?: string) => (
        <Table scrollLabel={label}>
            <TableBody>
                <TableRow>
                    <TableCell>A</TableCell>
                </TableRow>
            </TableBody>
        </Table>
    );
    it('schmale Tabelle ist nicht in der Tabulatorfolge, nach dem Verkleinern schon', () => {
        breite = 300;
        render(tabelle('Begriffe'));
        expect(screen.queryByRole('region')).toBeNull();
        breite = 600;
        act(() => melden.forEach((m) => m()));
        expect(screen.getByRole('region', { name: 'Begriffe' })).toHaveAttribute('tabindex', '0');
        breite = 300;
        act(() => melden.forEach((m) => m()));
        expect(screen.queryByRole('region')).toBeNull();
    });
    it('Vorgabename ohne scrollLabel, auch für andere Inhalte und Codeblöcke', () => {
        breite = 600;
        render(
            <>
                {tabelle()}
                <WideContent>x</WideContent>
                <CodeBlock code="a" title="Beispiel" />
            </>,
        );
        for (const name of ['Tabelle, seitlich verschiebbar', 'Breiter Inhalt, seitlich verschiebbar', 'Beispiel, seitlich verschiebbar']) expect(screen.getByRole('group', { name })).toHaveAttribute('tabindex', '0');
    });
    it('misst neu, wenn sich der Inhalt ändert', async () => {
        breite = 300;
        const { rerender } = render(<WideContent label="L">kurz</WideContent>);
        breite = 600;
        rerender(<WideContent label="L">viel länger</WideContent>);
        expect(await screen.findByRole('region', { name: 'L' })).toBeInTheDocument();
    });
});

describe('Blättern ohne Gesamtzahl (#505)', () => {
    function Protokoll() {
        const [p, setP] = useState(1);
        return <MorePages label="Protokoll" page={p} hasNext={p < 3} previous={{ label: 'Neuere', onClick: () => setP(p - 1) }} next={{ label: 'Ältere', onClick: () => setP(p + 1) }} />;
    }
    it('sperrt am Anfang und Ende, nennt Bereich und Seite, hält den Fokus', async () => {
        const user = userEvent.setup();
        const { container } = render(<Protokoll />);
        const nav = screen.getByRole('navigation', { name: 'Protokoll' });
        const [neuer, aelter] = within(nav).getAllByRole('button');
        expect(neuer).toBeDisabled();
        await user.click(aelter);
        expect(neuer).toBeEnabled();
        await user.click(aelter);
        expect(within(nav).getByText('Seite 3')).toHaveAttribute('aria-live', 'polite');
        expect(aelter).toBeDisabled();
        expect(neuer).toHaveFocus();
        await expectAccessible(container);
    });
    it('Zeiger: Links mit Adresse, null gesperrt, einzige Seite zeigt nichts', () => {
        const { rerender, container } = render(<MorePages previous={{ href: null }} next={{ href: '/p?cursor=x' }} />);
        expect(screen.getByRole('link', { name: 'Weiter' })).toHaveAttribute('rel', 'next');
        expect(screen.getByRole('button', { name: 'Zurück' })).toBeDisabled();
        rerender(<MorePages previous={{ href: null }} next={{ href: null }} page={1} />);
        expect(container).toBeEmptyDOMElement();
    });
});

describe('Passkey-Ablauf (#498)', () => {
    const antwort = { id: 'x' };
    const get = vi.fn();
    const create = vi.fn();
    const fetchMock = vi.fn();
    const optionen = { challenge: 'abc' };
    const json = (status: number, body: unknown = {}) => ({ ok: status < 300, status, json: async () => body });
    beforeEach(() => {
        for (const f of [get, create, fetchMock]) f.mockReset();
        get.mockResolvedValue({ toJSON: () => antwort });
        create.mockResolvedValue({ toJSON: () => antwort });
        fetchMock.mockResolvedValue(json(200, optionen));
        vi.stubGlobal('PublicKeyCredential', { parseRequestOptionsFromJSON: (j: unknown) => j, parseCreationOptionsFromJSON: (j: unknown) => j });
        vi.stubGlobal('fetch', fetchMock);
        Object.defineProperty(navigator, 'credentials', { value: { get, create }, configurable: true });
    });

    it('holt die Optionen mit Token, reicht sie unverändert durch und gibt die Antwort zurück', async () => {
        document.cookie = 'XSRF-TOKEN=a%3D';
        expect(await signInWithPasskey({ options: '/passkey/optionen' })).toEqual({ status: 'ok', credential: antwort });
        const [url, init] = fetchMock.mock.calls[0];
        expect(String(url)).toBe(`${location.origin}/passkey/optionen`);
        expect(init).toMatchObject({ method: 'POST', redirect: 'error', credentials: 'same-origin', cache: 'no-store', headers: { 'X-XSRF-TOKEN': 'a=' } });
        expect(get.mock.calls[0][0].publicKey).toBe(optionen);
        fetchMock.mockResolvedValue(json(200, { publicKey: optionen }));
        await createPasskey({ options: '/o' });
        expect(create.mock.calls[0][0].publicKey).toBe(optionen);
    });

    it.each(['https://boese.example/o', '//boese.example/o', 'data:,x'])('fragt keine fremde Herkunft: %s', async (options) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect((await signInWithPasskey({ options })).status).toBe('error');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('Abbruch ist kein Fehler', async () => {
        for (const name of ['NotAllowedError', 'AbortError']) {
            get.mockRejectedValue(new DOMException('english', name));
            expect(await signInWithPasskey({ options: '/o' })).toEqual({ status: 'cancelled' });
        }
        expect(passkeyFailureText({ status: 'cancelled' })).toBeUndefined();
    });

    it('meldet frische Bestätigung nur beim Einrichten, «schon eingerichtet» ebenso', async () => {
        fetchMock.mockResolvedValue(json(423));
        expect(await createPasskey({ options: '/o' })).toEqual({ status: 'step-up' });
        expect((await signInWithPasskey({ options: '/o' })).status).toBe('error');
        fetchMock.mockResolvedValue(json(200, optionen));
        create.mockRejectedValue(new DOMException('', 'InvalidStateError'));
        get.mockRejectedValue(new DOMException('', 'InvalidStateError'));
        expect(await createPasskey({ options: '/o' })).toMatchObject({ message: expect.stringContaining('schon ein Passkey') });
        expect(await signInWithPasskey({ options: '/o' })).toMatchObject({ message: expect.stringContaining('konnte nicht verwendet') });
    });

    it.each([[429, 'Zu viele Versuche'], [419, 'abgelaufen'], [401, 'abgelaufen'], [404, 'konnte nicht'], [500, 'konnte nicht']])('Status %i gibt einen verständlichen Text', async (status, text) => {
        fetchMock.mockResolvedValue(json(status, { message: 'No such user' }));
        expect(await signInWithPasskey({ options: '/o' })).toEqual({ status: 'error', message: expect.stringContaining(text) });
        expect(get).not.toHaveBeenCalled();
    });

    it('zeigt weder Texte des Moduls noch des Browsers und erkennt alte Browser', async () => {
        const r = await signInWithPasskey({ options: async () => { throw new Error('geheim'); } });
        expect(r).toMatchObject({ status: 'error', message: expect.not.stringContaining('geheim') });
        vi.stubGlobal('PublicKeyCredential', {});
        expect(await signInWithPasskey({ options: '/o' })).toMatchObject({ message: expect.stringContaining('Browser unterstützt keine Passkeys') });
    });

    it('Anmeldeformular: Abbruch ohne Meldung, Fehler als Meldung', async () => {
        const user = userEvent.setup();
        const onPasskey = vi.fn().mockResolvedValueOnce({ status: 'cancelled' }).mockResolvedValueOnce({ status: 'error', message: 'Zu viele Versuche.' });
        render(<LoginForm password={false} onPasskey={onPasskey} />);
        await user.click(screen.getByRole('button', { name: 'Mit Passkey anmelden' }));
        expect(screen.queryByRole('alert')).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Mit Passkey anmelden' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('Zu viele Versuche.');
    });

    it('ein Abbruch gilt nie als Bestätigung oder Einrichtung', async () => {
        const user = userEvent.setup();
        const fertig = vi.fn();
        const ab = async () => ({ status: 'cancelled' as const });
        const { unmount } = render(<StepUpDialog open onConfirm={() => undefined} onPasskey={ab} onConfirmed={fertig} onCancel={() => undefined} />);
        await user.click(screen.getByRole('button', { name: 'Mit Passkey bestätigen' }));
        unmount();
        render(<TwoFactorSetup uri="otpauth://totp/x?secret=ABC" secret="ABC" onConfirm={async () => ({})} onPasskey={ab} onDone={fertig} sharedDeviceHint="Nur Schulgerät" />);
        expect(screen.getByText('Nur Schulgerät')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Passkey einrichten' }));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Passkey einrichten' })).toBeEnabled());
        expect(fertig).not.toHaveBeenCalled();
        expect(screen.queryByRole('alert')).toBeNull();
    });
});

describe('Eigene Passkeys (#498)', () => {
    const LAPTOP: PasskeyEntry = { id: 'a', name: 'Laptop', createdOn: '2026-12-31', lastUsedOn: null };
    const ok = async (): Promise<PasskeyActionResult> => ({ status: 'ok' });
    beforeEach(() => vi.stubGlobal('PublicKeyCredential', {}));

    it('zeigt Tage ohne Umrechnung, Empfehlung und Hinweis; beides anpassbar', async () => {
        const { container, rerender } = render(<PasskeyList passkeys={[LAPTOP]} onCreate={ok} onRemove={ok} />);
        expect(screen.getByText('Eingerichtet am 31.12.2026, noch nicht verwendet')).toBeInTheDocument();
        expect(screen.getByText(/zweiten Passkey/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Passkey einrichten' })).toHaveAccessibleDescription(/mehrere Personen/);
        await expectAccessible(container);
        rerender(<PasskeyList passkeys={[{ ...LAPTOP, locked: 'Der letzte' }]} onCreate={ok} onRemove={ok} recommendSecond={false} sharedDeviceHint="Schulgerät" />);
        expect(screen.queryByText(/zweiten Passkey/)).toBeNull();
        expect(screen.queryByText(/eigene Telefon/)).toBeNull();
        expect(screen.getByRole('button', { name: 'Passkey «Laptop» entfernen' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Passkey «Laptop» entfernen' })).toHaveAccessibleDescription('Der letzte');
    });

    it('richtet mit Bezeichnung ein; nach Abbruch bleibt sie stehen', async () => {
        // Ein Bild kann vor dem Neuzeichnen kommen: Der Fokus darf nicht davon abhängen, dass der Knopf dann schon frei ist
        vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => (cb(0), 0));
        const user = userEvent.setup();
        const onCreate = vi.fn<(name: string) => Promise<PasskeyActionResult>>().mockImplementationOnce(async () => {
            // wie im Browser: Ein gesperrter Knopf verliert den Fokus
            (document.activeElement as HTMLElement).blur();
            return { status: 'cancelled' };
        }).mockResolvedValue({ status: 'ok' });
        render(<PasskeyList passkeys={[]} onCreate={onCreate} onRemove={ok} />);
        const feld = screen.getByRole('textbox', { name: /Bezeichnung/ });
        await user.type(feld, ' Telefon ');
        await user.click(screen.getByRole('button', { name: 'Passkey einrichten' }));
        expect(onCreate).toHaveBeenCalledWith('Telefon');
        expect(feld).toHaveValue(' Telefon ');
        await waitFor(() => expect(screen.getByRole('button', { name: 'Passkey einrichten' })).toHaveFocus());
        await user.click(screen.getByRole('button', { name: 'Passkey einrichten' }));
        expect((await screen.findByText('Passkey «Telefon» ist eingerichtet.')).closest('[tabindex]')).toHaveFocus();
        expect(feld).toHaveValue('');
    });

    it('entfernt nach Rückfrage, holt die frische Bestätigung und wiederholt einmal', async () => {
        const user = userEvent.setup();
        const onRemove = vi.fn<() => Promise<PasskeyActionResult>>().mockResolvedValueOnce({ status: 'step-up' }).mockResolvedValue({ status: 'ok' });
        render(<PasskeyList passkeys={[LAPTOP]} onCreate={ok} onRemove={onRemove} stepUp={{ onConfirm: () => undefined }} />);
        await user.click(screen.getByRole('button', { name: 'Passkey «Laptop» entfernen' }));
        expect(onRemove).not.toHaveBeenCalled();
        await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Entfernen' }));
        await user.type(await screen.findByRole('textbox', { name: /Einmalcode/ }), '123456');
        await user.click(screen.getByRole('button', { name: 'Bestätigen' }));
        expect(await screen.findByText('Passkey «Laptop» ist entfernt.')).toBeInTheDocument();
        expect(onRemove).toHaveBeenCalledTimes(2);
    });

    it('Einrichten verlangt nach der Bestätigung einen neuen Klick', async () => {
        const user = userEvent.setup();
        const onCreate = vi.fn<() => Promise<PasskeyActionResult>>().mockResolvedValue({ status: 'step-up' });
        render(<PasskeyList passkeys={[]} onCreate={onCreate} onRemove={ok} stepUp={{ onConfirm: () => undefined }} />);
        await user.type(screen.getByRole('textbox', { name: /Bezeichnung/ }), 'Telefon');
        await user.click(screen.getByRole('button', { name: 'Passkey einrichten' }));
        await user.type(await screen.findByRole('textbox', { name: /Einmalcode/ }), '123456');
        await user.click(screen.getByRole('button', { name: 'Bestätigen' }));
        expect(await screen.findByText(/nochmals «Passkey einrichten»/)).toBeInTheDocument();
        expect(onCreate).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('textbox', { name: /Bezeichnung/ })).toHaveValue('Telefon');
    });

    it('nennt ohne `stepUp` den nächsten Schritt und zeigt keine fremden Fehlertexte', async () => {
        const user = userEvent.setup();
        const onRename = vi.fn<() => Promise<PasskeyActionResult>>().mockResolvedValueOnce({ status: 'step-up' }).mockRejectedValue(new Error('SQL'));
        render(<PasskeyList passkeys={[LAPTOP]} onCreate={ok} onRemove={ok} onRename={onRename} />);
        for (const text of [/neue Bestätigung nötig/, /nicht geklappt/]) {
            await user.click(screen.getByRole('button', { name: 'Passkey «Laptop» umbenennen' }));
            const dialog = screen.getByRole('dialog', { name: 'Passkey umbenennen' });
            await user.type(within(dialog).getByRole('textbox'), ' 2');
            await user.click(within(dialog).getByRole('button', { name: 'Speichern' }));
            expect(await screen.findByText(text)).toBeInTheDocument();
        }
        expect(onRename).toHaveBeenCalledWith(LAPTOP, 'Laptop 2');
    });
});
