import { useId, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { FieldError, FieldHint } from './field';

/*
 * Baustein «Optionsfelder» (Eingabe, KONZEPT-BAUSTEINE 2.27): genau eine Wahl aus wenigen (2–5) sichtbaren
 * Möglichkeiten, z. B. Zielgruppe oder Art der Abgabe. Native Radios in einem fieldset mit legend: Pfeiltasten wechseln
 * die Wahl, Tab springt in die Gruppe und wieder hinaus (Browser). Hinweis je Möglichkeit, gesperrte Möglichkeit,
 * Fehler für die ganze Gruppe. Mehr als fünf Möglichkeiten: Dropdown oder Auswahl mit Suche.
 */

export type RadioOption = { value: string; label: ReactNode; hint?: ReactNode; disabled?: boolean };

export type RadioGroupProps = {
    legend: ReactNode;
    /** Legende samt Pflichtstern nur für Bildschirmleser, wenn die Frage schon als Titel darüber steht */
    hideLegend?: boolean;
    options: RadioOption[];
    value: string | null;
    onChange: (value: string) => void;
    /** Name der Gruppe im Formular (Vorgabe automatisch) */
    name?: string;
    hint?: ReactNode;
    error?: ReactNode;
    required?: boolean;
    orientation?: 'vertical' | 'horizontal';
    className?: string;
};

export function RadioGroup({ legend, hideLegend, options, value, onChange, name, hint, error, required, orientation = 'vertical', className }: RadioGroupProps) {
    const auto = useId();
    const gruppe = name ?? auto;
    const hintId = hint ? `${auto}-hint` : undefined;
    const errorId = error ? `${auto}-error` : undefined;
    return (
        <fieldset
            data-edx="optionsfelder"
            data-slot="radio-group"
            aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
            data-invalid={error ? true : undefined}
            className={cn('grid gap-2', className)}
        >
            <legend className={hideLegend ? 'sr-only' : 'mb-1 text-sm font-medium text-foreground'}>
                {legend}
                {required && (
                    <span aria-hidden="true" className="ml-0.5 text-destructive-foreground">
                        *
                    </span>
                )}
            </legend>
            {hint && <FieldHint id={hintId}>{hint}</FieldHint>}
            <div className={cn('grid gap-2', orientation === 'horizontal' && 'sm:flex sm:flex-wrap sm:gap-x-6')}>
                {options.map((o) => {
                    const id = `${auto}-${o.value}`;
                    const oHint = o.hint ? `${id}-hint` : undefined;
                    return (
                        <div key={o.value} className="grid grid-cols-[auto_1fr] gap-x-2" data-disabled={o.disabled || undefined}>
                            <input
                                type="radio"
                                id={id}
                                name={gruppe}
                                value={o.value}
                                checked={value === o.value}
                                disabled={o.disabled}
                                required={required}
                                aria-describedby={oHint}
                                onChange={() => onChange(o.value)}
                                className="peer mt-0.5 size-4 cursor-pointer accent-primary-mark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
                            />
                            <label htmlFor={id} className="cursor-pointer text-sm leading-normal text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-60">
                                {o.label}
                            </label>
                            {o.hint && (
                                <FieldHint id={oHint} className="col-start-2">
                                    {o.hint}
                                </FieldHint>
                            )}
                        </div>
                    );
                })}
            </div>
            {error && <FieldError id={errorId}>{error}</FieldError>}
        </fieldset>
    );
}
