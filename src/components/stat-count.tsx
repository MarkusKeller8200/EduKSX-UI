import { cn } from '../lib/cn';
import { tr, tx, useUiLanguage } from '../lib/i18n';

/**
 * Kleinzahlregel für Statistiken mit Personen (#73, DS17, KONZEPT-BAUSTEINE 2.8). Der Baustein **zeigt** nur an;
 * unterdrückt wird im Backend des Moduls: Rohwerte unter der Schwelle und sekundär unterdrückte Werte kommen nie in
 * den Browser, sondern als `{ suppressed: 'small' }` bzw. `{ suppressed: 'secondary' }`.
 */
export type StatValue = number | { suppressed: 'small' | 'secondary' };

/** Vorgabe der Schwelle; ein Modul darf sie in seinem Konzept anders festlegen (Entscheid Markus 06.12.2026). */
export const STAT_THRESHOLD_DEFAULT = 5;

const FORMAT = new Intl.NumberFormat('de-CH');
/** Tausender-Trennzeichen immer «’» (Browser und Node liefern teils «'»). */
const format = (n: number) => FORMAT.format(n).replace(/'/g, '’');

export type StatCountProps = {
    value: StatValue;
    /** Schwelle des Moduls, nur für die Anzeige «< n» (Vorgabe 5) */
    threshold?: number;
    className?: string;
};

/**
 * Eine Fallzahl: Zahl (0 wird gezeigt), «< 5» für 1 bis 4, «–» für sekundär unterdrückte Zellen. Für
 * Bildschirmleser ausgeschrieben; zur Erklärung gehört unter jede Tabelle `StatCountLegend`.
 */
export function StatCount({ value, threshold = STAT_THRESHOLD_DEFAULT, className }: StatCountProps) {
    useUiLanguage();
    const base = cn('tabular-nums whitespace-nowrap', className);
    if (typeof value === 'number') return <span data-edx="kleinzahl" className={base}>{format(value)}</span>;
    if (value.suppressed === 'small') {
        return (
            <span data-edx="kleinzahl" className={base} title={tr('weniger als {0}', threshold)}>
                <span aria-hidden="true">&lt; {threshold}</span>
                <span className="sr-only">{tr('weniger als')} {threshold}</span>
            </span>
        );
    }
    return (
        <span data-edx="kleinzahl" className={cn(base, 'text-muted-foreground')} title={tr('ausgeblendet zum Schutz vor Rückrechnung')}>
            <span aria-hidden="true">–</span>
            <span className="sr-only">{tr('ausgeblendet')}</span>
        </span>
    );
}

export type StatCountLegendProps = { threshold?: number; className?: string };

/** Pflicht-Legende unter einer Statistik mit Kleinzahlregel. */
export function StatCountLegend({ threshold = STAT_THRESHOLD_DEFAULT, className }: StatCountLegendProps) {
    useUiLanguage();
    return (
        <p data-edx="kleinzahl" className={cn('text-xs text-muted-foreground', className)}>
            {tx('«< {0}»: weniger als {1} Fälle. «–»: ausgeblendet, damit sich kleine Zahlen nicht zurückrechnen lassen. Zum Schutz der Personen.', threshold, threshold)}
        </p>
    );
}
