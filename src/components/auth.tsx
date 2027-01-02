import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { passkeyFailureText, type PasskeyFailure } from '../lib/passkey';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { BrandWordmark, type BrandWordmarkProps } from './brand-wordmark';
import { Button, IconButton, buttonClasses } from './button';
import { EduksxIcon } from './eduksx-icon';
import { Field, Input } from './field';
import { OneTimeCodeInput } from './one-time-code';
import { GOOGLE_LOGO, MICROSOFT_LOGO } from './provider-logos.data';
import { EyeOffSymbol, EyeSymbol, KeySymbol, LogInSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Anmeldung (KONZEPT-BAUSTEINE §2.47), übernommen aus dem Aufbau der INTRANET-Anmeldeseite (auth-simple-layout,
 * login): schmale Spalte in der Mitte, Marke oben (Wortmarke oder Logo der Instanz, M3), Titel als h1, darunter das
 * Formular. Die Anmeldung selbst prüft der Server; der Baustein zeigt nur, was er zurückmeldet.
 *
 * Regeln: Beschriftungen sichtbar; `autocomplete` username / current-password, damit Passwort-Manager helfen; Passwort
 * anzeigen per Knopf; Hinweis bei aktiver Feststelltaste; nach einem Fehler eine allgemeine Meldung (nie verraten, ob
 * Benutzer oder Passwort falsch war), Passwort leeren und Fokus zurück ins Passwortfeld; während der Prüfung ist der
 * Knopf gesperrt (`loading`).
 *
 * Passkey, Anbieter und Einmalcode (#374): Der Baustein zeigt nur, was das Modul übergibt. Den Passkey-Ablauf
 * liefern `signInWithPasskey` und `createPasskey` (#498, DS44), die Antwort schickt das Modul an seinen Server; die
 * Weiterleitung zum Anbieter macht das Modul. Hier wird nichts gespeichert und nichts geprüft.
 */

export type AuthLayoutProps = {
    /** Überschrift (h1), z. B. «Anmelden» */
    title: ReactNode;
    /** Ein Satz darunter, z. B. wofür die Anmeldung gilt */
    description?: ReactNode;
    /** Wortmarke des Moduls (Vorgabe EduKSX) */
    brand?: BrandWordmarkProps['brand'];
    suffix?: string;
    /** Logo der Instanz ersetzt die Wortmarke (M3) */
    logo?: ReactNode;
    children: ReactNode;
    /** unter dem Formular, z. B. Hinweis «Nur DEV» oder Signatur */
    footer?: ReactNode;
    className?: string;
};

/** Seitengerüst der Anmeldung: Marke, Titel, Formular in einer schmalen Spalte, Markenlinie oben. Die Seite legt es in `<main>`. */
export function AuthLayout({ title, description, brand, suffix, logo, children, footer, className }: AuthLayoutProps) {
    return (
        <div data-edx="anmeldung" data-slot="auth-layout" className={cn('flex min-h-svh flex-col items-center justify-center border-t-4 border-t-brand-orange bg-background p-6 text-foreground md:p-10', className)}>
            <div className="grid w-full max-w-sm grid-cols-1 gap-8">
                <div className="grid justify-items-center gap-4 text-center">
                    <span className="text-3xl">{logo ?? <BrandWordmark brand={brand} suffix={suffix} />}</span>
                    <div className="grid grid-cols-1 gap-2">
                        <h1 className="text-xl font-semibold">{title}</h1>
                        {description && <p className="text-sm text-muted-foreground">{description}</p>}
                    </div>
                </div>
                {children}
                {footer && <div className="text-center text-xs text-muted-foreground">{footer}</div>}
            </div>
        </div>
    );
}

/** Antwort einer Prüfung: Meldung bei Fehler (oder werfen), sonst nichts */
type Pruefung = Promise<string | void> | string | void;

/** Führt eine Prüfung aus und liefert die Fehlermeldung, auch wenn sie wirft. */
export async function runCheck(pruefen: () => Pruefung, ersatz: string): Promise<string | void> {
    try {
        return await pruefen();
    } catch (err) {
        return err instanceof Error && err.message ? err.message : ersatz;
    }
}

/** Trenner «oder» zwischen zwei Wegen */
export function OrDivider({ children = tr('oder') }: { children?: ReactNode }) {
    useUiLanguage();
    return (
        <div data-edx="anmeldung" data-slot="or-divider" className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            {children}
        </div>
    );
}

/** Kann dieser Browser Passkeys? Bis zur Prüfung im Browser `true`, damit nichts springt. */
export function usePasskeySupport(): boolean {
    const [kann, setKann] = useState(true);
    useEffect(() => setKann('PublicKeyCredential' in window), []);
    return kann;
}

export type LoginProvider = {
    /** `ident`, `microsoft`, `google` und `edulog` bringen ihren Text mit; andere brauchen `label` */
    id: 'ident' | 'microsoft' | 'google' | 'edulog' | (string & {});
    /** Text des Knopfs, z. B. «Mit Schulkonto anmelden» */
    label?: string;
    /** Adresse im Modul, die zum Anbieter weiterleitet (volle Navigation, kein fetch) */
    href: string;
    /** Logo eines weiteren Anbieters nach dessen Vorgaben; Ident, Microsoft und Google bringen ihres mit */
    icon?: ReactNode;
};

const ANBIETER: Record<string, string> = texts({
    ident: 'Mit EduKSX-Ident anmelden',
    microsoft: 'Mit Microsoft anmelden',
    google: 'Mit Google anmelden',
    edulog: 'Mit Edulog anmelden',
});

const LOGOS: Record<string, ReactNode> = {
    ident: <EduksxIcon name="ident" className="size-5" />,
    microsoft: (
        <svg viewBox="0 0 21 21" aria-hidden="true" focusable="false" className="size-5">
            {MICROSOFT_LOGO.map((q) => (
                <rect key={q.fill} {...q} width={9} height={9} />
            ))}
        </svg>
    ),
    google: <img src={GOOGLE_LOGO} alt="" className="size-6 shrink-0" />,
};

/** Knöpfe der eingeschalteten Anbieter, in der übergebenen Reihenfolge. */
export function LoginProviders({ providers, className }: { providers: LoginProvider[]; className?: string }) {
    useUiLanguage();
    if (providers.length === 0) return null;
    return (
        <ul data-edx="anmeldung" data-slot="login-providers" className={cn('grid grid-cols-1 gap-2', className)}>
            {providers.map(({ id, label, href, icon }) => (
                <li key={id}>
                    {/* `external`: leitet zum Anbieter weiter, der Router eines Moduls darf es nicht abfangen (`RouterLinks`) */}
                    <a href={href} rel="external" className={buttonClasses({ variant: 'outline', className: 'h-auto! min-h-9 w-full py-1 whitespace-normal!' })}>
                        {icon ?? LOGOS[id]}
                        {label ?? ANBIETER[id] ?? id}
                    </a>
                </li>
            ))}
        </ul>
    );
}

export type LoginValues = { benutzer: string; passwort: string };

const KENNUNG = texts({ username: 'Benutzername', email: 'E-Mail', both: 'Benutzername oder E-Mail' });

export type LoginFormProps = {
    /** Prüft die Anmeldung; gibt bei Fehler eine Meldung zurück (oder wirft), sonst nichts. Ohne Passwort-Anmeldung nicht nötig. */
    onSubmit?: (werte: LoginValues) => Pruefung;
    /** Vorbelegter Benutzername */
    defaultUser?: string;
    /** Womit sich die Person anmeldet: bestimmt Beschriftung und Tastatur auf dem Handy (Vorgabe `username`) */
    identifier?: keyof typeof KENNUNG;
    userLabel?: string;
    passwordLabel?: string;
    submitLabel?: string;
    /** Anmeldung mit Passwort anbieten (Vorgabe). `false`: nur Passkey und Anbieter, z. B. bei Passkey-Pflicht */
    password?: boolean;
    /** Startet die Anmeldung mit Passkey, siehe `signInWithPasskey`. Fehlt sie, erscheint kein Knopf. */
    onPasskey?: () => PasskeyPruefung;
    /** Eingeschaltete Anbieter; leer oder fehlend: keiner */
    providers?: LoginProvider[];
    /** Adresse von «Passwort vergessen?» */
    forgotHref?: string;
    /** Adresse von «Konto erstellen» (nur mit offener Registrierung) */
    registerHref?: string;
    /** Meldung von aussen, z. B. «Sitzung abgelaufen» */
    notice?: ReactNode;
    className?: string;
};

/** Wie `Pruefung`; ein Ergebnis von `signInWithPasskey` ohne Erfolg darf unverändert zurück (ein Abbruch bleibt ohne Meldung) */
type PasskeyPruefung = Promise<string | void | PasskeyFailure> | string | void | PasskeyFailure;

const LINK = 'text-link underline underline-offset-4 hover:decoration-2';
const NICHT_MOEGLICH = 'Anmeldung nicht möglich. Bitte später nochmals versuchen.';
const PASSKEY_ABGEBROCHEN = 'Die Anmeldung mit Passkey wurde abgebrochen oder ist nicht möglich.';

/** Fehler des Browsers (abgebrochen, Zeit abgelaufen) sind englisch und technisch: dafür steht ein eigener Satz. */
export async function runPasskey(starten: () => PasskeyPruefung, ersatz: string): Promise<string | void> {
    try {
        const ergebnis = await starten();
        return ergebnis && typeof ergebnis === 'object' ? passkeyFailureText(ergebnis) : ergebnis;
    } catch (err) {
        return err instanceof Error && !(err instanceof DOMException) && err.message ? err.message : ersatz;
    }
}

/** Anmeldeformular: Benutzername oder E-Mail mit Passwort, dazu Passkey und Anbieter, soweit das Modul sie übergibt. */
export function LoginForm({
    onSubmit,
    defaultUser = '',
    identifier = 'username',
    userLabel = KENNUNG[identifier],
    passwordLabel = tr('Passwort'),
    submitLabel = tr('Anmelden'),
    password = true,
    onPasskey,
    providers = [],
    forgotHref,
    registerHref,
    notice,
    className,
}: LoginFormProps) {
    useUiLanguage();
    const [benutzer, setBenutzer] = useState(defaultUser);
    const [passwort, setPasswort] = useState('');
    const [zeigen, setZeigen] = useState(false);
    const [gross, setGross] = useState(false);
    const [laeuft, setLaeuft] = useState<'passwort' | 'passkey' | null>(null);
    const [fehler, setFehler] = useState<string | null>(null);
    const passwortFeld = useRef<HTMLInputElement>(null);
    const benutzerId = useId();
    const passwortId = useId();
    const kannPasskey = usePasskeySupport();
    const feststell = (e: KeyboardEvent<HTMLInputElement>) => setGross(e.getModifierState?.('CapsLock') ?? false);

    const absenden = async (e: FormEvent) => {
        e.preventDefault();
        if (laeuft || !onSubmit) return;
        setLaeuft('passwort');
        setFehler(null);
        const meldung = await runCheck(() => onSubmit({ benutzer: benutzer.trim(), passwort }), tr(NICHT_MOEGLICH));
        setLaeuft(null);
        if (meldung) {
            setFehler(meldung);
            setPasswort('');
            requestAnimationFrame(() => passwortFeld.current?.focus());
        }
    };

    const mitPasskey = async () => {
        if (laeuft || !onPasskey) return;
        setLaeuft('passkey');
        setFehler(null);
        const meldung = await runPasskey(onPasskey, tr(PASSKEY_ABGEBROCHEN));
        setLaeuft(null);
        if (meldung) setFehler(meldung);
    };

    const passkeyKnopf = onPasskey && kannPasskey && (
        <Button variant={password ? 'outline' : 'default'} loading={laeuft === 'passkey'} disabled={laeuft === 'passwort'} icon={<KeySymbol />} onClick={mitPasskey}>
            {tr('Mit Passkey anmelden')}
        </Button>
    );

    return (
        <div data-edx="anmeldung" data-slot="login" className={cn('grid grid-cols-1 gap-4', className)}>
            {notice && !fehler && <Alert variant="info">{notice}</Alert>}
            {fehler && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            {password && (
                <form data-edx="anmeldung" data-slot="login-form" onSubmit={absenden} className="grid grid-cols-1 gap-4">
                    <Field label={userLabel} id={benutzerId} required>
                        <Input
                            name="username"
                            autoComplete={onPasskey ? 'username webauthn' : 'username'}
                            inputMode={identifier === 'username' ? undefined : 'email'}
                            autoCapitalize="none"
                            spellCheck={false}
                            value={benutzer}
                            onChange={(e) => setBenutzer(e.target.value)}
                            autoFocus={!defaultUser}
                        />
                    </Field>
                    <Field label={passwordLabel} id={passwortId} required hint={gross ? tr('Feststelltaste ist aktiv.') : undefined}>
                        <div className="relative">
                            <Input
                                ref={passwortFeld}
                                name="password"
                                type={zeigen ? 'text' : 'password'}
                                autoComplete="current-password"
                                value={passwort}
                                onChange={(e) => setPasswort(e.target.value)}
                                onKeyUp={feststell}
                                onKeyDown={feststell}
                                autoFocus={Boolean(defaultUser)}
                                className="pr-10"
                            />
                            <span className="absolute inset-y-0 right-0 flex items-center pr-0.5">
                                <IconButton type="button" size="icon-sm" label={zeigen ? tr('Passwort verbergen') : tr('Passwort anzeigen')} pressed={zeigen} icon={zeigen ? <EyeOffSymbol /> : <EyeSymbol />} onClick={() => setZeigen((z) => !z)} />
                            </span>
                        </div>
                    </Field>
                    <Button type="submit" loading={laeuft === 'passwort'} icon={<LogInSymbol />} disabled={!benutzer.trim() || !passwort || laeuft === 'passkey'}>
                        {submitLabel}
                    </Button>
                    {forgotHref && (
                        <p className="text-center text-sm">
                            <a href={forgotHref} className={LINK}>
                                {tr('Passwort vergessen?')}
                            </a>
                        </p>
                    )}
                </form>
            )}
            {!password && onPasskey && !kannPasskey && <Alert variant="warning">{tr('Dieser Browser unterstützt keine Passkeys. Bitte einen aktuellen Browser verwenden.')}</Alert>}
            {password && (passkeyKnopf || providers.length > 0) && <OrDivider />}
            {passkeyKnopf}
            {!password && onPasskey && providers.length > 0 && <OrDivider />}
            <LoginProviders providers={providers} />
            {registerHref && (
                <p className="text-center text-sm text-muted-foreground">
                    {tr('Noch kein Konto?')}{' '}
                    <a href={registerHref} className={LINK}>
                        {tr('Konto erstellen')}
                    </a>
                </p>
            )}
        </div>
    );
}

export type OneTimeCodeValues = {
    code: string;
    /** `totp`: Einmalcode aus App oder Tresor; `recovery`: Wiederherstellungscode */
    method: 'totp' | 'recovery';
};

export type OneTimeCodeFormProps = {
    /** Prüft den Code; gibt bei Fehler eine Meldung zurück (oder wirft), sonst nichts */
    onSubmit: (werte: OneTimeCodeValues) => Pruefung;
    /** Konto, mit dem sich die Person gerade anmeldet */
    account?: string;
    /** Bricht Schritt 2 ab: «Mit anderem Konto anmelden» */
    onChangeAccount?: () => void;
    /** Weg über einen Wiederherstellungscode anbieten (Vorgabe) */
    recovery?: boolean;
    /** Passkey statt Code, siehe `signInWithPasskey` */
    onPasskey?: () => PasskeyPruefung;
    /** Adresse, um den zweiten Faktor zurückzusetzen, falls das Modul das anbietet */
    resetHref?: string;
    submitLabel?: string;
    /** Symbol des Knopfs (Vorgabe: Anmelden) */
    submitIcon?: ReactNode;
    /** Text des Knopfs für den Passkey (Vorgabe «Mit Passkey anmelden») */
    passkeyLabel?: string;
    className?: string;
};

/** Anmeldung, Schritt 2: Einmalcode oder Wiederherstellungscode. */
export function OneTimeCodeForm({ onSubmit, account, onChangeAccount, recovery = true, onPasskey, resetHref, submitLabel = tr('Anmelden'), submitIcon = <LogInSymbol />, passkeyLabel = tr('Mit Passkey anmelden'), className }: OneTimeCodeFormProps) {
    useUiLanguage();
    const [method, setMethod] = useState<OneTimeCodeValues['method']>('totp');
    const [code, setCode] = useState('');
    const [laeuft, setLaeuft] = useState<'code' | 'passkey' | null>(null);
    const [fehler, setFehler] = useState<string | null>(null);
    const feld = useRef<HTMLInputElement>(null);
    const kannPasskey = usePasskeySupport();
    const totp = method === 'totp';
    const fokus = () => requestAnimationFrame(() => feld.current?.focus());

    const absenden = async (e: FormEvent) => {
        e.preventDefault();
        if (laeuft) return;
        setLaeuft('code');
        setFehler(null);
        const meldung = await runCheck(() => onSubmit({ code: code.trim(), method }), tr(NICHT_MOEGLICH));
        setLaeuft(null);
        if (meldung) {
            setFehler(meldung);
            setCode('');
            fokus();
        }
    };
    const mitPasskey = async () => {
        if (laeuft || !onPasskey) return;
        setLaeuft('passkey');
        setFehler(null);
        const meldung = await runPasskey(onPasskey, tr(PASSKEY_ABGEBROCHEN));
        setLaeuft(null);
        if (meldung) setFehler(meldung);
    };
    const wechseln = () => {
        setMethod(totp ? 'recovery' : 'totp');
        setCode('');
        setFehler(null);
        fokus();
    };

    return (
        <div data-edx="anmeldung" data-slot="one-time-code-form" className={cn('grid grid-cols-1 gap-4', className)}>
            {account && (
                <div className="grid grid-cols-1 gap-1 rounded-md border border-border bg-muted px-3 py-2 text-sm">
                    <p>
                        <span className="text-muted-foreground">{tr('Konto')} </span>
                        <span className="font-medium break-all">{account}</span>
                    </p>
                    {onChangeAccount && (
                        <Button variant="link" className="justify-self-start" onClick={onChangeAccount}>
                            {tr('Mit anderem Konto anmelden')}
                        </Button>
                    )}
                </div>
            )}
            {fehler && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            <form onSubmit={absenden} className="grid grid-cols-1 gap-4">
                {totp ? (
                    <Field key="totp" label={tr('Einmalcode')} required hint={tr('Sechs Ziffern aus der Authenticator-App oder dem Passwort-Tresor.')}>
                        <OneTimeCodeInput ref={feld} name="code" value={code} onValueChange={setCode} autoFocus data-autofocus />
                    </Field>
                ) : (
                    <Field key="recovery" label={tr('Wiederherstellungscode')} required hint={tr('Einer der Codes, die beim Einrichten angezeigt wurden. Jeder gilt nur einmal.')}>
                        <Input ref={feld} name="recovery-code" autoComplete="off" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} className="font-mono" />
                    </Field>
                )}
                <Button type="submit" loading={laeuft === 'code'} icon={submitIcon} disabled={(totp ? code.length < 6 : !code.trim()) || laeuft === 'passkey'}>
                    {submitLabel}
                </Button>
            </form>
            {onPasskey && kannPasskey && (
                <>
                    <OrDivider />
                    <Button variant="outline" loading={laeuft === 'passkey'} disabled={laeuft === 'code'} icon={<KeySymbol />} onClick={mitPasskey}>
                        {passkeyLabel}
                    </Button>
                </>
            )}
            {(recovery || resetHref) && (
                <div className="grid justify-items-center gap-2 text-sm">
                    {recovery && (
                        <Button variant="link" className="whitespace-normal!" onClick={wechseln}>
                            {totp ? tr('Wiederherstellungscode verwenden') : tr('Einmalcode verwenden')}
                        </Button>
                    )}
                    {resetHref && (
                        <a href={resetHref} className={LINK}>
                            {tr('Zweiten Faktor zurücksetzen')}
                        </a>
                    )}
                </div>
            )}
        </div>
    );
}
