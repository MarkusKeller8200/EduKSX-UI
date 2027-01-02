/*
 * Datenzugriff für den E-Mail-Versand von EduKSX-Core (#129, Core #85, #88–#92): Typen der JSON-Endpunkte
 * (`MailConnectionController`) und ein Client mit `fetch`. Antworten enthalten nie Zugangsdaten, nur `secrets_set`.
 * Fehler kommen als problem+json und werden zu `MailProblem` mit Feldfehlern.
 */

import { tr, texts } from './i18n';
import { cookie } from './cookie';

export type MailProvider = 'smtp' | 'microsoft' | 'google' | 'log';
export type MailEncryption = 'none' | 'starttls' | 'tls';
export type MailSecret = 'password' | 'client_secret' | 'private_key' | 'refresh_token';
/** Zugriff bei Microsoft 365 (Core #695): App-Registrierung mit eigenem Zugriff oder angemeldetes Versandkonto */
export type MailAuthMethod = 'app' | 'account';

/** Verbindung, wie Core sie zeigt (`MailConnection::toPublicArray`). */
export type MailConnection = {
    id: string;
    name: string;
    provider: MailProvider;
    is_default: boolean;
    is_active: boolean;
    host: string | null;
    port: number | null;
    encryption: MailEncryption | null;
    username: string | null;
    tenant_id: string | null;
    client_id: string | null;
    /** Nur Microsoft 365, sonst null; fehlt vor Core 0.22 */
    auth_method?: MailAuthMethod | null;
    /** Das Versandkonto muss sich (erneut) bei Microsoft anmelden, vorher gehen keine Mails hinaus; fehlt vor Core 0.22 */
    sign_in_required?: boolean;
    /** Welche Zugangsdaten gesetzt sind – nie die Werte */
    secrets_set: MailSecret[];
    from_address: string;
    from_name: string | null;
    reply_to: string | null;
    signature: string | null;
    signature_format: 'text' | 'html';
    /** Letzte erfolgreiche Testmail seit der letzten Änderung (ISO 8601), sonst null */
    verified_at: string | null;
    lock_version: number;
};

export type MailPreset = { provider: MailProvider; host?: string; port?: number; encryption?: MailEncryption; hint: string };

/** Übersicht (`MailConnections::overview`). */
export type MailOverview = {
    /** Versand über die Umgebung eingestellt: Verwaltung gesperrt */
    locked: boolean;
    /** Standard-Verbindung aktiv, geprüft und sendend */
    configured: boolean;
    default: string | null;
    connections: MailConnection[];
    presets: Record<string, MailPreset>;
    /**
     * «Mit Microsoft anmelden» (Core #695), fehlt vor Core 0.22. `shared_app`: Der Betrieb stellt die App-Registrierung;
     * `redirect_uri`: Umleitungs-URI für die App-Registrierung, null = das Modul hat keine Route für den Rücksprung
     */
    microsoft?: { shared_app: boolean; redirect_uri: string | null };
};

/** Eingabe für Anlegen und Ändern. Leere Zugangsdaten = bisherige behalten; `remove_secrets` entfernt sie. */
export type MailConnectionInput = {
    name: string;
    provider: MailProvider;
    from_address: string;
    from_name?: string;
    reply_to?: string;
    signature?: string;
    signature_format?: 'text' | 'html';
    host?: string;
    port?: number;
    encryption?: MailEncryption;
    username?: string;
    password?: string;
    tenant_id?: string;
    client_id?: string;
    client_secret?: string;
    auth_method?: MailAuthMethod;
    /** Schlüssel des Dienstkontos (JSON) für Google */
    service_account?: string;
    remove_secrets?: MailSecret[];
    lock_version?: number;
};

export type MailClient = {
    overview(): Promise<MailOverview>;
    create(input: MailConnectionInput): Promise<MailConnection>;
    update(id: string, input: MailConnectionInput): Promise<MailConnection>;
    remove(id: string): Promise<void>;
    makeDefault(id: string): Promise<MailConnection>;
    setActive(id: string, active: boolean): Promise<MailConnection>;
    /** Testmail senden; Erfolg setzt `verified_at` */
    test(id: string, to: string): Promise<MailConnection>;
    /** Anmeldung des Versandkontos beginnen (Core #695): Adresse bei Microsoft, zu der die Seite wechselt */
    microsoftSignIn?(id: string, options?: { adminConsent?: boolean }): Promise<{ url: string }>;
    /** Anmeldung des Versandkontos entfernen */
    microsoftSignOut?(id: string): Promise<MailConnection>;
};

/** Ergebnis der Anmeldung, mit dem Core zur Seite des Moduls zurückleitet (`MicrosoftSignInResult`) */
export type MicrosoftSignInResult = 'connected' | 'consented' | 'admin_consent_required' | 'denied' | 'wrong_account' | 'expired' | 'unavailable' | 'failed';

export const MICROSOFT_SIGN_IN_LABELS: Record<MicrosoftSignInResult, string> = texts({
    connected: 'Das Versandkonto ist angemeldet. Jetzt eine Testmail senden.',
    consented: 'Die Zustimmung ist erteilt. Jetzt mit dem Versandkonto anmelden.',
    admin_consent_required: 'Microsoft 365 verlangt die Zustimmung eines Admins.',
    denied: 'Die Anmeldung oder die Zustimmung wurde abgebrochen.',
    wrong_account: 'Angemeldet hat sich ein anderes Konto als der Absender. Es wurde nichts gespeichert. Hat das Versandkonto einen anderen Anmeldenamen als seine Adresse, zuerst den Mandanten eintragen.',
    expired: 'Die Anmeldung dauerte zu lange oder wurde schon verwendet. Bitte nochmals beginnen.',
    unavailable: 'Microsoft ist nicht erreichbar oder gestört. Bitte später nochmals versuchen.',
    failed: 'Die Anmeldung ist gescheitert. Bitte Mandant, App-Registrierung und Client-Secret prüfen.',
});

const SIGN_IN_PARAM = 'mail_sign_in';
const CONNECTION_PARAM = 'connection';

/** Ergebnis aus der Adresse (`?mail_sign_in=…&connection=…`); unbekannte Codes gelten als `failed`. */
export function readMicrosoftSignIn(search: string): { result: MicrosoftSignInResult; connection: string | null } | null {
    const params = new URLSearchParams(search);
    const code = params.get(SIGN_IN_PARAM);
    if (code === null) return null;
    const known = Object.prototype.hasOwnProperty.call(MICROSOFT_SIGN_IN_LABELS, code);
    return { result: known ? (code as MicrosoftSignInResult) : 'failed', connection: params.get(CONNECTION_PARAM) };
}

/** Das Ergebnis aus der Adresse nehmen, damit es nach dem Neuladen nicht nochmals erscheint. */
export function clearMicrosoftSignIn(): void {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(SIGN_IN_PARAM)) return;
    url.searchParams.delete(SIGN_IN_PARAM);
    url.searchParams.delete(CONNECTION_PARAM);
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
}

/** Nur https (bzw. http, wenn die Seite selbst ohne TLS läuft): nie `javascript:` oder Ähnliches vom Server übernehmen. */
export function isSignInUrl(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    try {
        const { protocol } = new URL(value);
        return protocol === 'https:' || (protocol === 'http:' && window.location.protocol === 'http:');
    } catch {
        return false;
    }
}

export const MAIL_PROVIDER_LABELS: Record<MailProvider, string> = texts({
    smtp: 'SMTP',
    microsoft: 'Microsoft 365 (Graph)',
    google: 'Google Workspace (Gmail-API)',
    log: 'Nur Protokoll (kein Versand)',
});

export const MAIL_ENCRYPTION_LABELS: Record<MailEncryption, string> = texts({
    none: 'Keine',
    starttls: 'STARTTLS',
    tls: 'SSL/TLS',
});

export const MAIL_SECRET_LABELS: Record<MailSecret, string> = texts({
    password: 'Passwort',
    client_secret: 'Client-Secret',
    private_key: 'Schlüssel des Dienstkontos',
    refresh_token: 'Anmeldung bei Microsoft',
});

/** Fehler einer Anfrage (problem+json): Status, Text und Feldfehler. */
export class MailProblem extends Error {
    readonly status: number;
    readonly code: string | null;
    readonly errors: Record<string, string[]>;

    constructor(status: number, message: string, code: string | null = null, errors: Record<string, string[]> = {}) {
        super(message);
        this.name = 'MailProblem';
        this.status = status;
        this.code = code;
        this.errors = errors;
    }

    /** Erste Meldung je Feld */
    fieldErrors(): Record<string, string> {
        return Object.fromEntries(Object.entries(this.errors).map(([k, v]) => [k, v[0] ?? '']));
    }
}

export type CoreMailClientOptions = {
    /** eigenes fetch (Tests); Vorgabe globales fetch */
    fetch?: typeof fetch;
    /** zusätzliche Kopfzeilen, z. B. Authorization */
    headers?: Record<string, string>;
    /** Vorgabe `same-origin`; Cookies der Sitzung gehen mit */
    credentials?: RequestCredentials;
};

/**
 * Client für die Endpunkte von Core unter `baseUrl` (Vorgabe in Core: `/admin/mail-connections`). Mit der
 * Middleware `web` schickt er das XSRF-Token aus dem Cookie mit, wie Laravel es erwartet.
 */
export function createCoreMailClient(baseUrl: string, options: CoreMailClientOptions = {}): MailClient {
    let base = baseUrl;
    while (base.endsWith('/')) base = base.slice(0, -1);   // ohne Regex (CodeQL: polynomielle Laufzeit)
    const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

    async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
        const headers: Record<string, string> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...options.headers };
        if (body !== undefined) headers['Content-Type'] = 'application/json';
        const xsrf = cookie('XSRF-TOKEN');
        if (xsrf && method !== 'GET') headers['X-XSRF-TOKEN'] = xsrf;
        let res: Response;
        try {
            res = await doFetch(`${base}${path}`, {
                method,
                headers,
                credentials: options.credentials ?? 'same-origin',
                body: body === undefined ? undefined : JSON.stringify(body),
            });
        } catch {
            throw new MailProblem(0, tr('Core ist nicht erreichbar. Läuft der Server?'), 'unreachable');
        }
        if (res.status === 204) return undefined as T;
        const text = await res.text();
        let data: unknown = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            data = null;
        }
        if (!res.ok) {
            const p = (data ?? {}) as { detail?: string; title?: string; message?: string; code?: string; errors?: Record<string, string[]> | null };
            throw new MailProblem(res.status, p.detail ?? p.message ?? p.title ?? tr('Anfrage fehlgeschlagen ({0}).', res.status), p.code ?? null, p.errors ?? {});
        }
        return data as T;
    }

    const id = (v: string) => `/${encodeURIComponent(v)}`;
    return {
        // ohne Schrägstrich am Ende: Apache/Laravel leitet sonst mit 301 um und aus POST wird GET (#189)
        overview: () => call<MailOverview>('GET', ''),
        create: (input) => call<MailConnection>('POST', '', input),
        update: (c, input) => call<MailConnection>('PUT', id(c), input),
        remove: (c) => call<void>('DELETE', id(c)),
        makeDefault: (c) => call<MailConnection>('POST', `${id(c)}/default`),
        setActive: (c, active) => call<MailConnection>('POST', `${id(c)}/active`, { active }),
        test: (c, to) => call<MailConnection>('POST', `${id(c)}/test`, { to }),
        microsoftSignIn: (c, o) => call<{ url: string }>('POST', `${id(c)}/microsoft`, { admin_consent: o?.adminConsent ?? false }),
        microsoftSignOut: (c) => call<MailConnection>('DELETE', `${id(c)}/microsoft`),
    };
}
