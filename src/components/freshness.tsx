import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { buttonClasses } from './button';

/*
 * Baustein «Erneute Bestätigung», Ablauf (KONZEPT-BAUSTEINE 2.95, #506): Hinweis, bevor und nachdem eine Bestätigung mit Passkey oder Code
 * abläuft, wenn sie ausserhalb der Seite geschieht (Anmeldedienst). Für die Bestätigung im Fenster: `StepUpDialog`.
 * - Ob ein Schritt erlaubt ist, entscheidet allein der Server. `canChange` ist nur eine Anzeigehilfe für Knöpfe.
 * - Die Restzeit rechnet mit der Uhr des Servers; geht die Uhr des Geräts falsch, stimmt sie trotzdem.
 * - Der Baustein kennt weder Router noch Anmeldedienst, speichert nichts und hängt nichts an die Adresse an.
 * - Der Fokus springt nie: Der Hinweis wird nur höflich angesagt.
 */

/** Abstand der Geräteuhr zum Server in Sekunden. Der kleinste Wert ist der genaueste: Alte Angaben aus dem Verlauf machen ihn nur grösser. */
let offset: number | null = null;
/** Geräteuhr minus Laufzeit beim Messen; ändert sich das, wurde die Uhr verstellt oder das Gerät hat geschlafen */
let measured = 0;

const clock = () => Date.now() / 1000;
const drift = () => (Date.now() - performance.now()) / 1000;
const shifted = () => offset !== null && Math.abs(drift() - measured) > 30;

export type FreshnessOptions = {
    /** Zeit des Servers beim Ausliefern der Seite, Sekunden seit 1970 */
    serverNow: number;
    /** Bis wann die letzte Bestätigung gilt, Sekunden seit 1970; `null`, wenn es keine gibt */
    freshUntil: number | null;
    /**
     * Stand neu holen, wenn die Person zur Seite zurückkehrt. Nur die Angaben zur Anmeldung laden, nie die ganze Seite, sonst gehen
     * Eingaben verloren (Inertia: `router.reload({ only: ['auth'] })`).
     */
    onRefresh?: () => void;
    /** So viele Sekunden vor dem Ablauf erscheint der Hinweis; Vorgabe 120 */
    warnBefore?: number;
};

/** `fresh` gültig, `ending` läuft bald ab, `lapsed` auf dieser Seite abgelaufen, `required` noch keine gültige */
export type FreshnessState = 'fresh' | 'ending' | 'lapsed' | 'required';

export type Freshness = {
    state: FreshnessState;
    secondsLeft: number;
    /** Anzeigehilfe: ändernde Schritte sind voraussichtlich möglich. Der Server prüft trotzdem jeden Schritt. */
    canChange: boolean;
};

/** Einmal je Seite aufrufen und das Ergebnis an `FreshnessNotice` und die Knöpfe geben. */
export function useFreshness({ serverNow, freshUntil, onRefresh, warnBefore = 120 }: FreshnessOptions): Freshness {
    const [now, setNow] = useState(serverNow);
    const [wasFresh, setWasFresh] = useState(false);
    const secondsLeft = freshUntil === null ? 0 : Math.max(0, Math.floor(freshUntil - now));
    const ending = secondsLeft <= warnBefore;
    if (secondsLeft > 0 && !wasFresh) setWasFresh(true);

    useLayoutEffect(() => {
        const next = clock() - serverNow;
        if (offset === null || shifted() || next < offset) {
            offset = next;
            measured = drift();
        }
        const tick = () => setNow(clock() - (offset ?? 0));
        tick();
        const timer = window.setInterval(tick, 5000);
        return () => window.clearInterval(timer);
    }, [serverNow, freshUntil]);

    const refresh = useRef(onRefresh);
    useEffect(() => {
        refresh.current = onRefresh;
    });
    const last = useRef(0);
    const back = useCallback(() => {
        if (document.visibilityState === 'hidden' || Date.now() - last.current < 2000) return;
        setNow(clock() - (offset ?? 0));
        if (!ending && !shifted()) return;
        // `focus` und `visibilitychange` kommen zusammen: einmal fragen genügt
        last.current = Date.now();
        refresh.current?.();
    }, [ending]);
    useEffect(() => {
        window.addEventListener('focus', back);
        document.addEventListener('visibilitychange', back);
        return () => {
            window.removeEventListener('focus', back);
            document.removeEventListener('visibilitychange', back);
        };
    }, [back]);

    return { state: secondsLeft > 0 ? (ending ? 'ending' : 'fresh') : wasFresh ? 'lapsed' : 'required', secondsLeft, canChange: secondsLeft > 0 };
}

/** Eigene Herkunft oder `https:`, nie mit Zugangsdaten; sonst `null` */
function safeHref(href: string): string | null {
    if (!URL.canParse(href, window.location.href)) return null;
    const url = new URL(href, window.location.href);
    return (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === window.location.origin)) && !url.username && !url.password ? href : null;
}

export type FreshnessNoticeProps = {
    /** Aus `useFreshness` */
    freshness: Freshness;
    /** Adresse der Bestätigung, vom Modul. Ohne Eingaben und ohne Angaben zur Seite, höchstens der Pfad für die Rückkehr. */
    href: string;
    /** Offene Eingaben: auch die erste Bestätigung im neuen Tab. Läuft eine Bestätigung ab, geschieht das immer. */
    unsaved?: boolean;
    /** Wie lange eine Bestätigung gilt, in Minuten; für den erklärenden Satz */
    validMinutes?: number;
    /** Eigener Satz statt der Vorgabe */
    children?: ReactNode;
    className?: string;
};

export function FreshnessNotice({ freshness: { state }, href, unsaved = false, validMinutes, children, className }: FreshnessNoticeProps) {
    useUiLanguage();
    const neuerTab = unsaved || state !== 'required';
    const link = safeHref(href);
    return (
        // Bleibt stehen, damit Bildschirmleser den Hinweis und sein Ende ansagen
        <div role="status" data-edx="erneute-bestaetigung" data-slot="freshness-notice" data-state={state} className={cn('empty:hidden', className)}>
            {state !== 'fresh' && (
                <Alert
                    variant={state === 'ending' ? 'info' : 'warning'}
                    title={state === 'ending' ? tr('Die Bestätigung läuft bald ab') : state === 'lapsed' ? tr('Die Bestätigung ist abgelaufen') : tr('Zum Ändern bitte bestätigen')}
                    action={
                        link && (
                            <a href={link} target={neuerTab ? '_blank' : undefined} rel="noopener noreferrer" className={buttonClasses({ size: 'sm' })}>
                                {neuerTab ? tr('In neuem Tab bestätigen') : tr('Jetzt bestätigen')}
                            </a>
                        )
                    }
                >
                    {children ??
                        (neuerTab
                            ? tr('Ihre Eingaben auf dieser Seite bleiben stehen. Kommen Sie nach der Bestätigung hierher zurück.')
                            : validMinutes
                              ? tr('Ansehen geht auch ohne. Nach der Bestätigung können Sie {0} Minuten lang ändern.', validMinutes)
                              : tr('Ansehen geht auch ohne. Nach der Bestätigung können Sie ändern.'))}
                </Alert>
            )}
        </div>
    );
}
