import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { Dialog } from './dialog';
import { CloudCheckSymbol, DownloadSymbol, ErrorSymbol, RefreshSymbol, SpinnerSymbol, WarningSymbol, WifiOffSymbol } from './symbols';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Abgleich» und «App installieren» (KONZEPT-BAUSTEINE 2.67, #186, DS32).
 * Herkunft: Prototypen EduKSX-Time (Offline-Buchungen, PWA), EduKSX-Sign (Abgleich mit der Cloud-Ablage);
 * INTRANET (App installieren mit Anleitung für iPhone).
 * - `SyncStatus`: ein Zustand, immer Symbol und Text, in der Kopfzeile oder am Formular:
 *   **Gespeichert** (mit Zeit) · **Wird gespeichert …** · **Offline – n Änderungen warten** · **Konflikt** (mit
 *   «Lösen») · **Fehler** (mit «Erneut versuchen»). Wechsel werden höflich angesagt (`aria-live="polite"`), Fehler
 *   und Konflikt bestimmt. Nie stilles Verwerfen: Was offline erfasst wurde, bleibt bis zum Abgleich sichtbar.
 * - `InstallAppButton`: nur sichtbar, wenn der Browser die Installation anbietet (`beforeinstallprompt`) oder auf iPhone/
 *   iPad (dort Dialog mit Anleitung «Teilen › Zum Home-Bildschirm»). Bereits installiert → nichts.
 */

export type SyncState = 'saved' | 'saving' | 'offline' | 'conflict' | 'error';

export type SyncStatusProps = {
    state: SyncState;
    /** «10:20» bei `saved` */
    savedAt?: string;
    /** wartende Änderungen bei `offline` */
    pending?: number;
    onRetry?: () => void;
    onResolve?: () => void;
    /** nur Symbol, Text als Tooltip/Bildschirmleser (Kopfzeile auf dem Handy) */
    compact?: boolean;
    className?: string;
};

export function syncText(state: SyncState, savedAt?: string, pending = 0): string {
    switch (state) {
        case 'saved':
            return savedAt ? tr('Gespeichert um {0}', savedAt) : tr('Gespeichert');
        case 'saving':
            return tr('Wird gespeichert …');
        case 'offline':
            return pending > 0 ? tr('Offline – {0} {1}', pending, pending === 1 ? tr('Änderung wartet') : tr('Änderungen warten')) : tr('Offline');
        case 'conflict':
            return tr('Konflikt beim Abgleich');
        case 'error':
            return tr('Speichern fehlgeschlagen');
    }
}

const SYMBOL: Record<SyncState, { icon: ReactNode; cls: string }> = {
    saved: { icon: <CloudCheckSymbol className="size-4" />, cls: 'text-muted-foreground' },
    saving: { icon: <SpinnerSymbol className="size-4 animate-spin motion-reduce:animate-none" />, cls: 'text-muted-foreground' },
    offline: { icon: <WifiOffSymbol className="size-4" />, cls: 'text-warning' },
    conflict: { icon: <WarningSymbol className="size-4" />, cls: 'text-warning' },
    error: { icon: <ErrorSymbol className="size-4" />, cls: 'text-destructive-foreground' },
};

export function SyncStatus({ state, savedAt, pending = 0, onRetry, onResolve, compact = false, className }: SyncStatusProps) {
    useUiLanguage();
    const text = syncText(state, savedAt, pending);
    const dringend = state === 'error' || state === 'conflict';
    return (
        <span data-edx="abgleich" data-slot="sync-status" data-state={state} className={cn('inline-flex flex-wrap items-center gap-2 text-sm', className)}>
            <span role={dringend ? 'alert' : 'status'} aria-live={dringend ? 'assertive' : 'polite'} className={cn('inline-flex items-center gap-1.5', SYMBOL[state].cls)} title={compact ? text : undefined}>
                {SYMBOL[state].icon}
                <span className={compact ? 'sr-only' : undefined}>{text}</span>
            </span>
            {state === 'error' && onRetry && (
                <Button size="sm" variant="outline" icon={<RefreshSymbol />} onClick={onRetry}>
                    {tr('Erneut versuchen')}
                </Button>
            )}
            {state === 'conflict' && onResolve && (
                <Button size="sm" variant="outline" onClick={onResolve}>
                    {tr('Lösen')}
                </Button>
            )}
        </span>
    );
}

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

function istIos(): boolean {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function istInstalliert(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export type InstallAppButtonProps = {
    /** Name der App, z. B. «EduKSX-Time» */
    appName: string;
    /** zum Testen: Plattform erzwingen */
    forcePlatform?: 'ios' | 'prompt';
    className?: string;
};

export function InstallAppButton({ appName, forcePlatform, className }: InstallAppButtonProps) {
    useUiLanguage();
    const [angebot, setAngebot] = useState<InstallPrompt | null>(null);
    const [anleitung, setAnleitung] = useState(false);
    const [fertig, setFertig] = useState(istInstalliert);
    useEffect(() => {
        const vor = (e: Event) => {
            e.preventDefault();
            setAngebot(e as InstallPrompt);
        };
        const nach = () => setFertig(true);
        window.addEventListener('beforeinstallprompt', vor);
        window.addEventListener('appinstalled', nach);
        return () => {
            window.removeEventListener('beforeinstallprompt', vor);
            window.removeEventListener('appinstalled', nach);
        };
    }, []);
    const ios = forcePlatform === 'ios' || (!forcePlatform && istIos());
    if (fertig || (!ios && !angebot && forcePlatform !== 'prompt')) return null;
    const klick = async () => {
        if (ios) return setAnleitung(true);
        if (!angebot) return;
        await angebot.prompt();
        const r = await angebot.userChoice;
        if (r.outcome === 'accepted') setFertig(true);
        setAngebot(null);
    };
    return (
        <>
            <Button data-edx="abgleich" variant="outline" size="sm" icon={<DownloadSymbol />} onClick={klick} className={className} data-slot="install-app">
                {tr('App installieren')}
            </Button>
            <Dialog open={anleitung} onOpenChange={setAnleitung} title={tr('{0} auf dem Home-Bildschirm', appName)} description={tr('Auf iPhone und iPad geht das über Safari.')}>
                <ol className="list-decimal space-y-2 pl-5 text-sm">
                    <li>{tr('Unten in Safari auf «Teilen» tippen (Quadrat mit Pfeil nach oben).')}</li>
                    <li>{tr('«Zum Home-Bildschirm» wählen.')}</li>
                    <li>{tx('Mit «Hinzufügen» bestätigen. {0} startet dann wie eine App.', appName)}</li>
                </ol>
            </Dialog>
        </>
    );
}
