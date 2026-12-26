import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { CheckSymbol } from './symbols';
import { texts, tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Schrittanzeige» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.21): zeigt einen Ablauf in Schritten
 * (Geräteausgabe, Import, Versand) mit den Zuständen erledigt, aktuell und offen. Ab Tablet nebeneinander, auf dem Handy
 * untereinander. Der Zustand steht auch als Text da (nicht nur als Farbe); der aktuelle Schritt trägt aria-current="step".
 * Die Knöpfe «Zurück»/«Weiter» stellt die Seite selbst darunter (Hauptaktion rechts).
 */

export type StepItem = { id: string; title: ReactNode; description?: ReactNode };
export type StepState = 'erledigt' | 'aktuell' | 'offen';

export type StepperProps = {
    steps: StepItem[];
    /** Index des aktuellen Schritts (ab 0); alle davor sind erledigt. `steps.length` = alles erledigt. */
    current: number;
    label?: string;
    /** `horizontal` (Vorgabe, auf dem Handy trotzdem untereinander) oder immer `vertical` */
    orientation?: 'horizontal' | 'vertical';
    className?: string;
};

export function stepState(index: number, current: number): StepState {
    return index < current ? 'erledigt' : index === current ? 'aktuell' : 'offen';
}

const ZUSTAND_TEXT: Record<StepState, string> = texts({ erledigt: 'erledigt', aktuell: 'aktueller Schritt', offen: 'offen' });

export function Stepper({ steps, current, label = tr('Schritte'), orientation = 'horizontal', className }: StepperProps) {
    useUiLanguage();
    const quer = orientation === 'horizontal';
    return (
        <ol data-edx="schrittanzeige" aria-label={label} data-slot="stepper" className={cn('flex flex-col gap-4', quer && 'sm:flex-row sm:gap-2', className)}>
            {steps.map((s, i) => {
                const z = stepState(i, current);
                return (
                    <li key={s.id} aria-current={z === 'aktuell' ? 'step' : undefined} data-state={z} className={cn('flex flex-1 gap-3', quer && 'sm:flex-col sm:gap-2')}>
                        <div className={cn('flex items-center gap-2', quer && 'sm:w-full')}>
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold',
                                    z === 'erledigt' && 'border-primary-mark bg-primary text-primary-foreground',
                                    z === 'aktuell' && 'border-primary-mark bg-background text-foreground',
                                    z === 'offen' && 'border-border bg-background text-muted-foreground',
                                )}
                            >
                                {z === 'erledigt' ? <CheckSymbol /> : i + 1}
                            </span>
                            {quer && i < steps.length - 1 && <span aria-hidden="true" className={cn('hidden h-0.5 flex-1 rounded sm:block', z === 'erledigt' ? 'bg-primary-mark' : 'bg-border')} />}
                        </div>
                        <div className="min-w-0">
                            <p className={cn('text-sm', z === 'aktuell' ? 'font-semibold text-foreground' : z === 'erledigt' ? 'text-foreground' : 'text-muted-foreground')}>
                                {s.title}
                                <span className="sr-only">
                                    {' '}
                                    {tx('– Schritt {0} von', i + 1)} {steps.length}, {ZUSTAND_TEXT[z]}
                                </span>
                            </p>
                            {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
