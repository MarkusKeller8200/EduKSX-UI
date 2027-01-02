import { cookie } from './cookie';
import { tr } from './i18n';

/*
 * Passkey im Browser (#498, KONZEPT-BAUSTEINE 2.101, DS44): Aufgabe beim Server des Moduls holen, Gerät fragen, Antwort
 * zurückgeben. Das Modul schickt die Antwort selbst an seinen Server; geprüft wird nur dort (EduKSX-Core). Optionen und
 * Antwort laufen unverändert durch, nichts wird gespeichert oder protokolliert. Texte des Browsers oder Servers werden nie
 * gezeigt: Beim Anmelden verrät keine Meldung, ob es Konto oder Passkey gibt (PK6).
 */

export type PasskeyFailure =
    /** Von der Person abgebrochen oder Zeit abgelaufen: keine Meldung zeigen */
    | { status: 'cancelled' }
    /** Der Server verlangt zuerst eine frische Bestätigung (423), siehe `useStepUp`; nur beim Einrichten und Verwalten */
    | { status: 'step-up' }
    /** Text für die Person, in der Sprache der Bausteine */
    | { status: 'error'; message: string };

export type PasskeyResult<T> = { status: 'ok'; credential: T } | PasskeyFailure;

export type PasskeyRequest<T> = {
    /** Adresse im Modul, die die Optionen liefert (POST, eigene Herkunft), oder eine Funktion, die sie holt */
    options: string | (() => Promise<T>);
    /** Zusätzliche Kopfzeilen, z. B. `X-CSRF-TOKEN`, wenn das Modul kein Cookie `XSRF-TOKEN` setzt */
    headers?: Record<string, string>;
    signal?: AbortSignal;
};

const UNSUPPORTED = 'Dieser Browser unterstützt keine Passkeys. Bitte einen aktuellen Browser verwenden.';
const FAILED = 'Der Passkey konnte nicht verwendet werden. Bitte später nochmals versuchen.';
const EXPIRED = 'Die Anfrage ist abgelaufen. Bitte die Seite neu laden.';
const TOO_MANY = 'Zu viele Versuche. Bitte in einer Minute nochmals versuchen.';
const EXISTS = 'Auf diesem Gerät ist schon ein Passkey für dieses Konto eingerichtet.';
const STEP_UP = 'Dafür ist eine neue Bestätigung nötig. Bitte neu anmelden und nochmals versuchen.';

const error = (text: string): PasskeyFailure => ({ status: 'error', message: tr(text) });

export const isPasskeyFailure = (r: object): r is PasskeyFailure => 'status' in r && ['cancelled', 'step-up', 'error'].includes(String(r.status));

/** Meldung zu einem Ergebnis ohne Erfolg; nach einem Abbruch keine */
export function passkeyFailureText(failure: PasskeyFailure): string | undefined {
    if (failure.status === 'cancelled') return undefined;
    return failure.status === 'error' ? failure.message : tr(STEP_UP);
}

async function load<T>({ options, headers, signal }: PasskeyRequest<T>, create: boolean): Promise<{ json: T } | PasskeyFailure> {
    if (typeof options === 'function') return { json: await options() };
    // Herkunft zuerst: Ein Token darf nie an eine fremde Adresse gehen, auch nicht über `//host` oder eine Weiterleitung
    const url = new URL(options, window.location.href);
    if (url.origin !== window.location.origin) {
        console.error('@eduksx/ui: Die Optionen für den Passkey müssen von der eigenen Herkunft kommen.');
        return error(FAILED);
    }
    const xsrf = cookie('XSRF-TOKEN');
    const res = await fetch(url, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}), ...headers },
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal,
    });
    if (res.status === 423 && create) return { status: 'step-up' };
    if (res.status === 429) return error(TOO_MANY);
    if ([401, 410, 419].includes(res.status)) return error(EXPIRED);
    if (!res.ok) return error(FAILED);
    const json = (await res.json()) as T & { publicKey?: T };
    return { json: json.publicKey ?? json };
}

async function ask<T, R>(request: PasskeyRequest<T>, create: boolean, step: (json: T) => Promise<Credential | null>): Promise<PasskeyResult<R>> {
    const api = typeof window !== 'undefined' ? (window as { PublicKeyCredential?: typeof PublicKeyCredential }).PublicKeyCredential : undefined;
    if (typeof api?.parseRequestOptionsFromJSON !== 'function' || typeof api.parseCreationOptionsFromJSON !== 'function') return error(UNSUPPORTED);
    try {
        const loaded = await load(request, create);
        if ('status' in loaded) return loaded;
        const credential = (await step(loaded.json)) as PublicKeyCredential | null;
        return credential ? { status: 'ok', credential: credential.toJSON() as R } : { status: 'cancelled' };
    } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'AbortError') return { status: 'cancelled' };
        return error(create && name === 'InvalidStateError' ? EXISTS : FAILED);
    }
}

/** Mit Passkey anmelden oder bestätigen. Direkt aus dem Klick aufrufen, sonst fragt Safari das Gerät nicht. */
export function signInWithPasskey(request: PasskeyRequest<PublicKeyCredentialRequestOptionsJSON>): Promise<PasskeyResult<AuthenticationResponseJSON>> {
    return ask(request, false, (json) => navigator.credentials.get({ publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(json), signal: request.signal }));
}

/** Passkey auf diesem Gerät einrichten. Vor dem Knopf gehört der Hinweis zu geteilten Geräten (PP4), siehe `PasskeyList`. */
export function createPasskey(request: PasskeyRequest<PublicKeyCredentialCreationOptionsJSON>): Promise<PasskeyResult<RegistrationResponseJSON>> {
    return ask(request, true, (json) => navigator.credentials.create({ publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(json), signal: request.signal }));
}
