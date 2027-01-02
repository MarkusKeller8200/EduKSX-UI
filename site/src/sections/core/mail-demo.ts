import { MailProblem, type MailClient, type MailConnection, type MailConnectionInput, type MailOverview, type MailSecret, type MicrosoftSignInResult } from '../../../../src/lib/core-mail';

/*
 * Beispiel-Client für die Testseite ohne Core (#129): hält die Verbindungen im Speicher des Browsers und prüft grob
 * wie Core (Pflichtfelder, Standard, Testmail). Nur erfundene Daten (`*.example`). Testmail schlägt fehl, wenn der
 * Server «unerreichbar» im Namen trägt – so lässt sich die Fehlermeldung zeigen. «Mit Microsoft anmelden» (#522) führt
 * zu einer erfundenen Adresse; `finishSignIn` setzt danach das Ergebnis, wie es sonst Core nach der Rückkehr tut.
 */

const PRESETS: MailOverview['presets'] = {
    'Microsoft 365': { provider: 'microsoft', hint: 'App-Registrierung mit der Anwendungsberechtigung Mail.Send, beschränkt auf das Absenderpostfach.' },
    'Google Workspace': { provider: 'google', hint: 'Dienstkonto mit domänenweiter Delegation, nur Bereich gmail.send.' },
    Infomaniak: { provider: 'smtp', host: 'mail.infomaniak.com', port: 465, encryption: 'tls', hint: 'Adresse und Passwort des Postfachs.' },
    Hostinger: { provider: 'smtp', host: 'smtp.hostinger.com', port: 465, encryption: 'tls', hint: 'Adresse und Passwort des Postfachs.' },
    'Eigener SMTP-Server': { provider: 'smtp', port: 587, encryption: 'starttls', hint: 'Angaben des eigenen Servers.' },
};

/** Grobe Prüfung ohne Regex mit Rückverfolgung (CodeQL): genau ein @, Domäne mit Punkt, kein Leerraum */
const EMAIL = {
    test(v: string): boolean {
        if (v.length > 190 || /\s/.test(v)) return false;
        const at = v.indexOf('@');
        if (at < 1 || at !== v.lastIndexOf('@')) return false;
        const domain = v.slice(at + 1);
        const dot = domain.lastIndexOf('.');
        return dot > 0 && dot < domain.length - 1;
    },
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function beispielVerbindungen(): MailConnection[] {
    return [
        {
            id: 'demo-1', name: 'Schulhaus Beispiel', provider: 'smtp', is_default: true, is_active: true, host: 'smtp.schule.example', port: 587,
            encryption: 'starttls', username: 'noreply@schule.example', tenant_id: null, client_id: null, secrets_set: ['password'],
            from_address: 'noreply@schule.example', from_name: 'Schule Beispiel', reply_to: 'sekretariat@schule.example',
            signature: 'Freundliche Grüsse\nSekretariat Schule Beispiel', signature_format: 'text', verified_at: '2026-12-07T08:15:00Z', lock_version: 1,
        },
        {
            id: 'demo-2', name: 'Microsoft 365 Verwaltung', provider: 'microsoft', is_default: false, is_active: false, host: null, port: null,
            encryption: null, username: null, tenant_id: 'verwaltung.example', client_id: '11111111-2222-4333-8444-555555555555', secrets_set: ['client_secret'],
            from_address: 'verwaltung@schule.example', from_name: null, reply_to: null, signature: null, signature_format: 'text', verified_at: null, lock_version: 1,
            auth_method: 'app', sign_in_required: false,
        },
        {
            id: 'demo-3', name: 'Microsoft 365 Versandkonto', provider: 'microsoft', is_default: false, is_active: true, host: null, port: null,
            encryption: null, username: null, tenant_id: null, client_id: '66666666-7777-4888-9999-000000000000', secrets_set: ['client_secret'],
            from_address: 'versand@schule.example', from_name: null, reply_to: null, signature: null, signature_format: 'text', verified_at: null, lock_version: 1,
            auth_method: 'account', sign_in_required: true,
        },
    ];
}

export type DemoMailClient = MailClient & {
    /** Nachgestellte Rückkehr von Microsoft */
    finishSignIn(id: string, result: MicrosoftSignInResult): void;
};

export function createDemoMailClient(start: MailConnection[] = beispielVerbindungen(), { sharedApp = false }: { sharedApp?: boolean } = {}): DemoMailClient {
    let list = start.map((c) => ({ ...c }));
    let next = list.length + 1;
    const find = (id: string) => {
        const c = list.find((x) => x.id === id);
        if (!c) throw new MailProblem(404, 'Verbindung nicht gefunden.', 'not_found');
        return c;
    };
    const copy = (c: MailConnection) => ({ ...c, secrets_set: [...c.secrets_set] });

    function validate(i: MailConnectionInput, old: MailConnection | null) {
        const e: Record<string, string[]> = {};
        const need = (k: string, label: string, ok: boolean) => {
            if (!ok) e[k] = [`${label} ist erforderlich.`];
        };
        need('name', 'Bezeichnung', Boolean(i.name));
        if (!EMAIL.test(i.from_address ?? '')) e.from_address = ['Absender muss eine gültige E-Mail-Adresse sein.'];
        if (i.reply_to && !EMAIL.test(i.reply_to)) e.reply_to = ['Antwortadresse muss eine gültige E-Mail-Adresse sein.'];
        const had = (s: MailSecret) => old !== null && old.provider === i.provider && old.secrets_set.includes(s);
        if (i.provider === 'smtp') {
            need('host', 'Server', /^[A-Za-z0-9.-]+$/.test(i.host ?? ''));
            if (!(Number(i.port) >= 1 && Number(i.port) <= 65535)) e.port = ['Port muss zwischen 1 und 65535 liegen.'];
        }
        if (i.provider === 'microsoft') {
            const account = i.auth_method === 'account';
            const ownApp = !account || !sharedApp || Boolean(i.client_id);
            if (!account) need('tenant_id', 'Mandant', Boolean(i.tenant_id));
            if (ownApp && !UUID.test(i.client_id ?? '')) e.client_id = ['Client-ID muss eine UUID sein.'];
            if (ownApp) need('client_secret', 'Client-Secret', Boolean(i.client_secret) || had('client_secret'));
        }
        if (i.provider === 'google') {
            if (i.service_account) {
                try {
                    const j = JSON.parse(i.service_account) as { client_email?: string; private_key?: string };
                    if (!j.client_email || !j.private_key) throw new Error();
                } catch {
                    e.service_account = ['Der Schlüssel des Dienstkontos (JSON) ist ungültig.'];
                }
            } else need('service_account', 'Schlüssel des Dienstkontos', had('private_key'));
        }
        if (Object.keys(e).length > 0) throw new MailProblem(422, 'Die Angaben sind unvollständig oder ungültig.', 'validation_failed', e);
    }

    function fill(c: MailConnection, i: MailConnectionInput) {
        const secret: MailSecret | null = i.provider === 'smtp' ? 'password' : i.provider === 'microsoft' ? 'client_secret' : i.provider === 'google' ? 'private_key' : null;
        const neu = i.provider === 'smtp' ? i.password : i.provider === 'microsoft' ? i.client_secret : i.service_account;
        const keep = c.provider === i.provider ? c.secrets_set : [];
        let secrets: MailSecret[] = secret && (neu || keep.includes(secret)) ? [secret] : [];
        if (i.remove_secrets?.length) secrets = secrets.filter((s) => !i.remove_secrets?.includes(s));
        const smtp = i.provider === 'smtp';
        let clientId: string | null = i.provider === 'microsoft' ? (i.client_id ?? '').toLowerCase() : null;
        if (i.provider === 'google') clientId = i.service_account ? (JSON.parse(i.service_account) as { client_email: string }).client_email : c.client_id;
        const account = i.provider === 'microsoft' && i.auth_method === 'account';
        // Die Anmeldung gilt nur für dieses Konto, diesen Mandanten und diese App
        const same = account && c.auth_method === 'account' && c.from_address === i.from_address.toLowerCase() && (c.tenant_id ?? '') === (i.tenant_id ?? '') && (c.client_id ?? '') === (clientId ?? '');
        if (same && keep.includes('refresh_token')) secrets.push('refresh_token');
        Object.assign(c, {
            auth_method: i.provider === 'microsoft' ? (account ? 'account' : 'app') : null,
            sign_in_required: account && (!secrets.includes('refresh_token') || c.sign_in_required === true),
            name: i.name, provider: i.provider, host: smtp ? (i.host ?? '').toLowerCase() : null, port: smtp ? Number(i.port) : null,
            encryption: smtp ? (i.encryption ?? 'starttls') : null, username: smtp && i.username ? i.username : null,
            tenant_id: i.provider === 'microsoft' ? i.tenant_id || null : null, client_id: clientId || null, secrets_set: secrets,
            from_address: i.from_address.toLowerCase(), from_name: i.from_name || null, reply_to: i.reply_to ? i.reply_to.toLowerCase() : null,
            signature: i.signature || null, signature_format: i.signature_format ?? 'text', verified_at: null, lock_version: c.lock_version + 1,
        });
    }

    const pause = () => new Promise((r) => setTimeout(r, 150));
    return {
        async overview() {
            await pause();
            const d = list.find((c) => c.is_default) ?? null;
            const sorted = [...list].sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.name.localeCompare(b.name, 'de-CH'));
            return { locked: false, configured: Boolean(d?.verified_at) && d?.provider !== 'log' && !d?.sign_in_required, default: d?.id ?? null, connections: sorted.map(copy), presets: PRESETS,
                microsoft: { shared_app: sharedApp, redirect_uri: 'https://modul.schule.example/admin/mail-connections/microsoft/callback' } };
        },
        async create(i) {
            await pause();
            validate(i, null);
            const c: MailConnection = { ...beispielVerbindungen()[0]!, id: `demo-${next++}`, is_default: list.every((x) => !x.is_default), is_active: true, secrets_set: [], lock_version: 0 };
            c.is_active = true;
            fill(c, i);
            list.push(c);
            return copy(c);
        },
        async update(id, i) {
            await pause();
            const c = find(id);
            if (i.lock_version !== undefined && i.lock_version !== c.lock_version) throw new MailProblem(409, 'Jemand anderes hat die Verbindung inzwischen geändert. Bitte neu laden.', 'conflict');
            validate(i, c);
            fill(c, i);
            return copy(c);
        },
        async remove(id) {
            await pause();
            const c = find(id);
            if (c.is_default && list.length > 1) throw new MailProblem(409, 'Die Standard-Verbindung kann nicht gelöscht werden. Zuerst eine andere zum Standard machen.', 'conflict');
            list = list.filter((x) => x.id !== id);
        },
        async makeDefault(id) {
            await pause();
            const c = find(id);
            for (const x of list) x.is_default = false;
            c.is_default = true;
            c.is_active = true;
            return copy(c);
        },
        async setActive(id, active) {
            await pause();
            const c = find(id);
            if (!active && c.is_default) throw new MailProblem(409, 'Die Standard-Verbindung kann nicht ausgeschaltet werden. Zuerst eine andere zum Standard machen.', 'conflict');
            c.is_active = active;
            return copy(c);
        },
        async test(id, to) {
            await pause();
            const c = find(id);
            if (!EMAIL.test(to)) throw new MailProblem(422, 'Empfänger muss eine gültige E-Mail-Adresse sein.', 'validation_failed', { to: ['Empfänger muss eine gültige E-Mail-Adresse sein.'] });
            if (c.sign_in_required) {
                const text = 'Das Versandkonto ist bei Microsoft nicht oder nicht mehr angemeldet. Bitte neu anmelden.';
                throw new MailProblem(422, `Die Testmail ging nicht durch. ${text}`, 'mail_test_failed', { to: [text] });
            }
            if ((c.host ?? '').includes('unerreichbar')) {
                throw new MailProblem(422, 'Die Testmail ging nicht durch (TransportException). Angaben prüfen; Einzelheiten im Server-Log.', 'mail_test_failed', { to: ['Testmail fehlgeschlagen (TransportException).'] });
            }
            c.verified_at = new Date().toISOString();
            return copy(c);
        },
        async microsoftSignIn(id, o) {
            await pause();
            find(id);
            return { url: `https://login.microsoftonline.example/?${new URLSearchParams({ connection: id, admin_consent: String(o?.adminConsent ?? false) })}` };
        },
        async microsoftSignOut(id) {
            await pause();
            const c = find(id);
            Object.assign(c, { secrets_set: c.secrets_set.filter((s) => s !== 'refresh_token'), sign_in_required: true, verified_at: null, lock_version: c.lock_version + 1 });
            return copy(c);
        },
        finishSignIn(id, result) {
            if (result !== 'connected') return;
            const c = find(id);
            Object.assign(c, { secrets_set: [...new Set([...c.secrets_set, 'refresh_token' as const])], sign_in_required: false, tenant_id: c.tenant_id ?? 'schule.example', lock_version: c.lock_version + 1 });
        },
    };
}
