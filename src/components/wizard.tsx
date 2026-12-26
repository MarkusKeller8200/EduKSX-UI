import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { Button } from './button';
import { Stepper } from './stepper';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Assistent» (Seitenmuster, KONZEPT-OBERFLAECHE 3.12, KONZEPT-BAUSTEINE 2.49): führt in Schritten durch
 * einen Ablauf (Import, Geräteausgabe, Einrichten). Oben die Schrittanzeige, darunter der aktuelle Schritt mit
 * Überschrift, unten «Zurück» links und «Weiter» bzw. die Abschluss-Aktion rechts. Jeder Schritt kann sich vor
 * «Weiter» prüfen (`validate` liefert eine Fehlermeldung oder nichts). Mit `summary` folgt als letzter Schritt eine
 * Übersicht mit «Ändern» je Schritt. Beim Wechsel geht der Fokus auf die Überschrift des neuen Schritts.
 */

export type WizardStep = {
    id: string;
    title: string;
    description?: ReactNode;
    content: ReactNode;
    /** Prüfung vor «Weiter»: Fehlermeldung (Text) oder nichts, wenn alles stimmt */
    validate?: () => string | null | undefined | void;
};

export type WizardProps = {
    steps: WizardStep[];
    /** Übersicht vor dem Abschluss; bekommt `goTo(index)` für «Ändern» */
    summary?: (goTo: (index: number) => void) => ReactNode;
    /** Abschluss; darf ein Promise liefern (Knopf zeigt «lädt», Fehler bleiben im Assistenten) */
    onFinish: () => void | Promise<unknown>;
    /** Text der Abschluss-Aktion als Verb: «Importieren», «Abschliessen» */
    finishLabel?: string;
    onCancel?: () => void;
    cancelLabel?: string;
    label?: string;
    /** gesteuert: aktueller Schritt (ab 0, `steps.length` = Übersicht) */
    step?: number;
    onStepChange?: (step: number) => void;
    className?: string;
};

export function Wizard({ steps, summary, onFinish, finishLabel = tr('Abschliessen'), onCancel, cancelLabel = tr('Abbrechen'), label = tr('Assistent'), step: gesteuert, onStepChange, className }: WizardProps) {
    useUiLanguage();
    const [eigen, setEigen] = useState(0);
    const step = gesteuert ?? eigen;
    const setStep = (s: number) => (onStepChange ? onStepChange(s) : setEigen(s));
    const [fehler, setFehler] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [abschlussFehler, setAbschlussFehler] = useState<string | null>(null);
    const kopf = useRef<HTMLHeadingElement>(null);
    const erstes = useRef(true);
    const mitUebersicht = Boolean(summary);
    const letzter = mitUebersicht ? steps.length : steps.length - 1;
    const uebersicht = mitUebersicht && step >= steps.length;
    const aktuell = uebersicht ? null : steps[Math.min(step, steps.length - 1)];
    const anzeige = [...steps.map((s) => ({ id: s.id, title: s.title, description: s.description })), ...(mitUebersicht ? [{ id: 'uebersicht', title: tr('Übersicht') }] : [])];

    useEffect(() => {
        if (erstes.current) {
            erstes.current = false;
            return;
        }
        kopf.current?.focus();
    }, [step]);

    const goTo = (i: number) => {
        setFehler(null);
        setAbschlussFehler(null);
        setStep(Math.max(0, Math.min(i, letzter)));
    };
    const pruefen = () => {
        const m = aktuell?.validate?.();
        if (m) {
            setFehler(m);
            kopf.current?.focus();
            return false;
        }
        setFehler(null);
        return true;
    };
    const weiter = () => {
        if (pruefen()) goTo(step + 1);
    };
    const abschliessen = async () => {
        if (!uebersicht && !pruefen()) return;
        setAbschlussFehler(null);
        const r = onFinish();
        if (!(r instanceof Promise)) return;
        setBusy(true);
        try {
            await r;
        } catch (e) {
            setAbschlussFehler(e instanceof Error ? e.message : String(e));
        } finally {
            setBusy(false);
        }
    };

    return (
        <section data-edx="muster-assistent" aria-label={label} data-slot="wizard" className={cn('grid gap-6', className)}>
            <Stepper steps={anzeige} current={step} label={tr('{0}: Schritte', label)} />
            <div className="grid gap-4">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {tx('Schritt {0} von', Math.min(step, letzter) + 1)} {letzter + 1}
                    </p>
                    <h2 ref={kopf} tabIndex={-1} className="typo-h2 outline-none focus-visible:outline-2 focus-visible:outline-ring">
                        {uebersicht ? tr('Übersicht') : aktuell?.title}
                    </h2>
                </div>
                {fehler && <Alert variant="destructive">{fehler}</Alert>}
                <div data-edx="muster-assistent" data-slot="wizard-content">{uebersicht ? summary?.(goTo) : aktuell?.content}</div>
                {abschlussFehler && (
                    <Alert variant="destructive" announce>
                        {abschlussFehler}
                    </Alert>
                )}
            </div>
            <div data-edx="muster-assistent" data-slot="wizard-actions" className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                <div className="flex flex-wrap gap-2">
                    {step > 0 && (
                        <Button variant="outline" onClick={() => goTo(step - 1)} disabled={busy}>
                            {tr('Zurück')}
                        </Button>
                    )}
                    {onCancel && (
                        <Button variant="ghost" onClick={onCancel} disabled={busy}>
                            {cancelLabel}
                        </Button>
                    )}
                </div>
                {step >= letzter ? (
                    <Button onClick={abschliessen} loading={busy}>
                        {finishLabel}
                    </Button>
                ) : (
                    <Button onClick={weiter}>{tr('Weiter')}</Button>
                )}
            </div>
        </section>
    );
}
