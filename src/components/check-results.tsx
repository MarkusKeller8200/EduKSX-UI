import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { ErrorSymbol, InfoSymbol, SuccessSymbol, WarningSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Prüfergebnis» (Fachbaustein Verwaltung, KONZEPT-BAUSTEINE 2.61, #183, DS32).
 * Herkunft: Prototypen EduKSX-Staffing (Prüfregeln Pensen, Klassen), EduKSX-Flow (Prüfung vor Freigabe einer Vorlage),
 * EduKSX-Sign (Prüfliste vor dem Senden). Unterschied zu `ErrorSummary` (2.50): dort Eingabefehler eines Formulars,
 * hier fachliche Regeln über ganze Datenbestände.
 * - Drei Stufen: **Fehler** (sperrt Freigabe/Senden), **Warnung** (bewusst bestätigen), **Hinweis**. Immer Symbol und
 *   Text, Farbe nur zusätzlich.
 * - Zähler je Stufe oben; ohne Befund «Keine Befunde» mit Häkchen.
 * - Jeder Befund: Text, Ort («Klasse 2b», «Schritt 4»), optional «Zur Stelle» (`onJump`) und Rechtsgrundlage
 *   (`LegalRef` als `legal`).
 * - `canRelease(results)`: true, wenn kein Fehler vorliegt. Die Regeln selbst prüft das Modul.
 */

export type CheckLevel = 'error' | 'warning' | 'info';

export type CheckResult = {
    id: string;
    level: CheckLevel;
    message: ReactNode;
    /** wo: «Klasse 2b», «Person ABC», «Schritt 4» */
    where?: ReactNode;
    /** Rechtsgrundlage, z. B. <LegalRef law="LPVO" nr="12" /> */
    legal?: ReactNode;
    /** springt zur Stelle */
    onJump?: () => void;
};

const STUFE: Record<CheckLevel, { label: string; plural: string; icon: ReactNode; cls: string }> = texts({
    error: { label: 'Fehler', plural: 'Fehler', icon: <ErrorSymbol className="size-4" />, cls: 'text-destructive-foreground' },
    warning: { label: 'Warnung', plural: 'Warnungen', icon: <WarningSymbol className="size-4" />, cls: 'text-warning' },
    info: { label: 'Hinweis', plural: 'Hinweise', icon: <InfoSymbol className="size-4" />, cls: 'text-info' },
});

export function canRelease(results: CheckResult[]): boolean {
    return !results.some((r) => r.level === 'error');
}

export type CheckResultsProps = {
    results: CheckResult[];
    title?: string;
    /** Zeitpunkt der Prüfung, z. B. «16.03.2027, 10:20» */
    checkedAt?: string;
    /** «Erneut prüfen» */
    onRecheck?: () => void;
    className?: string;
};

export function CheckResults({ results, title = tr('Prüfergebnis'), checkedAt, onRecheck, className }: CheckResultsProps) {
    useUiLanguage();
    const zahl = (l: CheckLevel) => results.filter((r) => r.level === l).length;
    const sortiert = [...results].sort((a, b) => ['error', 'warning', 'info'].indexOf(a.level) - ['error', 'warning', 'info'].indexOf(b.level));
    return (
        <section data-edx="pruefergebnis" data-slot="check-results" aria-label={title} className={cn('grid gap-3 rounded-lg border border-border bg-card p-4', className)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    {(['error', 'warning', 'info'] as CheckLevel[]).map((l) => (
                        <span key={l} data-level={l} className={cn('inline-flex items-center gap-1', zahl(l) > 0 ? STUFE[l].cls : 'text-muted-foreground')}>
                            {STUFE[l].icon}
                            <span className="tabular-nums font-semibold">{zahl(l)}</span> {zahl(l) === 1 ? STUFE[l].label : STUFE[l].plural}
                        </span>
                    ))}
                    {onRecheck && (
                        <Button size="sm" variant="outline" onClick={onRecheck}>
                            {tr('Erneut prüfen')}
                        </Button>
                    )}
                </div>
            </div>
            {checkedAt && <p className="text-xs text-muted-foreground">{tr('Geprüft am')} {checkedAt}</p>}
            {results.length === 0 ? (
                <p className="inline-flex items-center gap-2 text-sm text-success">
                    <SuccessSymbol className="size-4" /> {tr('Keine Befunde')}
                </p>
            ) : (
                <ul className="grid gap-2">
                    {sortiert.map((r) => (
                        <li key={r.id} data-level={r.level} className="flex flex-wrap items-start gap-x-3 gap-y-1 border-t border-border pt-2 text-sm first:border-t-0 first:pt-0">
                            <span className={cn('inline-flex shrink-0 items-center gap-1 font-medium', STUFE[r.level].cls)}>
                                {STUFE[r.level].icon}
                                {STUFE[r.level].label}
                            </span>
                            <span className="min-w-0 flex-1">
                                {r.where && <span className="font-medium">{r.where}: </span>}
                                {r.message}
                                {r.legal && <span className="ml-2 text-xs">{r.legal}</span>}
                            </span>
                            {r.onJump && (
                                <Button size="sm" variant="link" onClick={r.onJump}>
                                    {tr('Zur Stelle')}
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
