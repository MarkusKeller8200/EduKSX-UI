import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button, type ButtonProps } from './button';
import { ErrorSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Bausteine für das Seitenmuster «Formular» (KONZEPT-OBERFLAECHE 3.11, KONZEPT-BAUSTEINE 2.50, 2.51):
 * - `ErrorSummary`: Fehlerübersicht über dem Formular nach «Speichern». Bekommt den Fokus, nennt die Anzahl und
 *   verlinkt jedes Feld; ein Klick setzt den Fokus ins Feld (WCAG 3.3.1, 3.3.3).
 * - `FormActions`: Leiste mit «Speichern» (rechts) und «Abbrechen», dazu der Hinweis «Ungespeicherte Änderungen»
 *   (mit Symbol und Text, nie nur Farbe). Übergibt das Modul `dirty`, ist «Speichern» ohne Änderung inaktiv und der Grund
 *   steht daneben (#440). Wahlweise am unteren Rand angeheftet (`sticky`) für lange Formulare.
 * - `SaveButton`: derselbe Knopf mit Grund für Dialoge und Seitenpanels.
 * - `useUnsavedChanges`: warnt beim Schliessen oder Neuladen des Tabs, solange `dirty` gilt. Wechsel innerhalb des
 *   Moduls fragt das Modul selbst mit der Rückfrage (`AlertDialog`) «Änderungen verwerfen?».
 */

export type FormError = { /** id des Felds (wie bei `Field id`) */ field: string; message: ReactNode };

export type ErrorSummaryProps = {
    errors: FormError[];
    title?: string;
    /** Fokus beim Erscheinen und bei jeder neuen Prüfung (Vorgabe: ja) */
    autoFocus?: boolean;
    /** zählt hoch bei jedem «Speichern», damit der Fokus auch bei gleichen Fehlern wieder hierher springt */
    attempt?: number;
    className?: string;
};

export function ErrorSummary({ errors, title, autoFocus = true, attempt = 0, className }: ErrorSummaryProps) {
    useUiLanguage();
    const ref = useRef<HTMLDivElement>(null);
    const anzahl = errors.length;
    useEffect(() => {
        if (autoFocus && anzahl > 0) ref.current?.focus();
    }, [autoFocus, anzahl, attempt]);
    if (anzahl === 0) return null;
    const text = title ?? (anzahl === 1 ? tr('Bitte 1 Angabe korrigieren') : tr('Bitte {0} Angaben korrigieren', anzahl));
    return (
        <div
            data-edx="muster-formular"
            ref={ref}
            tabIndex={-1}
            role="alert"
            data-slot="error-summary"
            className={cn('grid gap-2 rounded-lg border border-destructive bg-destructive-soft p-4 text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}
        >
            <p className="flex items-center gap-2 font-semibold">
                <ErrorSymbol className="size-5 shrink-0 text-destructive-foreground" />
                {text}
            </p>
            <ul className="list-disc space-y-1 pl-9 text-sm">
                {errors.map((e) => (
                    <li key={e.field}>
                        <a
                            href={`#${e.field}`}
                            className="text-link underline underline-offset-2"
                            onClick={(ev) => {
                                const el = document.getElementById(e.field);
                                if (!el) return;
                                ev.preventDefault();
                                el.focus();
                                el.scrollIntoView?.({ block: 'center' });
                            }}
                        >
                            {e.message}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export type SaveButtonProps = Omit<ButtonProps, 'loading' | 'disabled'> & {
    /**
     * Gibt es Änderungen? `false` sperrt den Knopf und nennt den Grund, ohne Angabe bleibt er aktiv. Mit dem vergleichen, was
     * zuletzt gesendet wurde: Wer während des Speicherns weitertippt, hat danach wieder Änderungen.
     */
    dirty?: boolean;
    saving?: boolean;
    /** Grund ohne Änderung, Vorgabe «Keine Änderungen zum Speichern» */
    reason?: string;
    /** id eines Textes, der den Grund schon zeigt; der Knopf zeigt dann keinen eigenen */
    reasonId?: string;
};

/**
 * «Speichern», inaktiv ohne Änderungen (#440). `aria-disabled` statt `disabled`: Der Knopf bleibt mit der Tastatur erreichbar
 * und behält nach dem Speichern den Fokus. Auch die Eingabetaste im Formular sendet dann nichts, weil der Browser dafür
 * den Absende-Knopf klickt.
 */
export function SaveButton({ dirty, saving = false, reason = tr('Keine Änderungen zum Speichern'), reasonId, type = 'submit', onClick, children = tr('Speichern'), ...rest }: SaveButtonProps) {
    useUiLanguage();
    const eigen = useId();
    const gesperrt = dirty === false && !saving;
    const klick = (e: MouseEvent<HTMLButtonElement>) => {
        if (gesperrt) e.preventDefault();
        else onClick?.(e);
    };
    const knopf = (
        <Button {...rest} type={type} loading={saving} onClick={klick} aria-disabled={gesperrt || saving || undefined} aria-describedby={[rest['aria-describedby'], gesperrt && (reasonId ?? eigen)].filter(Boolean).join(' ') || undefined}>
            {children}
        </Button>
    );
    if (reasonId) return knopf;
    return (
        <span data-edx="muster-formular" data-slot="save-button" className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            <span id={eigen} role="status" className="text-sm text-muted-foreground">
                {gesperrt && reason}
            </span>
            {knopf}
        </span>
    );
}

export type FormActionsProps = {
    /** Gibt es Änderungen, die noch nicht gespeichert sind? `false` sperrt «Speichern» mit Grund, ohne Angabe bleibt es aktiv (#440) */
    dirty?: boolean;
    saving?: boolean;
    saveLabel?: string;
    cancelLabel?: string;
    /** ohne `onSave` ist «Speichern» ein Absende-Knopf (`type="submit"`) des umgebenden Formulars */
    onSave?: () => void;
    onCancel?: () => void;
    /** am unteren Rand angeheftet (lange Formulare), über einer klebenden `AppFooter` (#448) */
    sticky?: boolean;
    /** weitere Knöpfe links, z. B. «Löschen» */
    extra?: ReactNode;
    className?: string;
};

export function FormActions({ dirty, saving = false, saveLabel = tr('Speichern'), cancelLabel = tr('Abbrechen'), onSave, onCancel, sticky = false, extra, className }: FormActionsProps) {
    useUiLanguage();
    const grund = useId();
    return (
        <div
            data-edx="muster-formular"
            data-slot="form-actions"
            data-dirty={dirty || undefined}
            className={cn(
                'flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4',
                sticky && 'sticky bottom-[var(--app-footer-height,0px)] z-(--layer-raised) -mx-4 bg-background/95 px-4 pb-4 backdrop-blur-sm',
                className,
            )}
        >
            <div className="flex flex-wrap items-center gap-2">{extra}</div>
            <div className="flex flex-wrap items-center gap-3">
                <p id={grund} role="status" className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {dirty && (
                        <>
                            <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
                            {tr('Ungespeicherte Änderungen')}
                        </>
                    )}
                    {dirty === false && !saving && tr('Keine Änderungen zum Speichern')}
                </p>
                {onCancel && (
                    <Button variant="outline" onClick={onCancel} disabled={saving}>
                        {cancelLabel}
                    </Button>
                )}
                <SaveButton type={onSave ? 'button' : 'submit'} onClick={onSave} dirty={dirty} saving={saving} reasonId={grund}>
                    {saveLabel}
                </SaveButton>
            </div>
        </div>
    );
}

/** Warnung des Browsers beim Schliessen oder Neuladen, solange `dirty` gilt. */
export function useUnsavedChanges(dirty: boolean) {
    useEffect(() => {
        if (!dirty) return;
        const warnen = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', warnen);
        return () => window.removeEventListener('beforeunload', warnen);
    }, [dirty]);
}
