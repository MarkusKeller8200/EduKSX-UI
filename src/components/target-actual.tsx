import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ArrowDownSymbol, ArrowUpSymbol, CheckSymbol } from './symbols';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Soll, Ist, Saldo» (Fachbaustein Kennzahlen, KONZEPT-BAUSTEINE 2.64, #185, DS32).
 * Herkunft: Prototypen EduKSX-Staffing (Budget, Bedarf, Verbrauch, Saldo in VZE; vereinbarter gegen berechneten
 * Beschäftigungsgrad), EduKSX-Time (Ist / Soll / Saldo heute und Woche), EduKSX-Flow (Last je Rolle).
 * - Drei Zahlen in fester Reihenfolge **Soll · Ist · Saldo**, Einheit immer dabei (h, %, VZE, CHF, Lektionen).
 * - Saldo = Ist − Soll, **immer mit Vorzeichen** (+ / −, typografisches Minus) und Wort («Überschuss», «fehlt»),
 *   Farbe nur zusätzlich. Ob mehr gut oder schlecht ist, sagt `higherIs` (Zeit: mehr = Überzeit; Budget: mehr = überzogen).
 * - Innerhalb der Toleranz gilt der Saldo als ausgeglichen (Häkchen, «im Rahmen»).
 * - Balken zeigt Ist im Verhältnis zum Soll, Marke bei 100 %. Zahlen in de-CH, tabellarische Ziffern.
 * - Stunden: `formatHours(8.4)` → «8:24» (Zeitwirtschaft); sonst Dezimal mit `decimals`.
 */

export function formatHours(h: number): string {
    const neg = h < 0;
    const min = Math.round(Math.abs(h) * 60);
    return `${neg ? '−' : ''}${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
}

export type TargetActualProps = {
    label: ReactNode;
    target: number;
    actual: number;
    /** «h», «%», «VZE», «CHF», «Lektionen» */
    unit: string;
    /** Stunden als h:mm anzeigen */
    hours?: boolean;
    decimals?: number;
    /** `neutral`: Abweichung in beide Richtungen gleich; `bad`: mehr ist schlecht (Budget); `good`: mehr ist gut */
    higherIs?: 'neutral' | 'bad' | 'good';
    /** Abweichung, die als ausgeglichen gilt (gleiche Einheit) */
    tolerance?: number;
    /** Beschriftungen übersteuern, z. B. Budget / Verbrauch */
    labels?: { target?: string; actual?: string; balance?: string };
    /** kompakt: eine Zeile ohne Balken (Tabellen) */
    compact?: boolean;
    className?: string;
};

export function TargetActual({ label, target, actual, unit, hours = false, decimals = 2, higherIs = 'neutral', tolerance = 0, labels, compact = false, className }: TargetActualProps) {
    useUiLanguage();
    const fmt = (n: number) => (hours ? formatHours(n) : n.toLocaleString('de-CH', { minimumFractionDigits: 0, maximumFractionDigits: decimals }).replace('-', '−'));
    const saldo = actual - target;
    const imRahmen = Math.abs(saldo) <= tolerance;
    const plus = saldo > 0;
    const ton = imRahmen ? 'ok' : higherIs === 'neutral' ? 'warn' : (plus && higherIs === 'bad') || (!plus && higherIs === 'good') ? 'bad' : 'good';
    const tonCls = { ok: 'text-success', good: 'text-success', warn: 'text-warning', bad: 'text-destructive-foreground' }[ton];
    const wort = imRahmen ? tr('im Rahmen') : plus ? tr('Überschuss') : tr('fehlt');
    const saldoZahl = `${saldo > 0 ? '+' : saldo < 0 ? '−' : '±'}${fmt(Math.abs(saldo))}`;
    const l = { target: tr('Soll'), actual: tr('Ist'), balance: tr('Saldo'), ...labels };
    const ratio = target > 0 ? Math.min(actual / target, 1.5) : 0;
    const symbol = imRahmen ? <CheckSymbol className="size-3.5" /> : plus ? <ArrowUpSymbol className="size-3.5" /> : <ArrowDownSymbol className="size-3.5" />;

    if (compact)
        return (
            <span data-edx="soll-ist" data-slot="target-actual" data-tone={ton} className={cn('inline-flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums', className)}>
                <span className="sr-only">{label}: </span>
                <span>
                    {fmt(actual)} / {fmt(target)} {unit}
                </span>
                <span className={cn('inline-flex items-center gap-0.5 font-semibold whitespace-nowrap', tonCls)}>
                    {symbol}
                    {`${saldoZahl} ${unit}`}
                    <span className="sr-only"> ({wort})</span>
                </span>
            </span>
        );

    return (
        <div data-edx="soll-ist" data-slot="target-actual" data-tone={ton} className={cn('grid gap-2 rounded-lg border border-border bg-card p-3', className)}>
            <div className="text-sm font-medium">{label}</div>
            <dl className="grid grid-cols-3 gap-2 tabular-nums">
                <div>
                    <dt className="text-xs text-muted-foreground">{l.target}</dt>
                    <dd className="font-semibold">
                        {fmt(target)} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                    </dd>
                </div>
                <div>
                    <dt className="text-xs text-muted-foreground">{l.actual}</dt>
                    <dd className="font-semibold">
                        {fmt(actual)} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                    </dd>
                </div>
                <div>
                    <dt className="text-xs text-muted-foreground">{l.balance}</dt>
                    <dd className="font-semibold">
                        <span className={cn('inline-flex items-center gap-1 whitespace-nowrap', tonCls)}>
                            {symbol}
                            {saldoZahl}
                        </span>{' '}
                        <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                    </dd>
                    <dd className="text-xs text-muted-foreground">{wort}</dd>
                </div>
            </dl>
            <div aria-hidden="true" className="relative h-2 rounded-full bg-muted">
                <div className={cn('h-2 rounded-full', ton === 'bad' ? 'bg-destructive' : ton === 'warn' ? 'bg-warning' : 'bg-primary-mark')} style={{ width: `${(ratio / 1.5) * 100}%` }} />
                <div className="absolute -top-1 h-4 w-0.5 bg-foreground" style={{ left: `${(1 / 1.5) * 100}%` }} title={l.target} />
            </div>
        </div>
    );
}
