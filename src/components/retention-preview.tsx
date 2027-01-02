import { AdminFrame, AdminTable, type AdminPageProps } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { Alert } from './alert';
import { Badge } from './badge';
import { MONATE } from './date-picker';

/*
 * Baustein «Löschvorschau» (KONZEPT-BAUSTEINE 2.111, #516; KONZEPT-ADMINSEITEN S6, E4-9, E4-10), zu `retention` aus EduKSX-Core.
 * Nur Zahlen, nie Namen oder Kennungen. Kleine Werte kommen als «< 5» und stehen genau so da: Die Seite rechnet nicht damit, bildet keine
 * Summen und sortiert nicht danach, sonst liesse sich ein Wert zurückrechnen.
 */

/** Anzahl, oder «< 5» für 1 bis 4 */
export type SmallCount = number | string;

export type RetentionPreviewData = {
    /** Der Löschlauf ist eingeschaltet */
    enabled: boolean;
    /** Ausblick in Tagen für `soon` */
    days: number;
    items: { category: string; label: string; /** Frist als Text */ deadline: string; active: boolean; count: SmallCount; soon: SmallCount; /** `JJJJ-MM`; `null`, wenn er auf eine Person hinweisen könnte */ oldest_month: string | null }[];
    /** Wegen eingeschränkter Bearbeitung zurückgehalten */
    waiting: SmallCount;
    /** `false`: Nicht alle Arten liessen sich zählen */
    complete: boolean;
};

export type RetentionPreviewProps = AdminPageProps<RetentionPreviewData>;

function monat(wert: string | null): string {
    const m = /^(\d{4})-(\d\d)$/.exec(wert ?? '');
    return m && MONATE[Number(m[2]) - 1] ? `${MONATE[Number(m[2]) - 1]} ${m[1]}` : '–';
}

export function RetentionPreview({ data, ...frame }: RetentionPreviewProps) {
    useUiLanguage();
    return (
        <AdminFrame data-edx="core-loeschvorschau" slot="retention-preview" data={data} {...frame}>
            {() => (
                <>
                    {!data!.enabled && (
                        <Alert variant="warning" title={tr('Der Löschlauf ist ausgeschaltet')}>
                            {tr('Abgelaufene Daten bleiben stehen, bis der Betrieb ihn einschaltet.')}
                        </Alert>
                    )}
                    {!data!.complete && <Alert variant="warning">{tr('Nicht alle Arten liessen sich zählen. Die Liste ist unvollständig.')}</Alert>}
                    <p className="max-w-prose text-sm text-muted-foreground">{tr('Nur Anzahlen, ohne Namen. Werte von 1 bis 4 stehen als «< 5», damit niemand erkennbar ist.')}</p>
                    <AdminTable
                        caption={tr('Was der Löschlauf löscht')}
                        empty={tr('Keine Löschfristen hinterlegt.')}
                        rows={data!.items.map((r) => ({ id: r.category, label: r.label, frist: r.deadline, count: String(r.count), soon: String(r.soon), monat: monat(r.oldest_month), active: r.active }))}
                        columns={[
                            { key: 'label', label: tr('Art'), card: 'title', wrap: true },
                            { key: 'frist', label: tr('Frist'), wrap: true },
                            // `action`: ohne Sortieren nach den Zahlen
                            { key: 'faellig', label: tr('Jetzt fällig'), action: true, cell: (r) => r.count },
                            { key: 'bald', label: tr('Fällig in {0} Tagen', data!.days), action: true, cell: (r) => r.soon },
                            { key: 'aeltester', label: tr('Ältester Eintrag'), action: true, cell: (r) => r.monat },
                            { key: 'stand', label: tr('Löschen'), action: true, cell: (r) => <Badge variant={r.active ? 'success' : 'outline'}>{r.active ? tr('eingeschaltet') : tr('ausgeschaltet')}</Badge> },
                        ]}
                    />
                    <p className="text-sm">{tr('Wegen eingeschränkter Bearbeitung zurückgehalten: {0}', data!.waiting)}</p>
                </>
            )}
        </AdminFrame>
    );
}
