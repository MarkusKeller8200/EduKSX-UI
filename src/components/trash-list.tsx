import { useState } from 'react';
import { AdminFrame, AdminTable, personText, StepDialog, StepNotice, useAdminStep, type AdminPageProps, type AdminPerson, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText, type StoredTimeZone } from '../lib/server-time';
import { Button } from './button';
import { Field, NativeSelect } from './field';
import { MorePages } from './more-pages';
import { UndoSymbol } from './symbols';

/*
 * Baustein «Papierkorb» (KONZEPT-BAUSTEINE 2.112, #516; KONZEPT-ADMINSEITEN A9, E4-8), zu `trash` aus EduKSX-Core: gelöschte Einträge, wann
 * sie endgültig verschwinden, und wiederherstellen. Endgültig löschen kann hier niemand. Ist ein Eintrag gesperrt, steht kein Grund da.
 */

export type TrashListData = {
    items: { kind: string; kind_label: string; id: string; title: string; deleted_at: string; deleted_by: AdminPerson | null; purge_at: string | null; restricted: boolean }[];
    /** Arten, die die Person ansehen darf */
    kinds: { key: string; label: string }[];
    page: number;
    more: boolean;
    /** Frist in Tagen */
    days: number;
    can: { restore: boolean };
};

export type TrashListProps = AdminPageProps<TrashListData> & {
    onStep: (step: { step: 'restore'; kind: string; id: string }) => Promise<AdminStepAnswer>;
    /** Gewählte Art, '' für alle */
    kind?: string;
    /** Andere Art oder Seite laden */
    onQuery: (query: { kind: string; page: number }) => void;
    storedIn?: StoredTimeZone;
};

export function TrashList({ data, onStep, kind = '', onQuery, storedIn, ...frame }: TrashListProps) {
    useUiLanguage();
    const step = useAdminStep(onStep);
    const [offen, setOffen] = useState<TrashListData['items'][number] | null>(null);
    const [meldung, setMeldung] = useState('');
    const senden = async () => {
        if (!offen || !(await step.run({ step: 'restore', kind: offen.kind, id: offen.id }))) return;
        setMeldung(tr('«{0}» ist wiederhergestellt.', offen.title));
        setOffen(null);
    };
    return (
        <AdminFrame data-edx="core-papierkorb" slot="trash-list" data={data} {...frame}>
            {() => (
                <>
                    <StepNotice text={meldung} />
                    <p className="max-w-prose text-sm text-muted-foreground">{tr('Gelöschtes bleibt {0} Tage hier und verschwindet dann endgültig. In Sicherungen bleibt es, bis diese ablaufen.', data!.days)}</p>
                    {data!.kinds.length > 1 && (
                        <Field label={tr('Art')} className="max-w-xs">
                            <NativeSelect value={kind} onChange={(e) => onQuery({ kind: e.target.value, page: 1 })}>
                                <option value="">{tr('Alle Arten')}</option>
                                {data!.kinds.map((k) => (
                                    <option key={k.key} value={k.key}>
                                        {k.label}
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                    )}
                    <AdminTable
                        caption={tr('Gelöschte Einträge')}
                        empty={tr('Der Papierkorb ist leer.')}
                        rows={data!.items.map((e) => ({
                            id: `${e.kind}:${e.id}`,
                            titel: e.title,
                            art: e.kind_label,
                            am: serverTimeText(e.deleted_at, storedIn) ?? tr('unbekannt'),
                            von: personText(e.deleted_by),
                            weg: serverTimeText(e.purge_at, storedIn, true) ?? '–',
                            eintrag: e,
                        }))}
                        columns={[
                            { key: 'titel', label: tr('Eintrag'), card: 'title', wrap: true },
                            { key: 'art', label: tr('Art') },
                            { key: 'am', label: tr('Gelöscht am'), sortValue: (z) => z.eintrag.deleted_at },
                            { key: 'von', label: tr('Gelöscht von'), wrap: true },
                            { key: 'weg', label: tr('Endgültig weg am'), sortValue: (z) => z.eintrag.purge_at },
                            {
                                key: 'aktionen',
                                label: tr('Aktionen'),
                                action: true,
                                cell: ({ eintrag: e }) =>
                                    e.restricted ? (
                                        <span className="text-muted-foreground">{tr('zurzeit nicht möglich')}</span>
                                    ) : data!.can.restore ? (
                                        <Button variant="outline" size="sm" icon={<UndoSymbol />} aria-label={tr('«{0}» wiederherstellen', e.title)} onClick={() => setOffen(e)}>
                                            {tr('Wiederherstellen')}
                                        </Button>
                                    ) : (
                                        '–'
                                    ),
                            },
                        ]}
                    />
                    <MorePages
                        label={tr('Seiten des Papierkorbs')}
                        page={data!.page}
                        hasNext={data!.more}
                        previous={{ label: tr('Neuere'), onClick: () => onQuery({ kind, page: data!.page - 1 }) }}
                        next={{ label: tr('Ältere'), onClick: () => onQuery({ kind, page: data!.page + 1 }) }}
                    />
                    <StepDialog
                        open={offen !== null}
                        onClose={() => setOffen(null)}
                        title={tr('«{0}» wiederherstellen?', offen?.title ?? '')}
                        description={tr('Der Eintrag ist danach wieder sichtbar, für alle mit dem Recht dazu.')}
                        confirmLabel={tr('Wiederherstellen')}
                        step={step}
                        onSubmit={() => void senden()}
                        size="sm"
                    />
                </>
            )}
        </AdminFrame>
    );
}
