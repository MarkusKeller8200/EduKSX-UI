import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button, IconButton, TOGGLE_GROUP_CLASSES } from './button';
import { ChevronDownSymbol } from './symbols';

/*
 * Bausteine «Umschalter & Aufklappen» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.22):
 * - ToggleGroup: genau eine Option einer kleinen Gruppe (z. B. Ansicht Liste/Karten). Leiste wie ColorSchemeToggle
 *   (36 px, bg-muted), jede Option ein Knopf mit aria-pressed; Symbol-only nur mit Tooltip und aria-label.
 * - Toggle: ein Ein/Aus-Knopf (aria-pressed), z. B. «Nur meine». Für Einstellungen, die sofort gelten, sonst Checkbox.
 * - Collapsible: aufklappbarer Bereich mit Knopf (aria-expanded, aria-controls); Inhalt bleibt im Fluss der Seite.
 */

export type ToggleOption<T extends string> = { value: T; label: string; icon?: ReactNode };

export type ToggleGroupProps<T extends string> = {
    options: ToggleOption<T>[];
    value: T;
    onChange: (value: T) => void;
    /** Name der Gruppe für Bildschirmleser */
    label: string;
    /** nur Symbole zeigen (Text als Tooltip und aria-label) */
    iconOnly?: boolean;
    tooltipSide?: 'top' | 'bottom';
    className?: string;
};

export function ToggleGroup<T extends string>({ options, value, onChange, label, iconOnly, tooltipSide = 'top', className }: ToggleGroupProps<T>) {
    return (
        <div data-edx="umschalter" role="group" aria-label={label} data-slot="toggle-group" className={cn(TOGGLE_GROUP_CLASSES, className)}>
            {options.map((o) => {
                const on = o.value === value;
                return iconOnly && o.icon ? (
                    <IconButton key={o.value} label={o.label} icon={o.icon} pressed={on} size="icon-xs" variant={on ? 'default' : 'ghost'} tooltipSide={tooltipSide} onClick={() => onChange(o.value)} />
                ) : (
                    <Button key={o.value} size="sm" variant={on ? 'default' : 'ghost'} aria-pressed={on} className="h-7 px-2.5" onClick={() => onChange(o.value)}>
                        {o.icon && <span aria-hidden="true" className="contents">{o.icon}</span>}
                        {o.label}
                    </Button>
                );
            })}
        </div>
    );
}

export type ToggleProps = {
    pressed: boolean;
    onPressedChange: (pressed: boolean) => void;
    children: ReactNode;
    icon?: ReactNode;
    disabled?: boolean;
    className?: string;
};

export function Toggle({ pressed, onPressedChange, children, icon, disabled, className }: ToggleProps) {
    return (
        <Button data-edx="umschalter" variant="outline" aria-pressed={pressed} disabled={disabled} data-slot="toggle" className={className} onClick={() => onPressedChange(!pressed)}>
            {icon && <span aria-hidden="true" className="contents">{icon}</span>}
            {children}
        </Button>
    );
}

export type CollapsibleProps = {
    /** Text des Knopfs */
    title: ReactNode;
    children: ReactNode;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
};

export function Collapsible({ title, children, open: offenVon, defaultOpen = false, onOpenChange, className }: CollapsibleProps) {
    const [eigen, setEigen] = useState(defaultOpen);
    const open = offenVon ?? eigen;
    const id = useId();
    return (
        <div data-edx="umschalter" data-slot="collapsible" data-state={open ? 'open' : 'closed'} className={cn('rounded-md border border-border', className)}>
            <button
                type="button"
                aria-expanded={open}
                data-state={open ? 'open' : 'closed'}
                aria-controls={id}
                onClick={() => {
                    if (offenVon === undefined) setEigen(!open);
                    onOpenChange?.(!open);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-4 py-3 text-left text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
                {title}
                <ChevronDownSymbol className={cn('size-4 shrink-0 transition-transform', open && 'rotate-180')} />
            </button>
            <div id={id} hidden={!open} className="border-t border-border px-4 py-3 text-sm">
                {children}
            </div>
        </div>
    );
}
