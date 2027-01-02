import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MailConnections, MailProblem, createCoreMailClient, mailInputOf } from '../src';
import { beispielVerbindungen, createDemoMailClient } from '../site/src/sections/core/mail-demo';
import { expectAccessible } from './a11y';

// Test-UI für Core: E-Mail-Versand (#129, Core #85, #88–#92). Nur erfundene Daten (*.example).

function antwort(status: number, body: unknown, typ = 'application/json') {
    return new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'Content-Type': typ } });
}

describe('createCoreMailClient', () => {
    it('ruft die Endpunkte von Core mit JSON auf', async () => {
        const fetchMock = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => antwort(200, { id: 'a', name: 'X' }));
        const client = createCoreMailClient('/admin/mail-connections/', { fetch: fetchMock as typeof fetch });
        await client.setActive('a b', false);
        const [url, init] = fetchMock.mock.calls[0]!;
        expect(url).toBe('/admin/mail-connections/a%20b/active');
        expect(init?.method).toBe('POST');
        expect(init?.body).toBe('{"active":false}');
        expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
        expect((init?.headers as Record<string, string>).Accept).toBe('application/json');
    });

    it('ruft Übersicht und Anlegen ohne Schrägstrich am Ende auf (#189: 301 machte aus POST ein GET)', async () => {
        const fetchMock = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => antwort(200, { id: 'a' }));
        const client = createCoreMailClient('/admin/mail-connections/', { fetch: fetchMock as typeof fetch });
        await client.overview();
        await client.create({ name: 'X', provider: 'smtp', from_address: 'a@schule.example' });
        expect(fetchMock.mock.calls.map(([u, i]) => `${i?.method} ${String(u)}`)).toEqual([
            'GET /admin/mail-connections',
            'POST /admin/mail-connections',
        ]);
    });

    it('macht aus problem+json einen MailProblem mit Feldfehlern', async () => {
        const fetchMock = vi.fn(async () =>
            antwort(422, { title: 'Ungültig', detail: 'Die Angaben sind ungültig.', code: 'validation_failed', errors: { from_address: ['Absender ist erforderlich.'] } }, 'application/problem+json'),
        );
        const client = createCoreMailClient('/m', { fetch: fetchMock as typeof fetch });
        const fehler = await client.create({ name: 'X', provider: 'smtp', from_address: '' }).catch((e: unknown) => e);
        expect(fehler).toBeInstanceOf(MailProblem);
        expect((fehler as MailProblem).status).toBe(422);
        expect((fehler as MailProblem).message).toBe('Die Angaben sind ungültig.');
        expect((fehler as MailProblem).fieldErrors()).toEqual({ from_address: 'Absender ist erforderlich.' });
    });

    it('meldet einen nicht erreichbaren Server verständlich und nimmt 204 ohne Inhalt an', async () => {
        const weg = createCoreMailClient('/m', { fetch: (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch });
        await expect(weg.overview()).rejects.toThrow('Core ist nicht erreichbar');
        const ok = createCoreMailClient('/m', { fetch: (async () => antwort(204, null)) as typeof fetch });
        await expect(ok.remove('a')).resolves.toBeUndefined();
    });

    it('schickt das XSRF-Token aus dem Cookie mit (Middleware web)', async () => {
        document.cookie = 'XSRF-TOKEN=abc%3D';
        const fetchMock = vi.fn(async (_u: RequestInfo | URL, _i?: RequestInit) => antwort(200, {}));
        await createCoreMailClient('/m', { fetch: fetchMock as typeof fetch }).makeDefault('a');
        expect((fetchMock.mock.calls[0]![1]?.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('abc=');
        document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
});

describe('mailInputOf', () => {
    const basis = { name: 'N', provider: 'smtp' as const, from_address: 'a@schule.example', from_name: '', reply_to: '', signature: '', signature_format: 'text' as const, host: 'smtp.schule.example', port: '587', encryption: 'starttls' as const, username: '', password: '', tenant_id: 't', client_id: 'c', client_secret: '', service_account: '', remove_secrets: [] };

    it('nimmt nur die Felder des Anbieters und lässt leere Zugangsdaten weg (= behalten)', () => {
        const smtp = mailInputOf(basis, 3);
        expect(smtp).toMatchObject({ host: 'smtp.schule.example', port: 587, encryption: 'starttls', lock_version: 3 });
        expect(smtp).not.toHaveProperty('password');
        expect(smtp).not.toHaveProperty('tenant_id');
        const ms = mailInputOf({ ...basis, provider: 'microsoft', client_secret: 'geheim' });
        expect(ms).toMatchObject({ tenant_id: 't', client_id: 'c', client_secret: 'geheim' });
        expect(ms).not.toHaveProperty('host');
    });
});

describe('MailConnections', () => {
    it('zeigt die Verbindungen mit Status als Text und ist barrierefrei', async () => {
        const { container } = render(<MailConnections client={createDemoMailClient()} />);
        const tabelle = await screen.findByRole('table');
        expect(within(tabelle).getByText('Schulhaus Beispiel')).toBeInTheDocument();
        expect(within(tabelle).getByText(/Standard, geprüft/)).toBeInTheDocument();
        expect(within(tabelle).getByText('inaktiv, nicht geprüft')).toBeInTheDocument();
        expect(screen.getByText('Versand eingerichtet')).toBeInTheDocument();
        expect(container.textContent).not.toMatch(/\bgeheim\b/);
        await expectAccessible(container, 'MailConnections');
    });

    it('legt eine Verbindung mit Vorlage an und zeigt Feldfehler', async () => {
        const user = userEvent.setup();
        render(<MailConnections client={createDemoMailClient([])} />);
        await user.click(await screen.findByRole('button', { name: 'Verbindung hinzufügen' }));
        const dialog = screen.getByRole('dialog');
        await user.selectOptions(within(dialog).getByLabelText('Vorlage'), 'Infomaniak');
        expect(within(dialog).getByLabelText(/^Server/)).toHaveValue('mail.infomaniak.com');
        expect(within(dialog).getByLabelText(/^Port/)).toHaveValue(465);
        await user.click(within(dialog).getByRole('button', { name: 'Speichern' }));
        expect(await within(dialog).findByText('Absender muss eine gültige E-Mail-Adresse sein.')).toBeInTheDocument();
        expect(within(dialog).getByLabelText(/^Absender \(E-Mail\)/)).toHaveAttribute('aria-invalid', 'true');
        await user.type(within(dialog).getByLabelText(/^Absender \(E-Mail\)/), 'noreply@schule.example');
        await user.click(within(dialog).getByRole('button', { name: 'Speichern' }));
        expect(await screen.findByText(/«Infomaniak» angelegt/)).toBeInTheDocument();
        expect(await within(screen.getByRole('table')).findByText(/Standard, nicht geprüft/)).toBeInTheDocument();
    });

    it('sendet eine Testmail und meldet Fehler am Feld', async () => {
        const user = userEvent.setup();
        const client = createDemoMailClient();
        await client.update('demo-1', { ...mailInputOf({ name: 'Schulhaus Beispiel', provider: 'smtp', from_address: 'noreply@schule.example', from_name: '', reply_to: '', signature: '', signature_format: 'text', host: 'unerreichbar.schule.example', port: '587', encryption: 'starttls', username: '', password: '', tenant_id: '', client_id: '', client_secret: '', service_account: '', remove_secrets: [] }) });
        render(<MailConnections client={client} testRecipient="test@schule.example" />);
        await user.click(await screen.findByRole('button', { name: 'Testmail über Schulhaus Beispiel' }));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByLabelText(/^Empfänger/)).toHaveValue('test@schule.example');
        await user.click(within(dialog).getByRole('button', { name: 'Senden' }));
        expect(await within(dialog).findByText(/Testmail fehlgeschlagen \(TransportException\)/)).toBeInTheDocument();
    });

    it('zeigt gesetzte Zugangsdaten nur als «Gesetzt» und fragt vor dem Löschen nach', async () => {
        const user = userEvent.setup();
        render(<MailConnections client={createDemoMailClient()} />);
        await user.click(await screen.findByRole('button', { name: 'Microsoft 365 Verwaltung bearbeiten' }));
        const dialog = screen.getByRole('dialog');
        const secret = within(dialog).getByLabelText('Client-Secret');
        expect(secret).toHaveValue('');
        expect(secret).toHaveAttribute('type', 'password');
        expect(within(dialog).getByText('Gesetzt. Leer lassen = behalten.')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Abbrechen' }));
        await user.click(screen.getByRole('button', { name: 'Microsoft 365 Verwaltung löschen' }));
        const frage = await screen.findByRole('alertdialog');
        await user.click(within(frage).getByRole('button', { name: 'Löschen' }));
        await waitFor(() => expect(screen.queryByText('Microsoft 365 Verwaltung')).not.toBeInTheDocument());
    });

    it('Text ohne Standard-Verbindung je nach fallback bzw. eigenem Text (#189)', async () => {
        const leer = () => ({ ...createDemoMailClient([]), overview: async () => ({ locked: false, configured: false, default: null, connections: [], presets: {} }) });
        const { unmount } = render(<MailConnections client={leer()} />);
        expect(await screen.findByText(/Bis dahin werden keine E-Mails verschickt/)).toBeInTheDocument();
        unmount();
        const zwei = render(<MailConnections client={leer()} fallback="server" />);
        expect(await screen.findByText(/über die Einstellung des Servers \(MAIL_\*\) versendet/)).toBeInTheDocument();
        zwei.unmount();
        render(<MailConnections client={leer()} fallback="server" notConfiguredText="Eigener Hinweis des Moduls." />);
        expect(await screen.findByText('Eigener Hinweis des Moduls.')).toBeInTheDocument();
    });

    it('meldet erfolgreiche Änderungen mit onChange und die Ladeanzeige als Live-Region (#189)', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<MailConnections client={createDemoMailClient()} onChange={onChange} />);
        expect(screen.getByRole('status')).toHaveTextContent('Verbindungen werden geladen');
        await user.click(await screen.findByRole('button', { name: 'Microsoft 365 Verwaltung zum Standard machen' }));
        await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
        expect(onChange.mock.calls[0]![0]).toMatchObject({ default: expect.any(String), connections: expect.any(Array) });
        await user.click(screen.getByRole('button', { name: 'Schulhaus Beispiel löschen' }));
        await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Löschen' }));
        await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2));
    });

    it('zeigt die Anleitungen unter der Tabelle, zu Beginn geschlossen (#518)', async () => {
        const user = userEvent.setup();
        const { container } = render(<MailConnections client={createDemoMailClient()} />);
        const bereich = await screen.findByRole('region', { name: 'Anleitungen' });
        const ms = within(bereich).getByRole('button', { name: 'Anleitung: Versand über Microsoft 365' });
        expect(ms).toHaveAttribute('aria-expanded', 'false');
        await user.click(ms);
        await user.click(within(bereich).getByRole('button', { name: 'Anleitung: Versand über Infomaniak' }));
        expect(within(bereich).getByText(/Ein freigegebenes Postfach als Absender anlegen/)).toBeVisible();
        expect(within(bereich).getByText(/New-ManagementRoleAssignment -App "<Client-ID>"/)).toBeVisible();
        expect(within(bereich).getByText(/nicht das der Anmeldung bei Infomaniak/)).toBeVisible();
        await expectAccessible(container, 'MailConnections mit offenen Anleitungen');
    });

    it('zeigt im Formular die Anleitung zum gewählten Anbieter (#518)', async () => {
        const user = userEvent.setup();
        render(<MailConnections client={createDemoMailClient([])} />);
        await user.click(await screen.findByRole('button', { name: 'Verbindung hinzufügen' }));
        const dialog = screen.getByRole('dialog');
        const anleitung = () => within(dialog).queryAllByRole('button', { name: /^Anleitung:/ }).map((b) => b.textContent);
        expect(anleitung()).toEqual([]);
        await user.selectOptions(within(dialog).getByLabelText('Vorlage'), 'Microsoft 365');
        expect(anleitung()).toEqual(['Anleitung: Versand über Microsoft 365']);
        await user.selectOptions(within(dialog).getByLabelText('Vorlage'), 'Infomaniak');
        expect(anleitung()).toEqual(['Anleitung: Versand über Infomaniak']);
        await user.selectOptions(within(dialog).getByLabelText('Vorlage'), 'Hostinger');
        expect(anleitung()).toEqual([]);
    });

    it('sperrt die Verwaltung, wenn der Versand über die Umgebung eingestellt ist', async () => {
        const client = { ...createDemoMailClient(), overview: async () => ({ locked: true, configured: true, default: 'smtp', connections: [], presets: {} }) };
        render(<MailConnections client={client} />);
        expect(await screen.findByText('Über die Umgebung eingestellt')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Verbindung hinzufügen' })).not.toBeInTheDocument();
    });
});

describe('Mit Microsoft anmelden (#522, Core #695)', () => {
    const KONTO = 'Microsoft 365 Versandkonto';
    afterEach(() => window.history.replaceState(null, '', '/'));
    const zurueck = (r: string, id = 'demo-3') => window.history.replaceState(null, '', `/admin?tab=mail&mail_sign_in=${r}&connection=${id}#x`);

    it('ruft die Endpunkte von Core auf', async () => {
        const fetchMock = vi.fn(async (_u: RequestInfo | URL, _i?: RequestInit) => antwort(200, { url: 'https://login.example/' }));
        const client = createCoreMailClient('/m', { fetch: fetchMock as typeof fetch });
        await client.microsoftSignIn?.('a', { adminConsent: true });
        await client.microsoftSignOut?.('a');
        expect(fetchMock.mock.calls.map(([u, i]) => `${i?.method} ${String(u)} ${String(i?.body ?? '')}`)).toEqual(['POST /m/a/microsoft {"admin_consent":true}', 'DELETE /m/a/microsoft ']);
    });

    it('wechselt zu Microsoft, auf Wunsch zuerst mit Zustimmung eines Admins', async () => {
        const user = userEvent.setup();
        const navigate = vi.fn();
        render(<MailConnections client={createDemoMailClient()} navigate={navigate} />);
        expect(within(await screen.findByRole('table')).getByText('Konto nicht angemeldet')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: `${KONTO} mit Microsoft anmelden` }));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByText('versand@schule.example')).toBeInTheDocument();
        await user.click(within(dialog).getByLabelText('Als Microsoft-Admin zustimmen'));
        await expectAccessible(dialog, 'Dialog Mit Microsoft anmelden');
        await user.click(within(dialog).getByRole('button', { name: 'Weiter zu Microsoft' }));
        await waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
        expect(navigate.mock.calls[0]![0]).toContain('admin_consent=true');
    });

    it.each(['javascript:alert(1)', 'data:text/html,x', '/relativ', undefined])('wechselt nicht zu einer unzulässigen Adresse (%s)', async (url) => {
        const user = userEvent.setup();
        const navigate = vi.fn();
        render(<MailConnections client={{ ...createDemoMailClient(), microsoftSignIn: async () => ({ url: url as string }) }} navigate={navigate} />);
        await user.click(await screen.findByRole('button', { name: `${KONTO} mit Microsoft anmelden` }));
        await user.click(screen.getByRole('button', { name: 'Weiter zu Microsoft' }));
        expect(await screen.findByText(/keine gültige Adresse/)).toBeInTheDocument();
        expect(navigate).not.toHaveBeenCalled();
    });

    it('meldet den Erfolg nach der Rückkehr, räumt die Adresse auf und trennt nach Rückfrage', async () => {
        const user = userEvent.setup();
        const client = createDemoMailClient();
        client.finishSignIn('demo-3', 'connected');
        zurueck('connected');
        render(<MailConnections client={client} />);
        expect(await screen.findByText(/Das Versandkonto ist angemeldet/)).toBeInTheDocument();
        expect(window.location.href).toMatch(/\/admin\?tab=mail#x$/);
        expect(screen.getByText(/Konto angemeldet/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: `${KONTO} von Microsoft trennen` }));
        await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Trennen' }));
        expect(await screen.findByText(`«${KONTO}» ist von Microsoft getrennt.`)).toBeInTheDocument();
        expect(await screen.findByText('Konto nicht angemeldet')).toBeInTheDocument();
    });

    it('glaubt der Adresse keinen Erfolg, den Core nicht bestätigt', async () => {
        zurueck('connected');
        render(<MailConnections client={createDemoMailClient()} />);
        await screen.findByRole('table');
        expect(screen.queryByText(/Das Versandkonto ist angemeldet/)).not.toBeInTheDocument();
    });

    it('bietet bei fehlender Zustimmung den Weg für den Admin an; unbekannte Codes gelten als gescheitert', async () => {
        const user = userEvent.setup();
        zurueck('admin_consent_required');
        const { unmount } = render(<MailConnections client={createDemoMailClient()} />);
        await user.click(await screen.findByRole('button', { name: 'Als Microsoft-Admin zustimmen' }));
        expect(within(screen.getByRole('dialog')).getByLabelText('Als Microsoft-Admin zustimmen')).toBeChecked();
        unmount();
        zurueck('<b>neu</b>');
        render(<MailConnections client={createDemoMailClient()} />);
        expect(await screen.findByText(/Die Anmeldung ist gescheitert/)).toBeInTheDocument();
    });

    it('warnt oben, wenn die Anmeldung der Standard-Verbindung abgelaufen ist', async () => {
        const c = { ...beispielVerbindungen()[2]!, is_default: true, verified_at: '2026-12-07T08:15:00Z', secrets_set: ['client_secret' as const, 'refresh_token' as const] };
        render(<MailConnections client={createDemoMailClient([c])} />);
        expect(await screen.findByText('Anmeldung bei Microsoft nötig')).toBeInTheDocument();
        expect(screen.getByText('Anmeldung abgelaufen')).toBeInTheDocument();
        expect(screen.queryByText('Versand noch nicht eingerichtet')).not.toBeInTheDocument();
    });

    it('wählt den Weg im Formular und beginnt nach dem Speichern die Anmeldung', async () => {
        const user = userEvent.setup();
        const client = createDemoMailClient([], { sharedApp: true });
        const create = vi.spyOn(client, 'create');
        render(<MailConnections client={client} />);
        await user.click(await screen.findByRole('button', { name: 'Verbindung hinzufügen' }));
        const dialog = screen.getByRole('dialog');
        await user.selectOptions(within(dialog).getByLabelText('Vorlage'), 'Microsoft 365');
        expect(within(dialog).getByLabelText(/^Client-ID/)).toBeRequired();
        await user.click(within(dialog).getByLabelText('Mit dem Versandkonto anmelden'));
        expect(within(dialog).getByLabelText(/^Client-ID/)).not.toBeRequired();
        expect(within(dialog).getByLabelText(/^Mandant/)).not.toBeRequired();
        expect(within(dialog).queryByLabelText(/^Umleitungs-URI/)).not.toBeInTheDocument();
        await user.type(within(dialog).getByLabelText(/^Client-ID/), '6');
        expect(within(dialog).getByLabelText(/^Client-Secret/)).toBeRequired();
        expect(within(dialog).getByLabelText(/^Umleitungs-URI/)).toHaveValue('https://modul.schule.example/admin/mail-connections/microsoft/callback');
        await user.clear(within(dialog).getByLabelText(/^Client-ID/));
        await user.type(within(dialog).getByLabelText(/^Absender \(E-Mail\)/), 'versand@schule.example');
        await expectAccessible(dialog, 'Formular mit Versandkonto');
        await user.click(within(dialog).getByRole('button', { name: 'Speichern' }));
        expect(await screen.findByRole('dialog', { name: '«Microsoft 365» mit Microsoft anmelden' })).toBeInTheDocument();
        expect(create.mock.calls[0]![0]).toMatchObject({ provider: 'microsoft', auth_method: 'account' });
    });

    it('bleibt mit einem Core ohne diese Funktion wie bisher', async () => {
        const user = userEvent.setup();
        const demo = createDemoMailClient([{ ...beispielVerbindungen()[1]!, auth_method: undefined, sign_in_required: undefined }]);
        render(<MailConnections client={{ ...demo, overview: async () => ({ ...(await demo.overview()), microsoft: undefined }) }} />);
        await user.click(await screen.findByRole('button', { name: 'Microsoft 365 Verwaltung bearbeiten' }));
        expect(within(screen.getByRole('dialog')).queryByText('Zugriff bei Microsoft')).not.toBeInTheDocument();
        expect(screen.queryByText(/mit angemeldetem Versandkonto/)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /mit Microsoft anmelden/ })).not.toBeInTheDocument();
    });

    it('sperrt den Weg, solange das Modul keine Route für die Rückkehr hat', async () => {
        const user = userEvent.setup();
        const demo = createDemoMailClient();
        render(<MailConnections client={{ ...demo, overview: async () => ({ ...(await demo.overview()), microsoft: { shared_app: true, redirect_uri: null } }) }} />);
        await user.click(await screen.findByRole('button', { name: 'Microsoft 365 Verwaltung bearbeiten' }));
        expect(within(screen.getByRole('dialog')).getByLabelText('Mit dem Versandkonto anmelden')).toBeDisabled();
    });
});
