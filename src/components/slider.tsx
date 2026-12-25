import { useId, type CSSProperties, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { RANGE_CLASSES } from '../lib/native-bars';
import { FieldHint } from './field';

/*
 * Baustein «Schieberegler» (Eingabe, KONZEPT-BAUSTEINE 2.29): Wert in einem Bereich einstellen (Anzahl Geräte,
 * Prozent). Natives `input type="range"`: Pfeiltasten (Schritt), Bild auf/ab und Pos1/Ende macht der Browser. Der Wert
 * steht **immer daneben** mit Einheit (output), Bildschirmleser hören ihn über aria-valuetext. Für genaue Werte
 * zusätzlich ein Zahlenfeld anbieten.
 */

export type SliderProps = {
    label: ReactNode;
    value: number;
    onValueChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    /** Einheit hinter dem Wert, z. B. «%» oder «Geräte» */
    unit?: string;
    hint?: ReactNode;
    disabled?: boolean;
    /** eigene Darstellung des Werts */
    format?: (value: number) => string;
    className?: string;
};

export function Slider({ label, value, onValueChange, min = 0, max = 100, step = 1, unit, hint, disabled, format, className }: SliderProps) {
    const id = useId();
    const text = format ? format(value) : `${value}${unit ? (unit === '%' ? ' %' : ` ${unit}`) : ''}`;
    const anteil = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
    return (
        <div data-edx="schieberegler" data-slot="slider" className={cn('grid gap-1.5', className)}>
            <div className="flex items-baseline justify-between gap-4">
                <label htmlFor={id} className="text-sm font-medium text-foreground">
                    {label}
                </label>
                <output htmlFor={id} className="font-mono text-sm tabular-nums text-foreground">
                    {text}
                </output>
            </div>
            {hint && <FieldHint id={`${id}-hint`}>{hint}</FieldHint>}
            <input
                id={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                aria-valuetext={text}
                aria-describedby={hint ? `${id}-hint` : undefined}
                onChange={(e) => onValueChange(Number(e.target.value))}
                style={{ '--anteil': anteil } as CSSProperties}
                className={cn('h-5 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50', RANGE_CLASSES)}
            />
            <div aria-hidden="true" className="flex justify-between text-xs text-muted-foreground">
                <span>{format ? format(min) : min}</span>
                <span>{format ? format(max) : max}</span>
            </div>
        </div>
    );
}
