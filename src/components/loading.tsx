import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';
import { SpinnerSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Ladezustände» (Rückmeldung, KONZEPT-BAUSTEINE 2.13): Spinner für kurze Wartezeiten, Platzhalter
 * (Skeleton) in der Form des Inhalts für Listen, Karten und Tabellen. Bildschirmleser hören «Wird geladen» einmal
 * (`role="status"`); der Bereich, der lädt, trägt `aria-busy`. Bei «weniger Bewegung» drehen und pulsieren sie nicht.
 */

export type SpinnerProps = HTMLAttributes<HTMLSpanElement> & {
    /** Text für Bildschirmleser bzw. sichtbar mit `showLabel` */
    label?: string;
    showLabel?: boolean;
    size?: 'sm' | 'default' | 'lg';
};

const GROESSE = { sm: 'size-4', default: 'size-5', lg: 'size-8' };

export function Spinner({ label = tr('Wird geladen'), showLabel = false, size = 'default', className, ...rest }: SpinnerProps) {
    useUiLanguage();
    return (
        <span data-edx="ladezustaende" data-slot="spinner" role="status" className={cn('inline-flex items-center gap-2 text-muted-foreground', className)} {...rest}>
            <SpinnerSymbol className={cn('animate-spin motion-reduce:animate-none', GROESSE[size])} />
            <span className={showLabel ? 'text-sm' : 'sr-only'}>{label}</span>
        </span>
    );
}

/** Platzhalter-Fläche; für Bildschirmleser unsichtbar (den Zustand sagt der Spinner bzw. `aria-busy`). */
export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return <div data-edx="ladezustaende" data-slot="skeleton" aria-hidden="true" className={cn('animate-pulse rounded-md bg-muted motion-reduce:animate-none', className)} {...rest} />;
}

/** Mehrere Textzeilen als Platzhalter, die letzte kürzer. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
    return (
        <div data-edx="ladezustaende" data-slot="skeleton-text" aria-hidden="true" className={cn('grid gap-2', className)}>
            {Array.from({ length: lines }, (_, i) => (
                <Skeleton key={i} className={cn('h-4', i === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')} />
            ))}
        </div>
    );
}
