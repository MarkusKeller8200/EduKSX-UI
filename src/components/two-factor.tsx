import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { isPasskeyFailure, passkeyFailureText, type PasskeyFailure } from '../lib/passkey';
import { COPY_FAILED, useCopy, type CopyState } from '../lib/copy';
import { Alert } from './alert';
import { OrDivider, runCheck, runPasskey, usePasskeySupport } from './auth';
import { Button, buttonClasses } from './button';
import { Checkbox, Field } from './field';
import { OneTimeCodeInput } from './one-time-code';
import { QrCode } from './qr-code';
import { CheckSymbol, CopySymbol, ExternalLinkSymbol, KeySymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Zweiten Faktor einrichten (#374, KONZEPT-BAUSTEINE §2.81): Passkey anbieten, sonst Einmalcode mit QR-Code, Schlüssel
 * als Text und Link in den Passwort-Tresor; nach der Bestätigung die Wiederherstellungscodes zum Kopieren.
 * Geheimnis und Codes kommen vom Server des Moduls und stehen nur in der Anzeige: nichts davon wird gespeichert,
 * protokolliert oder an einen fremden Dienst gegeben.
 */

function CopyStatus({ state }: { state: CopyState }) {
    useUiLanguage();
    return (
        <p role="status" className={cn('text-sm', state === 'failed' ? 'text-destructive' : 'sr-only')}>
            {state === 'copied' ? tr('In die Zwischenablage kopiert') : state === 'failed' ? tr(COPY_FAILED) : ''}
        </p>
    );
}

export type RecoveryCodesProps = {
    /** Codes im Klartext, genau einmal vom Server */
    codes: string[];
    /** Nach «Fertig»; der Knopf wird frei, sobald die Person bestätigt, dass die Codes gespeichert sind */
    onDone: () => void;
    className?: string;
};

/** Wiederherstellungscodes: ein Klick kopiert alle, je Zeile ein Code, zum Einfügen in eine Notiz im Passwort-Tresor. */
export function RecoveryCodes({ codes, onDone, className }: RecoveryCodesProps) {
    useUiLanguage();
    const liste = useRef<HTMLUListElement>(null);
    const [state, copy] = useCopy(liste);
    const [gespeichert, setGespeichert] = useState(false);
    return (
        <div data-edx="zweiter-faktor" data-slot="recovery-codes" className={cn('grid grid-cols-1 gap-4', className)}>
            <Alert variant="warning">{tr('Die Codes werden nur jetzt angezeigt. Jeder gilt einmal, falls das Gerät fehlt.')}</Alert>
            <ul ref={liste} aria-label={tr('Wiederherstellungscodes')} translate="no" className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border border-border bg-muted px-4 py-3 font-mono text-sm">
                {codes.map((c) => (
                    <li key={c}>{c}</li>
                ))}
            </ul>
            <div className="grid grid-cols-1 gap-2">
                <Button variant="outline" icon={state === 'copied' ? <CheckSymbol /> : <CopySymbol />} onClick={() => copy(codes.join('\n'))}>
                    {state === 'copied' ? tr('Kopiert') : tr('Alle Codes kopieren')}
                </Button>
                <CopyStatus state={state} />
                <p className="text-sm text-muted-foreground">{tr('Im Passwort-Tresor beim Eintrag dieses Kontos als Notiz einfügen oder aufschreiben und sicher aufbewahren.')}</p>
            </div>
            <Checkbox label={tr('Ich habe die Codes gespeichert.')} checked={gespeichert} onChange={(e) => setGespeichert(e.target.checked)} />
            <Button disabled={!gespeichert} onClick={onDone}>
                {tr('Fertig')}
            </Button>
        </div>
    );
}

/** Ergebnis einer Bestätigung: Meldung bei Fehler oder die Wiederherstellungscodes (leer oder fehlend: keine neuen) */
export type TwoFactorResult = { error: string } | { codes?: string[] };

export type TwoFactorSetupProps = {
    /** Adresse `otpauth://totp/…` vom Server, mit Aussteller und Konto */
    uri: string;
    /** Schlüssel in Base32, derselbe wie in `uri` */
    secret: string;
    /** Prüft den ersten Einmalcode auf dem Server und schaltet den zweiten Faktor ein */
    onConfirm: (code: string) => Promise<TwoFactorResult>;
    /** Richtet einen Passkey ein, siehe `createPasskey`; dessen Ergebnis ohne Erfolg darf unverändert zurück. Fehlt sie, wird keiner angeboten. */
    onPasskey?: () => Promise<TwoFactorResult | PasskeyFailure>;
    /** Ersetzt den Hinweis zu geteilten Geräten, z. B. für Lernende ohne den Weg übers Telefon (PL3) */
    sharedDeviceHint?: ReactNode;
    /** Nach dem Einrichten bzw. nachdem die Codes gespeichert sind */
    onDone: () => void;
    /** Ebene der Überschriften (Vorgabe 2) */
    level?: 2 | 3;
    className?: string;
};

const FEHLER = 'Einrichten nicht möglich. Bitte später nochmals versuchen.';
const PASSKEY_FEHLER = 'Der Passkey wurde nicht eingerichtet: abgebrochen oder auf diesem Gerät nicht möglich.';

export function TwoFactorSetup({ uri, secret, onConfirm, onPasskey, sharedDeviceHint, onDone, level = 2, className }: TwoFactorSetupProps) {
    useUiLanguage();
    const H = `h${level}` as 'h2';
    const [code, setCode] = useState('');
    const [codes, setCodes] = useState<string[] | null>(null);
    const [laeuft, setLaeuft] = useState<'code' | 'passkey' | null>(null);
    const [fehler, setFehler] = useState<{ ort: 'code' | 'passkey'; text: string } | null>(null);
    const schluessel = useRef<HTMLElement>(null);
    const feld = useRef<HTMLInputElement>(null);
    const titel = useRef<HTMLHeadingElement>(null);
    const [state, copy] = useCopy(schluessel);
    const kannPasskey = usePasskeySupport();
    const hinweisId = useId();
    const roh = secret.replace(/\s/g, '');
    // nur otpauth: verlinken, nie eine andere Adresse
    const tresor = uri.startsWith('otpauth://') ? uri : undefined;

    useEffect(() => {
        if (codes) titel.current?.focus();
    }, [codes]);

    const ausfuehren = async (ort: 'code' | 'passkey', los: () => Promise<TwoFactorResult | PasskeyFailure>) => {
        if (laeuft) return;
        setLaeuft(ort);
        setFehler(null);
        let ergebnis: TwoFactorResult | undefined;
        const holen = async () => {
            const r = await los();
            if (isPasskeyFailure(r)) return passkeyFailureText(r);
            ergebnis = r;
            return 'error' in r ? r.error : undefined;
        };
        const meldung = await (ort === 'code' ? runCheck(holen, tr(FEHLER)) : runPasskey(holen, tr(PASSKEY_FEHLER)));
        setLaeuft(null);
        if (meldung) {
            setFehler({ ort, text: meldung });
            if (ort === 'code') {
                setCode('');
                requestAnimationFrame(() => feld.current?.focus());
            }
            return;
        }
        // ohne Ergebnis und ohne Meldung: von der Person abgebrochen
        if (!ergebnis) return;
        const neue = 'codes' in ergebnis ? ergebnis.codes : undefined;
        if (neue?.length) setCodes(neue);
        else onDone();
    };

    if (codes) {
        return (
            <section data-edx="zweiter-faktor" data-slot="two-factor-setup" className={cn('grid grid-cols-1 gap-4', className)}>
                <H ref={titel} tabIndex={-1} className="text-lg font-semibold outline-none">
                    {tr('Wiederherstellungscodes speichern')}
                </H>
                <RecoveryCodes codes={codes} onDone={onDone} />
            </section>
        );
    }

    return (
        <div data-edx="zweiter-faktor" data-slot="two-factor-setup" className={cn('grid grid-cols-1 gap-6', className)}>
            {onPasskey && kannPasskey && (
                <>
                    <section className="grid grid-cols-1 gap-3">
                        <H className="text-lg font-semibold">{tr('Passkey (empfohlen)')}</H>
                        <p className="text-sm">{tr('Anmelden mit Fingerabdruck, Gesicht oder PIN des Geräts, ohne Code. Fingerabdruck und Gesicht bleiben auf dem Gerät.')}</p>
                        {/* Geteilte Geräte erkennt das Modul nicht (PP4, #510): Hinweis vor dem Knopf und an ihm angesagt */}
                        <Alert id={hinweisId}>{sharedDeviceHint ?? tr('Auf Geräten, die mehrere Personen nutzen, keinen Passkey speichern. Stattdessen das eigene Telefon oder einen Sicherheitsschlüssel wählen.')}</Alert>
                        <p className="text-sm text-muted-foreground">{tr('Synchronisierte Passkeys liegen beim Anbieter des Geräts oder des Passwort-Tresors.')}</p>
                        {fehler?.ort === 'passkey' && (
                            <Alert variant="destructive" announce>
                                {fehler.text}
                            </Alert>
                        )}
                        <Button loading={laeuft === 'passkey'} disabled={laeuft === 'code'} icon={<KeySymbol />} aria-describedby={hinweisId} onClick={() => ausfuehren('passkey', onPasskey)}>
                            {tr('Passkey einrichten')}
                        </Button>
                    </section>
                    <OrDivider />
                </>
            )}
            <section className="grid grid-cols-1 gap-4">
                <H className="text-lg font-semibold">{tr('Einmalcode')}</H>
                <div className="grid grid-cols-1 gap-2">
                    <p className="text-sm">{tr('1. QR-Code mit der Authenticator-App oder dem Passwort-Tresor scannen.')}</p>
                    <QrCode value={uri} label={tr('QR-Code zum Einrichten des Einmalcodes')} className="justify-self-center" />
                </div>
                <div className="grid grid-cols-1 gap-2">
                    <p className="text-sm">{tr('Oder diesen Schlüssel im Passwort-Tresor eintragen, Feld «Einmalcode» oder «TOTP»:')}</p>
                    <code ref={schluessel} translate="no" className="rounded-md border border-border bg-muted px-3 py-2 text-center font-mono text-sm break-words">
                        {roh.match(/.{1,4}/g)?.join(' ')}
                    </code>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" className="flex-1" icon={state === 'copied' ? <CheckSymbol /> : <CopySymbol />} onClick={() => copy(roh)}>
                            {state === 'copied' ? tr('Kopiert') : tr('Schlüssel kopieren')}
                        </Button>
                        {tresor && (
                            <a href={tresor} className={buttonClasses({ variant: 'outline', className: 'flex-1' })}>
                                <ExternalLinkSymbol />
                                {tr('Im Tresor öffnen')}
                            </a>
                        )}
                    </div>
                    <CopyStatus state={state} />
                </div>
                <form
                    className="grid grid-cols-1 gap-4"
                    onSubmit={(e: FormEvent) => {
                        e.preventDefault();
                        void ausfuehren('code', () => onConfirm(code));
                    }}
                >
                    <Field label={tr('2. Einmalcode zur Bestätigung eingeben')} required error={fehler?.ort === 'code' ? fehler.text : undefined}>
                        <OneTimeCodeInput ref={feld} name="code" value={code} onValueChange={setCode} />
                    </Field>
                    <Button type="submit" variant={onPasskey && kannPasskey ? 'secondary' : 'default'} loading={laeuft === 'code'} disabled={code.length < 6 || laeuft === 'passkey'}>
                        {tr('Bestätigen')}
                    </Button>
                </form>
            </section>
        </div>
    );
}
