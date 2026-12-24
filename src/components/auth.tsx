import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { BrandWordmark, type BrandWordmarkProps } from './brand-wordmark';
import { Button, IconButton } from './button';
import { Field, Input } from './field';
import { EyeOffSymbol, EyeSymbol, LogInSymbol } from './symbols';

/*
 * Anmeldung (KONZEPT-BAUSTEINE §2.47), übernommen aus dem Aufbau der INTRANET-Anmeldeseite (auth-simple-layout,
 * login): schmale Spalte in der Mitte, Marke oben (Wortmarke oder Logo der Instanz, M3), Titel als h1, darunter das
 * Formular. Die Anmeldung selbst prüft der Server; der Baustein zeigt nur, was er zurückmeldet.
 *
 * Regeln: Beschriftungen sichtbar; `autocomplete` username / current-password, damit Passwort-Manager helfen; Passwort
 * anzeigen per Knopf; Hinweis bei aktiver Feststelltaste; nach einem Fehler eine allgemeine Meldung (nie verraten, ob
 * Benutzer oder Passwort falsch war), Passwort leeren und Fokus zurück ins Passwortfeld; während der Prüfung ist der
 * Knopf gesperrt (`loading`).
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
            <div className="grid w-full max-w-sm gap-8">
                <div className="grid justify-items-center gap-4 text-center">
                    <span className="text-3xl">{logo ?? <BrandWordmark brand={brand} suffix={suffix} />}</span>
                    <div className="grid gap-2">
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

export type LoginValues = { benutzer: string; passwort: string };

export type LoginFormProps = {
    /** Prüft die Anmeldung; gibt bei Fehler eine Meldung zurück (oder wirft), sonst nichts */
    onSubmit: (werte: LoginValues) => Promise<string | void> | string | void;
    /** Vorbelegter Benutzername */
    defaultUser?: string;
    userLabel?: string;
    passwordLabel?: string;
    submitLabel?: string;
    /** Meldung von aussen, z. B. «Sitzung abgelaufen» */
    notice?: ReactNode;
    className?: string;
};

/** Anmeldeformular mit Benutzername und Passwort. */
export function LoginForm({ onSubmit, defaultUser = '', userLabel = 'Benutzername', passwordLabel = 'Passwort', submitLabel = 'Anmelden', notice, className }: LoginFormProps) {
    const [benutzer, setBenutzer] = useState(defaultUser);
    const [passwort, setPasswort] = useState('');
    const [zeigen, setZeigen] = useState(false);
    const [gross, setGross] = useState(false);
    const [laeuft, setLaeuft] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const passwortFeld = useRef<HTMLInputElement>(null);
    const benutzerId = useId();
    const passwortId = useId();
    const feststell = (e: KeyboardEvent<HTMLInputElement>) => setGross(e.getModifierState?.('CapsLock') ?? false);

    const absenden = async (e: FormEvent) => {
        e.preventDefault();
        if (laeuft) return;
        setLaeuft(true);
        setFehler(null);
        let meldung: string | void;
        try {
            meldung = await onSubmit({ benutzer: benutzer.trim(), passwort });
        } catch (err) {
            meldung = err instanceof Error && err.message ? err.message : 'Anmeldung nicht möglich. Bitte später nochmals versuchen.';
        }
        setLaeuft(false);
        if (meldung) {
            setFehler(meldung);
            setPasswort('');
            requestAnimationFrame(() => passwortFeld.current?.focus());
        }
    };

    return (
        <form data-edx="anmeldung" data-slot="login-form" onSubmit={absenden} noValidate={false} className={cn('grid gap-4', className)}>
            {notice && !fehler && <Alert variant="info">{notice}</Alert>}
            {fehler && (
                <Alert variant="destructive" announce>
                    {fehler}
                </Alert>
            )}
            <Field label={userLabel} id={benutzerId} required>
                <Input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={benutzer} onChange={(e) => setBenutzer(e.target.value)} autoFocus={!defaultUser} />
            </Field>
            <Field label={passwordLabel} id={passwortId} required hint={gross ? 'Feststelltaste ist aktiv.' : undefined}>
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
                        <IconButton type="button" size="icon-sm" label={zeigen ? 'Passwort verbergen' : 'Passwort anzeigen'} pressed={zeigen} icon={zeigen ? <EyeOffSymbol /> : <EyeSymbol />} onClick={() => setZeigen((z) => !z)} />
                    </span>
                </div>
            </Field>
            <Button type="submit" loading={laeuft} icon={<LogInSymbol />} disabled={!benutzer.trim() || !passwort}>
                {submitLabel}
            </Button>
        </form>
    );
}
