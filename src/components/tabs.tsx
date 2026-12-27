import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Reiter» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.19) nach dem ARIA-Muster «Tabs»: teilt eine Seite in
 * Bereiche, von denen immer einer sichtbar ist. Pfeiltasten links/rechts wählen sofort den nächsten Reiter (gesperrte
 * werden übersprungen), Pos1/Ende springen an den Anfang und das Ende. Nur der gewählte Reiter ist mit Tab erreichbar.
 */

export type TabItem = {
    id: string;
    title: ReactNode;
    /** Symbol vor dem Titel (Lucide, 16 px) */
    icon?: ReactNode;
    /** gesperrt: sichtbar, aber nicht wählbar (Grund in der Nähe erklären) */
    disabled?: boolean;
    /** Hinweis auf Offenes in diesem Reiter, z. B. «Angaben fehlen»: Punkt am Titel, Text wird vorgelesen (#442) */
    hint?: string;
    content: ReactNode;
};

export type TabsProps = {
    /** Name der Reiterleiste für Bildschirmleser */
    label: string;
    tabs: TabItem[];
    /** gewählter Reiter (gesteuert) */
    value?: string;
    defaultValue?: string;
    onValueChange?: (id: string) => void;
    /** `lg` für die Reiter einer ganzen Seite: grössere Schrift und Fläche (#442) */
    size?: 'default' | 'lg';
    className?: string;
};

export function Tabs({ label, tabs, value, defaultValue, onValueChange, size = 'default', className }: TabsProps) {
    const erster = tabs.find((t) => !t.disabled)?.id;
    const [eigen, setEigen] = useState(defaultValue ?? erster);
    const active = value ?? eigen;
    const base = useId();
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const waehlen = (id: string) => {
        if (value === undefined) setEigen(id);
        onValueChange?.(id);
    };
    const onKey = (e: KeyboardEvent, i: number) => {
        const frei = tabs.map((t, j) => (t.disabled ? -1 : j)).filter((j) => j >= 0);
        const pos = frei.indexOf(i);
        let next = -1;
        if (e.key === 'ArrowRight') next = frei[(pos + 1) % frei.length];
        else if (e.key === 'ArrowLeft') next = frei[(pos - 1 + frei.length) % frei.length];
        else if (e.key === 'Home') next = frei[0];
        else if (e.key === 'End') next = frei[frei.length - 1];
        if (next === undefined || next < 0) return;
        e.preventDefault();
        waehlen(tabs[next].id);
        refs.current[next]?.focus();
    };
    return (
        <div data-edx="reiter" className={cn('space-y-6', className)} data-slot="tabs">
            <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-border">
                {tabs.map((t, i) => {
                    const on = t.id === active;
                    return (
                        <button
                            key={t.id}
                            ref={(el) => {
                                refs.current[i] = el;
                            }}
                            type="button"
                            role="tab"
                            id={`${base}-tab-${t.id}`}
                            aria-selected={on}
                            data-state={on ? 'selected' : undefined}
                            aria-controls={`${base}-panel-${t.id}`}
                            aria-disabled={t.disabled || undefined}
                            tabIndex={on ? 0 : -1}
                            onClick={() => !t.disabled && waehlen(t.id)}
                            onKeyDown={(e) => onKey(e, i)}
                            className={cn(
                                '-mb-px inline-flex items-center gap-2 rounded-t-md border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0',
                                size === 'lg' ? 'px-4 py-3 text-base' : 'px-3 py-2 text-sm',
                                on ? 'border-primary-mark font-semibold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                                t.disabled && 'cursor-not-allowed opacity-50 hover:text-muted-foreground',
                            )}
                        >
                            {t.icon && <span aria-hidden="true" className="contents">{t.icon}</span>}
                            {t.title}
                            {t.hint && ' '}
                            {t.hint && (
                                <span data-edx="reiter" data-slot="tab-hint" title={t.hint} className="inline-flex shrink-0 items-center">
                                    <span aria-hidden="true" className="size-2 rounded-full bg-warning [:root[data-kontrast=an]_&]:bg-foreground" />
                                    <span className="sr-only">({t.hint})</span>
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
            {tabs.map((t) => (
                <div
                    key={t.id}
                    role="tabpanel"
                    id={`${base}-panel-${t.id}`}
                    aria-labelledby={`${base}-tab-${t.id}`}
                    hidden={t.id !== active}
                    tabIndex={0}
                    className="outline-none focus-visible:outline-2 focus-visible:outline-ring"
                >
                    {t.content}
                </div>
            ))}
        </div>
    );
}
