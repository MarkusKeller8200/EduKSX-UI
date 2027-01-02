import type { ReactNode } from 'react';
import { tr } from './i18n';

/** Eingefügtes oder Gestrichenes im Satz; Strich und Text für Bildschirmleser, nicht nur Farbe. Auch für `AiDiff`. */
export function DiffMark({ kind, children }: { kind: 'neu' | 'weg'; children: ReactNode }) {
    return kind === 'neu' ? (
        <ins className="mx-px rounded-sm bg-success-soft px-0.5 text-foreground underline decoration-success decoration-2 underline-offset-2">
            <span className="sr-only">{tr('[eingefügt:')} </span>
            {children}
            <span className="sr-only">]</span>
        </ins>
    ) : (
        <del className="mx-px rounded-sm bg-destructive-soft px-0.5 text-foreground line-through decoration-destructive decoration-2">
            <span className="sr-only">{tr('[entfernt:')} </span>
            {children}
            <span className="sr-only">]</span>
        </del>
    );
}
