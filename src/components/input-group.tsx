import { useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { useFieldControl } from './field';
import { CheckSymbol, CopySymbol, SearchSymbol, XSymbol } from './symbols';

/*
 * Baustein «Eingabegruppe» (Eingabe, KONZEPT-BAUSTEINE 2.26): Feld mit Symbol, Text davor/danach oder Knopf in einem
 * gemeinsamen Rahmen – Suche, «@schule.example», «CHF», Kopieren. Der Rahmen zeigt Fokus und Fehler des Felds. Texte
 * davor/danach sind nur Anzeige; Bildschirmleser bekommen sie über aria-describedby mit.
 */

const RAHMEN =
    'flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-background text-foreground shadow-xs transition-colors ' +
    'hover:border-muted-foreground focus-within:border-ring focus-within:outline-2 focus-within:outline-ring ' +
    'has-[input[aria-invalid=true]]:border-destructive has-[input:disabled]:cursor-not-allowed has-[input:disabled]:bg-muted has-[input:disabled]:opacity-60';
const FELD = 'h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm';
const ZUSATZ = 'flex h-full shrink-0 items-center px-3 text-sm text-muted-foreground [&_svg]:size-4';

export type InputGroupProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> & {
    /** Symbol oder Text vor dem Feld, z. B. «CHF» */
    prefix?: ReactNode;
    /** Text nach dem Feld, z. B. «@schule.example» */
    suffix?: ReactNode;
    /** Knopf im Feld rechts (IconButton size icon-xs) */
    action?: ReactNode;
    groupClassName?: string;
    ref?: Ref<HTMLInputElement>;
};

export function InputGroup({ prefix, suffix, action, groupClassName, className, ...props }: InputGroupProps) {
    const p = useFieldControl(props);
    const id = p.id ?? props.name;
    const zusatzId = id ? `${id}-zusatz` : undefined;
    const beschrieben = [p['aria-describedby'], typeof suffix === 'string' || typeof prefix === 'string' ? zusatzId : undefined].filter(Boolean).join(' ') || undefined;
    return (
        <div data-edx="eingabegruppe" data-slot="input-group" className={cn(RAHMEN, groupClassName)}>
            {prefix && (
                <span className={cn(ZUSATZ, 'pr-0')} aria-hidden={typeof prefix !== 'string' || undefined}>
                    {prefix}
                </span>
            )}
            <input {...p} aria-describedby={beschrieben} className={cn(FELD, className)} />
            {suffix && <span className={cn(ZUSATZ, 'border-l border-input bg-muted rounded-r-md')}>{suffix}</span>}
            {(typeof prefix === 'string' || typeof suffix === 'string') && zusatzId && (
                <span id={zusatzId} className="sr-only">
                    {[typeof prefix === 'string' ? `Einheit ${prefix}` : '', typeof suffix === 'string' ? `endet mit ${suffix}` : ''].filter(Boolean).join(', ')}
                </span>
            )}
            {action && <span className="flex shrink-0 items-center pr-1">{action}</span>}
        </div>
    );
}

export type SearchFieldProps = Omit<InputGroupProps, 'prefix' | 'action' | 'type' | 'value' | 'onChange'> & {
    value: string;
    onValueChange: (value: string) => void;
    /** Text des Knopfs «Leeren» */
    clearLabel?: string;
};

/** Suche mit Symbol und Knopf «Leeren» (Esc leert ebenfalls). */
export function SearchField({ value, onValueChange, clearLabel = 'Suche leeren', placeholder = 'Suchen …', ...rest }: SearchFieldProps) {
    const ref = useRef<HTMLInputElement>(null);
    return (
        <InputGroup
            {...rest}
            ref={ref}
            type="search"
            placeholder={placeholder}
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === 'Escape' && value) {
                    e.preventDefault();
                    onValueChange('');
                }
                rest.onKeyDown?.(e);
            }}
            prefix={<SearchSymbol />}
            className="[&::-webkit-search-cancel-button]:hidden"
            action={
                value ? (
                    <IconButton
                        label={clearLabel}
                        icon={<XSymbol />}
                        size="icon-xs"
                        onClick={() => {
                            onValueChange('');
                            ref.current?.focus();
                        }}
                    />
                ) : undefined
            }
        />
    );
}

/** Feld nur zum Lesen mit Knopf «Kopieren»; meldet «Kopiert» für Bildschirmleser. */
export function CopyField({ value, label = 'Kopieren', ...rest }: Omit<InputGroupProps, 'value' | 'readOnly' | 'action'> & { value: string; label?: string }) {
    const [kopiert, setKopiert] = useState(false);
    return (
        <>
            <InputGroup
                {...rest}
                value={value}
                readOnly
                action={
                    <IconButton
                        label={kopiert ? 'Kopiert' : label}
                        icon={kopiert ? <CheckSymbol /> : <CopySymbol />}
                        size="icon-xs"
                        onClick={async () => {
                            try {
                                await navigator.clipboard?.writeText(value);
                            } catch {
                                /* ohne Zugriff: Text bleibt markierbar */
                            }
                            setKopiert(true);
                            window.setTimeout(() => setKopiert(false), 2000);
                        }}
                    />
                }
            />
            <span data-edx="eingabegruppe" className="sr-only" aria-live="polite">
                {kopiert ? 'In die Zwischenablage kopiert' : ''}
            </span>
        </>
    );
}
