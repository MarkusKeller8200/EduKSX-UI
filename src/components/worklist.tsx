import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { ButtonRow } from './button-row';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine «Liste nacheinander abarbeiten» (KONZEPT-BAUSTEINE 2.90, #457):
 * - `WorklistBar`: Leiste unten mit Stand, «Zur Liste», «Überspringen» und «… und nächster Eintrag», über der Fusszeile.
 * - `WorklistItem`: Rahmen um den aktuellen Eintrag. Beim Wechsel beginnt der Inhalt neu (offene Eingaben wandern nicht mit). Beim
 *   Start und bei jedem Wechsel geht der Fokus auf die Überschrift, damit Bildschirmleser den neuen Eintrag nennen.
 * Die Reihenfolge kommt aus `useWorklist()` oder `worklistStep()`.
 */

/** So lange sind Hauptaktion und «Überspringen» nach Klick und Wechsel gesperrt: länger als ein Doppelklick (Windows höchstens 900 ms, üblich 500 ms) */
const SPERRE_MS = 900;

export type WorklistBarProps = {
    /** aktueller Eintrag; ein Wechsel sperrt die Knöpfe kurz gegen Doppelklick */
    itemId: string;
    /** noch offene Einträge, der aktuelle zählt mit */
    remaining: number;
    /** Text zum Stand, Vorgabe «Noch 12 zu prüfen» */
    remainingText?: string;
    /** letzter offener Eintrag: die Hauptaktion heisst «… und zur Liste» */
    last: boolean;
    /** Entscheid als Wort, z. B. «Bestätigen»; Vorgabe «Erledigt» */
    doneLabel?: string;
    /** Erledigt; ein Promise sperrt die Hauptaktion, bis es fertig ist. Danach wechselt das Modul den Eintrag. Lehnt es ab, steht der Fehler in der Leiste */
    onDone: () => void | Promise<unknown>;
    /** Speichern fehlgeschlagen (`onDone` hat abgelehnt), z. B. zum Protokollieren; die Meldung zeigt die Leiste */
    onError?: (fehler: unknown) => void;
    onSkip: () => void;
    onList: () => void;
    saving?: boolean;
    /** Hauptaktion gesperrt, mit Grund, z. B. «Zuerst Einteilung wählen» */
    disabledReason?: string;
    /** weitere Knöpfe links, z. B. «Mit Rückfrage» */
    extra?: ReactNode;
    /** Bleibt beim Scrollen unten sichtbar, über einer klebenden `AppFooter` (Vorgabe: ja) */
    sticky?: boolean;
    className?: string;
};

export function WorklistBar({ itemId, remaining, remainingText, last, doneLabel = tr('Erledigt'), onDone, onError, onSkip, onList, saving = false, disabledReason, extra, sticky = true, className }: WorklistBarProps) {
    useUiLanguage();
    const id = useId();
    const [laeuft, setLaeuft] = useState(false);
    // Eintrag, dessen Speichern fehlgeschlagen ist; beim Wechsel verschwindet die Meldung
    const [fehlerBei, setFehlerBei] = useState<string | null>(null);
    // Ref statt State: Der zweite Klick eines Doppelklicks kommt vor dem nächsten Zeichnen
    const gesperrtBis = useRef(0);
    const unterwegs = useRef(false);
    const vorher = useRef(itemId);
    useEffect(() => {
        if (vorher.current === itemId) return;
        vorher.current = itemId;
        gesperrtBis.current = Date.now() + SPERRE_MS;
    }, [itemId]);
    const erledigt = async () => {
        if (disabledReason || saving || unterwegs.current || Date.now() < gesperrtBis.current) return;
        gesperrtBis.current = Date.now() + SPERRE_MS;
        setFehlerBei(null);
        const ergebnis = onDone();
        if (!(ergebnis instanceof Promise)) return;
        unterwegs.current = true;
        setLaeuft(true);
        try {
            await ergebnis;
        } catch (fehler) {
            setFehlerBei(itemId);
            onError?.(fehler);
        } finally {
            unterwegs.current = false;
            setLaeuft(false);
        }
    };
    const ueberspringen = () => {
        if (Date.now() < gesperrtBis.current) return;
        gesperrtBis.current = Date.now() + SPERRE_MS;
        onSkip();
    };
    // Der zweite Klick eines Doppelklicks holt sonst den Fokus vom neuen Eintrag zurück
    const fokusLassen = (e: MouseEvent) => {
        if (Date.now() < gesperrtBis.current) e.preventDefault();
    };
    const beschaeftigt = saving || laeuft;
    return (
        <section
            data-edx="abarbeiten"
            data-slot="worklist-bar"
            aria-label={tr('Liste abarbeiten')}
            className={cn(
                'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border bg-background py-3',
                sticky && 'sticky bottom-[var(--app-footer-height,0px)] z-(--layer-raised)',
                className,
            )}
        >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p role="status" className="text-sm font-medium tabular-nums">
                    {remainingText ?? tr('Noch {0} zu prüfen', remaining)}
                </p>
                {extra}
            </div>
            <div className="ml-auto grid gap-1.5 max-sm:w-full">
                <ButtonRow>
                    <Button variant="ghost" disabled={beschaeftigt} onClick={onList}>
                        {tr('Zur Liste')}
                    </Button>
                    <Button variant="outline" disabled={beschaeftigt} onMouseDown={fokusLassen} onClick={ueberspringen}>
                        {tr('Überspringen')}
                    </Button>
                    <Button
                        loading={beschaeftigt}
                        aria-disabled={beschaeftigt || Boolean(disabledReason) || undefined}
                        aria-describedby={disabledReason ? id : undefined}
                        onMouseDown={fokusLassen}
                        onClick={() => void erledigt()}
                    >
                        {last ? tr('{0} und zur Liste', doneLabel) : tr('{0} und nächster Eintrag', doneLabel)}
                    </Button>
                </ButtonRow>
                {fehlerBei === itemId && (
                    <p role="alert" className="text-sm font-medium text-destructive-foreground sm:text-right">
                        {tr('Speichern fehlgeschlagen')}. {tr('Bitte nochmals versuchen.')}
                    </p>
                )}
                {disabledReason && (
                    <p id={id} className="text-sm text-muted-foreground sm:text-right">
                        {disabledReason}
                    </p>
                )}
            </div>
        </section>
    );
}

export type WorklistItemProps = {
    itemId: string;
    title: ReactNode;
    /** Überschriftenebene (Vorgabe 2) */
    level?: 1 | 2 | 3;
    children: ReactNode;
    className?: string;
};

export function WorklistItem({ itemId, title, level = 2, children, className }: WorklistItemProps) {
    const kopf = useRef<HTMLHeadingElement>(null);
    const rahmen = useRef<HTMLElement>(null);
    const vorher = useRef<string | null>(null);
    const titelId = useId();
    useEffect(() => {
        if (vorher.current === itemId) return;
        const start = vorher.current === null;
        vorher.current = itemId;
        // Beim Start behält ein Feld mit `autoFocus` den Fokus
        if (start && rahmen.current?.contains(document.activeElement)) return;
        kopf.current?.focus();
    }, [itemId]);
    const H = `h${level}` as 'h2';
    return (
        <section ref={rahmen} data-edx="abarbeiten" data-slot="worklist-item" aria-labelledby={titelId} className={cn('grid gap-4', className)}>
            <H ref={kopf} id={titelId} tabIndex={-1} className="scroll-mt-(--kopf-hoehe) typo-h3 text-foreground outline-none">
                {title}
            </H>
            <div key={itemId}>{children}</div>
        </section>
    );
}
