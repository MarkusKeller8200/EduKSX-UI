import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Angaben zur Betreiberin (#497, KONZEPT-BAUSTEINE 2.100) für Impressum und Datenschutz (GUIDELINE W8). Alle Angaben kommen
 * vom Modul; was fehlt, steht als Warnung mit Namen da statt als leeres Feld.
 */

export type OperatorField = 'name' | 'address' | 'contact' | 'privacyContact';

/** Je Angabe ein Text oder mehrere Zeilen; leer, `null` oder fehlend gilt als nicht erfasst */
export type OperatorData = Partial<Record<OperatorField, string | readonly string[] | null>>;

export const OPERATOR_LABELS: Record<OperatorField, string> = texts({ name: 'Betreiberin', address: 'Anschrift', contact: 'Kontakt', privacyContact: 'Kontakt für den Datenschutz' });

const ALL: readonly OperatorField[] = ['name', 'address', 'contact', 'privacyContact'];

export type OperatorDetailsProps = {
    operator: OperatorData;
    /** Welche Angaben auf dieser Seite nötig sind (Vorgabe alle vier) */
    fields?: readonly OperatorField[];
    /** Andere Bezeichnungen, z. B. `{ name: 'Schule' }` */
    labels?: Partial<Record<OperatorField, string>>;
    /** Wo die Angaben erfasst werden; steht in der Warnung, z. B. als Link */
    missingHint?: ReactNode;
    className?: string;
};

const lines = (value: OperatorData[OperatorField]) => (typeof value === 'string' ? value.split('\n') : (value ?? [])).map((l) => l.trim()).filter(Boolean);

/** Eine Zeile, die nur aus E-Mail- oder Webadresse besteht, wird zum Link */
function Line({ text }: { text: string }) {
    const at = text.split('@');
    const mail = at.length === 2 && at[0] && at[1].includes('.') && !/\s/.test(text);
    const href = mail ? `mailto:${at.map(encodeURIComponent).join('@')}` : /^https:\/\/\S+$/.test(text) ? text : undefined;
    return href ? (
        <a href={href} className="text-link underline underline-offset-4 hover:decoration-2">
            {text}
        </a>
    ) : (
        text
    );
}

export function OperatorDetails({ operator, fields = ALL, labels, missingHint, className }: OperatorDetailsProps) {
    useUiLanguage();
    const items = fields.map((f) => ({ f, label: labels?.[f] ?? OPERATOR_LABELS[f], value: lines(operator[f]) }));
    const present = items.filter((i) => i.value.length > 0);
    const missing = items.filter((i) => i.value.length === 0);
    return (
        <div data-edx="betreiberin" data-slot="operator-details" className={cn('grid grid-cols-1 gap-4', className)}>
            {present.length > 0 && (
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[14rem_1fr]">
                    {present.map(({ f, label, value }) => (
                        <div key={f} className="contents">
                            <dt className="text-muted-foreground max-sm:-mb-2">{label}</dt>
                            <dd className="min-w-0 wrap-anywhere">
                                {value.map((l, i) => (
                                    <span key={i} className="block">
                                        <Line text={l} />
                                    </span>
                                ))}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
            {missing.length > 0 && (
                <Alert variant="warning" title={tr('Angaben fehlen')}>
                    <p>{tr('Noch nicht erfasst: {0}.', missing.map((m) => m.label).join(', '))}</p>
                    {missingHint && <p>{missingHint}</p>}
                </Alert>
            )}
        </div>
    );
}
