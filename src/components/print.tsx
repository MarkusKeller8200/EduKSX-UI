import type { ReactNode } from 'react';
import { BrandWordmark, type BrandWordmarkProps } from './brand-wordmark';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Druck (#143, DS27, KONZEPT-TOKENS §5b). Die Druckregeln stehen in tokens.css (`@media print`): immer hell und
 * schwarz auf weiss, Kopfzeile, Navigation, Fusszeile, Knöpfe und Schalter fallen weg, Tabellenkopf auf jeder Seite,
 * Zeilen und Karten werden nicht geteilt, externe Links mit Adresse, Seitenzahl unten rechts.
 * `PrintHeader` steht einmal oben auf der Seite: Wortmarke (bzw. Logo der Instanz) und Seitentitel; unten links auf
 * jeder Seite das Druckdatum (TT.MM.JJJJ). Am Bildschirm unsichtbar. Eigene Bedienelemente eines Moduls bekommen `data-print="hide"`.
 */

/** Datum für den Druck: TT.MM.JJJJ. */
export function printDate(d: Date = new Date()): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function PrintHeader({ title, brand, suffix, logo, date }: { title: ReactNode; brand?: BrandWordmarkProps['brand']; suffix?: string; logo?: ReactNode; date?: Date }) {
    useUiLanguage();
    const datum = printDate(date);
    return (
        <div data-edx="druck" data-print="only" data-slot="print-header" className="mb-4 border-b border-border pb-2">
            {/* Druckdatum unten links auf jeder Seite (Seitenrand von @page); Seitenzahl unten rechts kommt aus tokens.css. */}
            <style>{`@media print { @page { @bottom-left { content: "${tr('Gedruckt am')} ${datum}"; font: 9pt sans-serif; } } }`}</style>
            <span className="text-base">{logo ?? <BrandWordmark brand={brand} suffix={suffix} />}</span>
            <p className="mt-1 text-lg font-semibold">{title}</p>
            <p className="sr-only">{tr('Gedruckt am')} {datum}</p>
        </div>
    );
}
