import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { EyeOffSymbol, EyeSymbol, LockSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Geschützter Wert» (Fachbausteine, KONZEPT-BAUSTEINE 2.86, KONZEPT-OBERFLAECHE 3.5): heikle Angaben erscheinen erst
 * nach «Anzeigen». Der Wert kommt erst dann vom Server (`onReveal`) und steht vorher nirgends in der Seite. Recht prüfen und
 * das Anzeigen protokollieren ist Sache des Servers, nie des Bausteins.
 */

export type ProtectedValueProps = {
    /** Name der Angabe, z. B. «AHV-Nummer» */
    label: string;
    /** Holt den Wert beim Server; dort wird das Recht geprüft und das Anzeigen protokolliert */
    onReveal: () => Promise<ReactNode>;
    /** false: «Keine Berechtigung» statt Knopf */
    allowed?: boolean;
    /** Grund oder nächster Schritt ohne Berechtigung, z. B. «Nur für die Schulleitung» */
    deniedHint?: ReactNode;
    /** Hinweis neben dem Knopf, z. B. «Das Anzeigen wird protokolliert.» */
    notice?: ReactNode;
    /** Verbirgt den Wert nach so vielen Sekunden wieder; 0 = erst auf Wunsch. Vorgabe 60. */
    hideAfter?: number;
    className?: string;
};

type Zustand = { art: 'verborgen' } | { art: 'laedt' } | { art: 'fehler' } | { art: 'sichtbar'; wert: ReactNode };

export function ProtectedValue({ label, onReveal, allowed = true, deniedHint, notice = tr('Das Anzeigen wird protokolliert.'), hideAfter = 60, className }: ProtectedValueProps) {
    useUiLanguage();
    const [z, setZ] = useState<Zustand>({ art: 'verborgen' });
    const lauf = useRef(0);
    const hinweisId = useId();
    const verbergen = () => {
        lauf.current += 1;
        setZ({ art: 'verborgen' });
    };
    // Antwort nach dem Verlassen verfällt; ohne Recht bleibt nichts stehen
    useEffect(() => () => void (lauf.current += 1), []);
    useEffect(() => {
        if (!allowed) verbergen();
    }, [allowed]);
    useEffect(() => {
        if (z.art !== 'sichtbar' || hideAfter <= 0) return;
        const t = window.setTimeout(verbergen, hideAfter * 1000);
        return () => window.clearTimeout(t);
    }, [z.art, hideAfter]);

    const anzeigen = async () => {
        const nr = ++lauf.current;
        setZ({ art: 'laedt' });
        try {
            const wert = await onReveal();
            if (nr === lauf.current) setZ({ art: 'sichtbar', wert });
        } catch {
            if (nr === lauf.current) setZ({ art: 'fehler' });
        }
    };

    if (!allowed)
        return (
            <span data-edx="geschuetzter-wert" data-slot="protected-value" data-state="denied" className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground', className)}>
                <LockSymbol className="size-4 shrink-0" />
                <span>{tr('Keine Berechtigung')}{deniedHint ? <> · {deniedHint}</> : null}</span>
            </span>
        );
    const sichtbar = z.art === 'sichtbar';
    return (
        <span data-edx="geschuetzter-wert" data-slot="protected-value" data-state={sichtbar ? 'revealed' : 'hidden'} className={cn('inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm', className)}>
            {sichtbar ? (
                <span className="min-w-0 break-words tabular-nums">{z.wert}</span>
            ) : (
                <span className="text-muted-foreground">
                    <span aria-hidden="true">••••••</span>
                    <span className="sr-only">{label} {tr('verborgen')}</span>
                </span>
            )}
            <Button
                variant="outline"
                size="sm"
                icon={sichtbar ? <EyeOffSymbol /> : <EyeSymbol />}
                loading={z.art === 'laedt'}
                aria-label={sichtbar ? tr('Verbergen: {0}', label) : tr('Anzeigen: {0}', label)}
                aria-describedby={notice && !sichtbar ? hinweisId : undefined}
                onClick={sichtbar ? verbergen : () => void anzeigen()}
            >
                {sichtbar ? tr('Verbergen') : tr('Anzeigen')}
            </Button>
            {notice && !sichtbar && (
                <span id={hinweisId} className="text-xs text-muted-foreground">
                    {notice}
                </span>
            )}
            {/* Nur der Zustand wird angesagt, nie der Wert: Er würde sonst ungefragt laut vorgelesen. */}
            <span role="status" className="sr-only">
                {sichtbar ? tr('{0} wird angezeigt', label) : ''}
            </span>
            {z.art === 'fehler' && (
                <span role="alert" className="text-destructive-foreground">
                    {tr('Konnte nicht geladen werden. Bitte nochmals versuchen.')}
                </span>
            )}
        </span>
    );
}
