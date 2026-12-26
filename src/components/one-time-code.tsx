import { useState, type InputHTMLAttributes, type Ref } from 'react';
import { cn } from '../lib/cn';
import { useFieldControl } from './field';

/*
 * Einmalcode-Eingabe (Input OTP, KONZEPT-BAUSTEINE §2.80): sechs Stellen als Kästchen, dahinter EIN echtes Eingabefeld.
 * So funktionieren Einfügen («123 456»), Vorschläge aus SMS und Passwort-Tresor (`one-time-code`) und Bildschirmleser
 * wie bei einem gewöhnlichen Feld. Die Kästchen sind nur Anzeige. Es wird nicht von selbst abgesendet (WCAG 3.2.2).
 */

export type OneTimeCodeInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'maxLength'> & {
    value: string;
    /** Bekommt nur Ziffern, höchstens `length` */
    onValueChange: (value: string) => void;
    /** Anzahl Stellen (Vorgabe 6, RFC 6238) */
    length?: number;
    ref?: Ref<HTMLInputElement>;
};

/** Feld für einen Einmalcode aus Ziffern; gehört in ein `Field` mit Beschriftung. */
export function OneTimeCodeInput({ value, onValueChange, length = 6, className, onSelect, onFocus, onBlur, ...props }: OneTimeCodeInputProps) {
    const p = useFieldControl(props);
    const [fokus, setFokus] = useState(false);
    const aktiv = fokus ? Math.min(value.length, length - 1) : -1;
    const ungueltig = p['aria-invalid'] === true || p['aria-invalid'] === 'true';
    return (
        <div data-edx="einmalcode" data-slot="one-time-code" className={cn('relative w-full max-w-xs', p.disabled && 'opacity-60', className)}>
            <input
                inputMode="numeric"
                autoComplete="one-time-code"
                {...p}
                type="text"
                value={value}
                onChange={(e) => onValueChange(e.target.value.replace(/\D/g, '').slice(0, length))}
                onFocus={(e) => {
                    setFokus(true);
                    onFocus?.(e);
                }}
                onBlur={(e) => {
                    setFokus(false);
                    onBlur?.(e);
                }}
                onSelect={(e) => {
                    // Einfügemarke bleibt am Ende, weil sie in den Kästchen nicht zu sehen ist; «alles markieren» geht weiter
                    const f = e.currentTarget;
                    if (f.selectionStart === f.selectionEnd && f.selectionStart !== f.value.length) f.setSelectionRange(f.value.length, f.value.length);
                    onSelect?.(e);
                }}
                className="absolute inset-0 size-full cursor-text rounded-md bg-transparent text-base text-transparent caret-transparent outline-none disabled:cursor-not-allowed"
            />
            <div aria-hidden="true" className="pointer-events-none relative flex gap-2">
                {Array.from({ length }, (_, i) => (
                    <span
                        key={i}
                        data-active={i === aktiv || undefined}
                        className={cn(
                            'flex h-11 min-w-0 flex-1 items-center justify-center rounded-md border border-input bg-background font-mono text-lg text-foreground shadow-xs',
                            length === 6 && i === 3 && 'ml-2',
                            ungueltig && 'border-destructive',
                            i === aktiv && 'border-ring outline-2 outline-ring',
                        )}
                    >
                        {value[i] ?? ''}
                    </span>
                ))}
            </div>
        </div>
    );
}
