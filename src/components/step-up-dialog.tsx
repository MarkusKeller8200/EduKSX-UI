import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { tr, useUiLanguage } from '../lib/i18n';
import { OneTimeCodeForm, type OneTimeCodeFormProps } from './auth';
import { Dialog } from './dialog';
import { ShieldCheckSymbol } from './symbols';

/*
 * Baustein «Erneute Bestätigung» (KONZEPT-BAUSTEINE 2.95, #476): Fenster über der Seite mit Einmalcode, wahlweise Passkey.
 * - Ob eine Bestätigung nötig ist, entscheidet allein der Server. Der Baustein fragt nur und meldet die Antwort zurück.
 * - Die Seite darunter bleibt stehen, ihre Eingaben auch. Weder Code noch Eingaben werden gespeichert oder weitergegeben: Der
 *   Code lebt nur im Fenster, geht an `onConfirm` und ist nach Fehler, Abbruch und Bestätigung weg.
 * - Nach dem Schliessen kehrt der Fokus zum Auslöser zurück.
 */

export type StepUpDialogProps = Pick<OneTimeCodeFormProps, 'onPasskey' | 'recovery'> & {
    open: boolean;
    /** Prüft den Code auf dem Server; gibt bei Fehler eine Meldung zurück (oder wirft), sonst nichts */
    onConfirm: OneTimeCodeFormProps['onSubmit'];
    /** Der Server hat bestätigt */
    onConfirmed: () => void;
    /** Abgebrochen (Knopf, Esc oder Klick daneben): nichts ändern */
    onCancel: () => void;
    /** Was danach geschieht: Aktion läuft von selbst weiter (`repeat`) oder die Person löst sie nochmals aus (`manual`, Vorgabe) */
    after?: StepUpAfter;
    title?: string;
    /** Eigener Satz statt der Vorgabe zu `after` */
    description?: ReactNode;
};

export type StepUpAfter = 'manual' | 'repeat';

export function StepUpDialog({ open, onConfirm, onConfirmed, onCancel, onPasskey, recovery = false, after = 'manual', title = tr('Mit zweitem Faktor bestätigen'), description }: StepUpDialogProps) {
    useUiLanguage();
    // Antwort einer Prüfung, die nach dem Abbrechen eintrifft, zählt nicht mehr
    const runde = useRef(0);
    useEffect(() => {
        runde.current += 1;
    }, [open]);
    const pruefen = async (weg: () => ReturnType<OneTimeCodeFormProps['onSubmit']>) => {
        const jetzt = runde.current;
        const meldung = await weg();
        if (!meldung && jetzt === runde.current) onConfirmed();
        return meldung;
    };
    return (
        <Dialog
            open={open}
            onOpenChange={(o) => !o && onCancel()}
            title={title}
            description={description ?? (after === 'repeat' ? tr('Danach geht es von selbst weiter. Ihre Eingaben bleiben stehen.') : tr('Noch nicht ausgeführt. Ihre Eingaben bleiben stehen; lösen Sie die Aktion nach der Bestätigung nochmals aus.'))}
            size="sm"
            closeLabel={tr('Abbrechen')}
        >
            <div data-edx="erneute-bestaetigung" data-slot="step-up">
                <OneTimeCodeForm
                    onSubmit={(werte) => pruefen(() => onConfirm(werte))}
                    onPasskey={onPasskey && (() => pruefen(onPasskey))}
                    recovery={recovery}
                    submitLabel={tr('Bestätigen')}
                    passkeyLabel={tr('Mit Passkey bestätigen')}
                    submitIcon={<ShieldCheckSymbol />}
                />
            </div>
        </Dialog>
    );
}

export type StepUp = {
    /** Fenster öffnen: `true` nach der Bestätigung, `false` beim Abbrechen. Ein schon offenes Fenster gilt mit. */
    request: () => Promise<boolean>;
    /**
     * Aktion ausführen und nur wenn der Server es verlangt (`needsStepUp`) bestätigen lassen, danach genau einmal wiederholen.
     * `null`: abgebrochen. Soll die Person die Aktion selbst nochmals auslösen, `request()` nehmen. Das Fenster sagt von selbst
     * das Richtige dazu (`dialog.after`).
     */
    run: <T>(action: () => Promise<T>, needsStepUp: (result: T) => boolean) => Promise<T | null>;
    /** für `<StepUpDialog {...stepUp.dialog} onConfirm={…} />` */
    dialog: Pick<StepUpDialogProps, 'open' | 'after' | 'onConfirmed' | 'onCancel'>;
};

/** Ablauf zum Fenster: öffnen und auf die Antwort warten. */
export function useStepUp(): StepUp {
    const [open, setOpen] = useState(false);
    const [after, setAfter] = useState<StepUpAfter>('manual');
    const offen = useRef<{ antwort: Promise<boolean>; fertig: (ok: boolean) => void } | null>(null);
    const schliessen = useCallback((ok: boolean) => {
        setOpen(false);
        const o = offen.current;
        offen.current = null;
        o?.fertig(ok);
    }, []);
    // Seite verlassen heisst abgebrochen, sonst wartet die Aktion für immer
    useEffect(() => () => schliessen(false), [schliessen]);
    const fragen = useCallback((danach: StepUpAfter) => {
        if (offen.current) return offen.current.antwort;
        let fertig: (ok: boolean) => void = () => undefined;
        const antwort = new Promise<boolean>((resolve) => {
            fertig = resolve;
        });
        offen.current = { antwort, fertig };
        setAfter(danach);
        setOpen(true);
        return antwort;
    }, []);
    return useMemo(
        () => ({
            request: () => fragen('manual'),
            run: async (action, needsStepUp) => {
                const ergebnis = await action();
                if (!needsStepUp(ergebnis)) return ergebnis;
                return (await fragen('repeat')) ? action() : null;
            },
            dialog: { open, after, onConfirmed: () => schliessen(true), onCancel: () => schliessen(false) },
        }),
        [open, after, fragen, schliessen],
    );
}
