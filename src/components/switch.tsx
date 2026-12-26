import { useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { FieldHint } from './field';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Schalter» (Eingabe, KONZEPT-BAUSTEINE 2.28): Ein/Aus für Einstellungen, die **sofort** gelten
 * (Benachrichtigungen, Ansicht). In Formularen mit «Speichern» das Kontrollkästchen verwenden. role="switch" mit
 * aria-checked, Leertaste und Enter schalten; Beschriftung rechts ist Teil des Klickziels. Der Zustand ist auch ohne Farbe
 * erkennbar (Lage des Knopfs, Text «Ein»/«Aus» optional).
 */

export type SwitchProps = {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label: ReactNode;
    hint?: ReactNode;
    disabled?: boolean;
    /** «Ein»/«Aus» neben dem Schalter anzeigen */
    showState?: boolean;
    id?: string;
    className?: string;
};

export function Switch({ checked, onCheckedChange, label, hint, disabled, showState, id, className }: SwitchProps) {
    useUiLanguage();
    const auto = useId();
    const sid = id ?? auto;
    const hintId = hint ? `${sid}-hint` : undefined;
    return (
        <div data-edx="schalter" data-slot="switch" data-disabled={disabled || undefined} className={cn('grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1', className)}>
            <button
                type="button"
                role="switch"
                id={sid}
                aria-checked={checked}
                data-state={checked ? 'checked' : 'unchecked'}
                aria-describedby={hintId}
                disabled={disabled}
                onClick={() => onCheckedChange(!checked)}
                className={cn(
                    'relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                    checked ? 'bg-primary-mark' : 'bg-input',
                )}
            >
                <span aria-hidden="true" className={cn('block size-4 rounded-full bg-background shadow-sm transition-transform', checked ? 'translate-x-4' : 'translate-x-0')} />
            </button>
            <label htmlFor={sid} className={cn('cursor-pointer text-sm leading-normal text-foreground', disabled && 'cursor-not-allowed opacity-60')}>
                {label}
                {showState && (
                    <span aria-hidden="true" className="ml-2 text-xs text-muted-foreground">
                        {checked ? tr('Ein') : tr('Aus')}
                    </span>
                )}
            </label>
            {hint && (
                <FieldHint id={hintId} className="col-start-2">
                    {hint}
                </FieldHint>
            )}
        </div>
    );
}
