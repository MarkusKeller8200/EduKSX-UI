import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Kurzbezeichnung» (Daten anzeigen, KONZEPT-BAUSTEINE 2.70, #187, DS32). Aus dem INTRANET übernommen.
 * Eine Bezeichnung schaltet bei zu wenig Platz auf die **Kurzform** um, z. B. «Schulleitung» → «SL», «Deutsch» → «D»,
 * «Schuljahr 2027/28» → «SJ 27/28» (DS18). Gemessen wird die Breite des Elternelements (ResizeObserver), nicht die
 * Fensterbreite. Die Langform bleibt für Bildschirmleser (`aria-label`) und als Tooltip (`title`) erhalten.
 * Kurzformen stammen aus den Daten bzw. dem Glossar des Moduls (EduKSX-Glossary), nie geraten.
 */

export type FitLabelProps = {
    text: string;
    short: string;
    className?: string;
};

export function FitLabel({ text, short, className }: FitLabelProps) {
    const rahmen = useRef<HTMLSpanElement>(null);
    const mass = useRef<HTMLSpanElement>(null);
    const [kurz, setKurz] = useState(false);
    useLayoutEffect(() => {
        const el = rahmen.current;
        const lang = mass.current;
        if (!el || !lang || typeof ResizeObserver === 'undefined') return;
        const pruefen = () => {
            const platz = el.parentElement?.clientWidth ?? el.clientWidth;
            setKurz(platz > 0 && lang.scrollWidth > platz);
        };
        const ro = new ResizeObserver(pruefen);
        ro.observe(el.parentElement ?? el);
        pruefen();
        return () => ro.disconnect();
    }, [text]);
    return (
        <span data-edx="kurzbezeichnung" ref={rahmen} data-slot="fit-label" data-short={kurz || undefined} className={cn('relative inline-block max-w-full whitespace-nowrap', className)} title={kurz ? text : undefined}>
            <span ref={mass} aria-hidden="true" className="invisible absolute left-0 top-0 whitespace-nowrap">
                {text}
            </span>
            {kurz ? (
                <abbr title={text} aria-label={text} className="no-underline">
                    {short}
                </abbr>
            ) : (
                text
            )}
        </span>
    );
}
