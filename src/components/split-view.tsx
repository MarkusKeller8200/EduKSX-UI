import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Geteilte Ansicht» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.24): zwei Bereiche nebeneinander mit
 * verschiebbarer Trennlinie, z. B. Liste links und Details rechts. Trennlinie nach dem ARIA-Muster «Window Splitter»
 * (role="separator", aria-valuenow in Prozent): Ziehen mit Maus und Touch, Pfeiltasten (Shift = grosse Schritte),
 * Pos1/Ende an die Grenzen, Doppelklick oder Enter zurück auf die Vorgabe. Kleinste und grösste Breite in Prozent.
 * Unter Tablet-Breite stehen die Bereiche untereinander, ohne Trennlinie.
 */

export type SplitViewProps = {
    start: ReactNode;
    end: ReactNode;
    /** Breite des ersten Bereichs in Prozent (Vorgabe 40) */
    defaultSize?: number;
    /** gesteuerte Breite in Prozent */
    size?: number;
    onSizeChange?: (size: number) => void;
    min?: number;
    max?: number;
    /** Schritt der Pfeiltasten in Prozent (Shift: das Fünffache) */
    step?: number;
    /** Name der Trennlinie, z. B. «Breite der Liste» */
    label?: string;
    /** Höhe der Ansicht (CSS), Vorgabe 24rem */
    height?: string;
    className?: string;
};

export function clampSize(value: number, min: number, max: number): number {
    return Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;
}

export function SplitView({ start, end, defaultSize = 40, size: gesteuert, onSizeChange, min = 20, max = 80, step = 2, label = tr('Trennlinie verschieben'), height = '24rem', className }: SplitViewProps) {
    useUiLanguage();
    const [eigen, setEigen] = useState(clampSize(defaultSize, min, max));
    const size = gesteuert ?? eigen;
    const rahmen = useRef<HTMLDivElement>(null);
    const ziehen = useRef(false);
    const setzen = (v: number) => {
        const n = clampSize(v, min, max);
        if (gesteuert === undefined) setEigen(n);
        onSizeChange?.(n);
    };
    const ausZeiger = (e: PointerEvent) => {
        const r = rahmen.current?.getBoundingClientRect();
        if (r && r.width > 0) setzen(((e.clientX - r.left) / r.width) * 100);
    };
    const onKey = (e: KeyboardEvent) => {
        const s = e.shiftKey ? step * 5 : step;
        const ziel = e.key === 'ArrowLeft' ? size - s : e.key === 'ArrowRight' ? size + s : e.key === 'Home' ? min : e.key === 'End' ? max : e.key === 'Enter' ? defaultSize : null;
        if (ziel === null) return;
        e.preventDefault();
        setzen(ziel);
    };
    return (
        <div data-edx="geteilte-ansicht" ref={rahmen} data-slot="split-view" className={cn('flex flex-col overflow-hidden rounded-lg border border-border sm:flex-row', className)} style={{ ['--split-hoehe' as string]: height, ['--split-groesse' as string]: `${size}%` }}>
            <div className="min-w-0 shrink-0 overflow-auto sm:h-[var(--split-hoehe)] sm:basis-[var(--split-groesse)] max-sm:border-b max-sm:border-border" data-edx="geteilte-ansicht" data-slot="split-view-start">
                {start}
            </div>
            <div
                role="separator"
                aria-orientation="vertical"
                aria-label={label}
                aria-valuenow={size}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuetext={tr('{0} Prozent', Math.round(size))}
                tabIndex={0}
                onKeyDown={onKey}
                onDoubleClick={() => setzen(defaultSize)}
                onPointerDown={(e) => {
                    ziehen.current = true;
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                }}
                onPointerMove={(e) => ziehen.current && ausZeiger(e)}
                onPointerUp={() => (ziehen.current = false)}
                onPointerCancel={() => (ziehen.current = false)}
                className="group relative hidden w-3 shrink-0 cursor-col-resize touch-none items-center justify-center bg-border/40 outline-none hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:flex"
            >
                <span aria-hidden="true" className="h-8 w-1 rounded-full bg-muted-foreground/60 group-hover:bg-foreground" />
            </div>
            <div className="min-w-0 flex-1 overflow-auto sm:h-[var(--split-hoehe)]" data-edx="geteilte-ansicht" data-slot="split-view-end">
                {end}
            </div>
        </div>
    );
}
