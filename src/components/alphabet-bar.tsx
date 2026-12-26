import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «A–Z-Leiste» (Navigation & Aufbau, KONZEPT-BAUSTEINE 2.87), aus dem Glossary für alle Module: springt in langen,
 * alphabetisch sortierten Listen zum Buchstaben. Als Zeile über der Liste, auf dem Handy als schmale Leiste am Rand, über die
 * man auch mit dem Finger fahren kann. Buchstaben ohne Einträge bleiben sichtbar und sind gesperrt.
 */

export const ALPHABET = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

/** Buchstabe, unter dem ein Eintrag steht: Umlaute und Akzente beim Grundbuchstaben, alles andere unter «#». */
export function letterOf(text: string): string {
    const b = text.trim().normalize('NFD').charAt(0).toUpperCase();
    return /^[A-Z]$/.test(b) ? b : '#';
}

export type AlphabetBarProps = {
    /** Buchstaben mit Einträgen */
    available: Iterable<string>;
    /** Buchstaben der Leiste, Vorgabe A–Z; mit «#» für Ziffern und Zeichen */
    letters?: string[];
    /** id des Abschnitts zu einem Buchstaben; der Baustein springt hin und markiert beim Scrollen den aktuellen */
    targetId?: (letter: string) => string;
    /** gewählter Buchstabe, wenn das Modul selbst filtert statt springt */
    current?: string | null;
    onSelect?: (letter: string) => void;
    /** `row`: Zeile über der Liste · `rail`: schmale Leiste am rechten Rand (Handy) */
    variant?: 'row' | 'rail';
    label?: string;
    className?: string;
};

export function AlphabetBar({ available, letters = ALPHABET, targetId, current, onSelect, variant = 'row', label = tr('Springen zu Buchstabe'), className }: AlphabetBarProps) {
    useUiLanguage();
    const da = useMemo(() => new Set(available), [available]);
    const [eigen, setEigen] = useState<string | null>(null);
    const [zieht, setZieht] = useState(false);
    const liste = useRef<HTMLUListElement>(null);
    const letzter = useRef<string | null>(null);
    const aktuell = current !== undefined ? current : eigen;
    const erster = letters.find((l) => da.has(l));
    const stopp = aktuell && da.has(aktuell) ? aktuell : erster;

    // Aktueller Abschnitt: der letzte, dessen Anfang schon oben angekommen ist (Rand = scroll-margin des Abschnitts)
    const ziel = useRef(targetId);
    ziel.current = targetId;
    const verfolgen = Boolean(targetId) && current === undefined;
    useEffect(() => {
        if (!verfolgen) return;
        let bild = 0;
        const messen = () => {
            bild = 0;
            let gefunden: string | null = null;
            for (const l of letters) {
                const el = da.has(l) ? document.getElementById(ziel.current!(l)) : null;
                if (!el) continue;
                if (el.getBoundingClientRect().top <= (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) + 8) gefunden = l;
                else break;
            }
            setEigen(gefunden);
        };
        const spaeter = () => (bild ||= window.requestAnimationFrame(messen));
        messen();
        // capture: auch scrollende Bereiche innerhalb der Seite
        window.addEventListener('scroll', spaeter, { passive: true, capture: true });
        window.addEventListener('resize', spaeter);
        return () => {
            window.cancelAnimationFrame(bild);
            window.removeEventListener('scroll', spaeter, { capture: true });
            window.removeEventListener('resize', spaeter);
        };
    }, [verfolgen, da, letters]);

    const springen = (l: string, fokus: boolean) => {
        if (!da.has(l)) return;
        setEigen(l);
        onSelect?.(l);
        const el = targetId && document.getElementById(targetId(l));
        if (!el) return;
        el.scrollIntoView?.({ block: 'start' });
        // Tastatur und Bildschirmleser lesen beim Abschnitt weiter
        if (fokus) {
            if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
            el.focus({ preventScroll: true });
        }
    };

    const tasten = (e: KeyboardEvent) => {
        const k = Array.from(liste.current?.querySelectorAll<HTMLButtonElement>('button:not([aria-disabled="true"])') ?? []);
        const i = k.indexOf(document.activeElement as HTMLButtonElement);
        const vor = e.key === 'ArrowRight' || e.key === 'ArrowDown';
        const zurueck = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
        let neu: HTMLButtonElement | undefined;
        if (vor) neu = k[(i + 1) % k.length];
        else if (zurueck) neu = k[(i - 1 + k.length) % k.length];
        else if (e.key === 'Home') neu = k[0];
        else if (e.key === 'End') neu = k.at(-1);
        if (!neu) return;
        e.preventDefault();
        neu.focus();
    };

    // Mit dem Finger fahren (nur `rail`): nächster vorhandener Buchstabe an dieser Stelle
    const fahren = (e: PointerEvent) => {
        const r = liste.current?.getBoundingClientRect();
        if (!r || r.height === 0) return;
        const i = Math.min(letters.length - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * letters.length)));
        const l = letters.slice(i).find((x) => da.has(x)) ?? letters.slice(0, i).reverse().find((x) => da.has(x));
        if (l && l !== letzter.current) {
            letzter.current = l;
            springen(l, false);
        }
    };
    const rail = variant === 'rail';
    return (
        <nav data-edx="alphabet-leiste" data-slot="alphabet-bar" data-variant={variant} aria-label={label} className={cn(rail && 'relative w-8 shrink-0 self-stretch', className)}>
            <ul
                ref={liste}
                onKeyDown={tasten}
                {...(rail && {
                    onPointerDown: (e: PointerEvent<HTMLUListElement>) => {
                        if (e.pointerType === 'mouse') return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        letzter.current = null;
                        setZieht(true);
                        fahren(e);
                    },
                    onPointerMove: (e: PointerEvent<HTMLUListElement>) => zieht && fahren(e),
                    onPointerUp: () => setZieht(false),
                    onPointerCancel: () => setZieht(false),
                })}
                className={cn(rail ? 'flex h-full touch-none flex-col rounded-l-lg bg-muted py-1 select-none' : 'flex flex-wrap gap-1')}
            >
                {letters.map((l) => {
                    const frei = da.has(l);
                    const an = l === aktuell;
                    return (
                        <li key={l} className={rail ? 'flex min-h-0 flex-1' : undefined}>
                            <button
                                type="button"
                                aria-label={frei ? l : tr('{0}, keine Einträge', l)}
                                aria-current={an ? 'true' : undefined}
                                aria-disabled={!frei || undefined}
                                tabIndex={l === stopp ? 0 : -1}
                                onClick={() => springen(l, true)}
                                className={cn(
                                    'inline-flex items-center justify-center rounded-sm font-medium outline-none focus-visible:outline-2 focus-visible:outline-ring',
                                    rail ? 'min-h-0 w-full text-2xs leading-none' : 'size-9 text-sm',
                                    an ? 'bg-primary text-primary-foreground' : frei ? 'text-foreground hover:bg-accent' : 'cursor-default text-muted-foreground opacity-50',
                                )}
                            >
                                {l}
                            </button>
                        </li>
                    );
                })}
            </ul>
            {rail && zieht && aktuell && (
                <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-full z-(--layer-raised) mr-3 grid size-14 -translate-y-1/2 place-items-center rounded-xl bg-primary text-2xl font-semibold text-primary-foreground shadow-lg">
                    {aktuell}
                </span>
            )}
        </nav>
    );
}
