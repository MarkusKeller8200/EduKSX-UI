import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { ErrorSymbol, InfoSymbol, SuccessSymbol, WarningSymbol, XSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Meldungen & Dialoge», Teil «kurze Meldung» (Toast, KONZEPT-BAUSTEINE 2.16): bestätigt eine Aktion, ohne
 * die Arbeit zu unterbrechen («Gespeichert»). Unten rechts (Handy: unten über die Breite), höchstens drei zugleich,
 * neueste unten. Verschwindet nach 6 s; bei Maus oder Fokus darauf hält die Zeit an (WCAG 2.2.1). Fehler bleiben, bis
 * sie geschlossen werden. Immer mit Symbol und Text. Nie der einzige Ort einer wichtigen Angabe.
 */

export type ToastVariant = 'info' | 'success' | 'warning' | 'destructive';
export type ToastInput = { title: ReactNode; description?: ReactNode; variant?: ToastVariant; /** z. B. «Rückgängig» */ action?: { label: string; onClick: () => void }; /** ms; 0 = bleibt */ duration?: number };
type Eintrag = ToastInput & { id: number };

const VARIANTS: Record<ToastVariant, { Symbol: typeof InfoSymbol; icon: string; label: string }> = texts({
    info: { Symbol: InfoSymbol, icon: 'text-info', label: 'Hinweis' },
    success: { Symbol: SuccessSymbol, icon: 'text-success', label: 'Erfolg' },
    warning: { Symbol: WarningSymbol, icon: 'text-warning', label: 'Warnung' },
    destructive: { Symbol: ErrorSymbol, icon: 'text-destructive-foreground', label: 'Fehler' },
});

export const TOAST_DURATION_DEFAULT = 6000;
const MAX = 3;

type ToastContext = { toast: (t: ToastInput) => number; dismiss: (id: number) => void };
const Ctx = createContext<ToastContext | null>(null);

/** Kurze Meldungen zeigen: `const { toast } = useToast(); toast({ title: 'Gespeichert', variant: 'success' })`. */
export function useToast(): ToastContext {
    const c = useContext(Ctx);
    if (!c) throw new Error('useToast braucht <ToastProvider> um die App.');
    return c;
}

/** Einmal um die App legen; zeigt die Meldungen in einem benannten Bereich («Meldungen»). */
export function ToastProvider({ children, label = tr('Meldungen') }: { children: ReactNode; label?: string }) {
    useUiLanguage();
    const [liste, setListe] = useState<Eintrag[]>([]);
    const naechste = useRef(1);
    const dismiss = useCallback((id: number) => setListe((l) => l.filter((t) => t.id !== id)), []);
    const toast = useCallback((t: ToastInput) => {
        const id = naechste.current++;
        setListe((l) => [...l, { ...t, id }].slice(-MAX));
        return id;
    }, []);
    const wert = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);
    // Ebenen (#142): Ein offener Dialog (showModal) liegt in der obersten Ebene des Browsers, über jedem z-index. Damit
    // Meldungen trotzdem über allem liegen, ist der Bereich ein Popover (manual) und wird bei jeder neuen Meldung neu
    // nach oben gelegt. Ohne Popover-API (ältere Browser, Tests) gilt der Token-Wert z-(--layer-toast).
    const bereich = useRef<HTMLElement>(null);
    const letzte = liste.at(-1)?.id;
    useLayoutEffect(() => {
        const el = bereich.current;
        if (!el || typeof el.showPopover !== 'function') return;
        try {
            if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
            if (el.matches(':popover-open')) el.hidePopover();
            el.showPopover();
        } catch {
            /* Popover nicht möglich: Token-Wert gilt */
        }
    }, [letzte]);
    return (
        <Ctx.Provider value={wert}>
            {children}
            <section
                data-edx="meldungen"
                ref={bereich}
                aria-label={label}
                data-slot="toaster"
                className="pointer-events-none fixed inset-x-0 top-auto bottom-0 z-(--layer-toast) m-0 flex h-auto w-auto flex-col items-stretch gap-2 overflow-visible border-0 bg-transparent p-4 text-inherit sm:inset-x-auto sm:right-0 sm:w-96"
            >
                {liste.map((t) => (
                    <ToastItem key={t.id} eintrag={t} onDismiss={() => dismiss(t.id)} />
                ))}
            </section>
        </Ctx.Provider>
    );
}

function ToastItem({ eintrag, onDismiss }: { eintrag: Eintrag; onDismiss: () => void }) {
    useUiLanguage();
    const variant = eintrag.variant ?? 'info';
    const v = VARIANTS[variant];
    const dauer = eintrag.duration ?? (variant === 'destructive' ? 0 : TOAST_DURATION_DEFAULT);
    const [pause, setPause] = useState(false);
    useEffect(() => {
        if (dauer <= 0 || pause) return;
        const t = setTimeout(onDismiss, dauer);
        return () => clearTimeout(t);
    }, [dauer, pause, onDismiss]);
    return (
        <div
            data-edx="meldungen"
            data-slot="toast"
            data-variant={variant}
            role={variant === 'destructive' || variant === 'warning' ? 'alert' : 'status'}
            onMouseEnter={() => setPause(true)}
            onMouseLeave={() => setPause(false)}
            onFocus={() => setPause(true)}
            onBlur={() => setPause(false)}
            className={cn('pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-popover p-4 text-sm text-popover-foreground shadow-lg')}
        >
            <v.Symbol className={cn('mt-0.5 size-5 shrink-0', v.icon)} />
            <div className="grid min-w-0 flex-1 gap-1">
                <p className="font-semibold">
                    <span className="sr-only">{v.label}: </span>
                    {eintrag.title}
                </p>
                {eintrag.description && <p className="text-muted-foreground">{eintrag.description}</p>}
                {eintrag.action && (
                    <button
                        type="button"
                        className="mt-1 justify-self-start text-sm font-medium text-link underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={() => {
                            eintrag.action!.onClick();
                            onDismiss();
                        }}
                    >
                        {eintrag.action.label}
                    </button>
                )}
            </div>
            <IconButton label={tr('Meldung schliessen')} icon={<XSymbol />} size="icon-sm" className="-m-1.5" onClick={onDismiss} />
        </div>
    );
}
