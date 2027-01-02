import { useState } from 'react';
import { AdminFrame, AdminTable, StepDialog, StepNotice, useAdminStep, type AdminPageProps, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText, type StoredTimeZone } from '../lib/server-time';
import { Button } from './button';
import { RefreshSymbol, TrashSymbol } from './symbols';

/*
 * Baustein «Warteschlange» (KONZEPT-BAUSTEINE 2.110, #515; KONZEPT-ADMINSEITEN S5, E3-6, E3-7), zu `queue` aus EduKSX-Core.
 * Zu einem gescheiterten Auftrag stehen nur Art, Zeitpunkt und Fehlerklasse, nie Inhalt oder Meldung, auch nicht, wenn sie mitkämen.
 * Wiederholen und Verwerfen nur, wo der Server es anbietet; Lösch- und Sperraufträge bietet er nie zum Verwerfen an.
 */

export type JobQueueData = {
    /** `null`: Die Warteschlange ist nicht erreichbar */
    waiting: number | null;
    failed: { id: string; kind: string; failed_at: string; error: string | null; can_retry: boolean; can_discard: boolean }[];
    can: { manage: boolean };
};
export type JobQueueStep = { step: 'retry' | 'discard'; id: string };

export type JobQueueProps = AdminPageProps<JobQueueData> & {
    onStep: (step: JobQueueStep) => Promise<AdminStepAnswer>;
    /** Verständliche Namen je Auftragsart, z. B. `{ SendInvitation: 'Einladung senden' }` */
    kindLabels?: Record<string, string>;
    /** Zeit, in der das Modul Zeitpunkte ohne Zone speichert (`app.timezone`) */
    storedIn?: StoredTimeZone;
};

export function JobQueue({ data, onStep, kindLabels = {}, storedIn, ...frame }: JobQueueProps) {
    useUiLanguage();
    const step = useAdminStep(onStep);
    const [offen, setOffen] = useState<JobQueueStep & { name: string } | null>(null);
    const [meldung, setMeldung] = useState('');
    const verwerfen = offen?.step === 'discard';
    const senden = async () => {
        if (!offen || !(await step.run({ step: offen.step, id: offen.id }))) return;
        setMeldung(verwerfen ? tr('Der Auftrag ist verworfen.') : tr('Der Auftrag läuft nochmals.'));
        setOffen(null);
    };
    return (
        <AdminFrame data-edx="core-auftraege" slot="job-queue" data={data} {...frame}>
            {() => {
                const zeilen = data!.failed.map((j) => ({
                    id: j.id,
                    name: Object.hasOwn(kindLabels, j.kind) ? kindLabels[j.kind] : j.kind,
                    am: j.failed_at,
                    zeit: serverTimeText(j.failed_at, storedIn) ?? tr('unbekannt'),
                    fehler: j.error ?? tr('unbekannt'),
                    retry: data!.can.manage && j.can_retry,
                    discard: data!.can.manage && j.can_discard,
                }));
                return (
                    <>
                        <StepNotice text={meldung} />
                        <p className="text-sm">
                            {data!.waiting === null ? tr('Wie viele Aufträge warten, ist zurzeit nicht bekannt.') : data!.waiting === 1 ? tr('1 Auftrag wartet.') : tr('{0} Aufträge warten.', data!.waiting)}
                        </p>
                        <AdminTable
                            caption={tr('Gescheiterte Aufträge')}
                            empty={tr('Keine gescheiterten Aufträge.')}
                            rows={zeilen}
                            columns={[
                                { key: 'name', label: tr('Auftrag'), card: 'title', wrap: true },
                                { key: 'zeit', label: tr('Gescheitert am'), sortValue: (z) => z.am },
                                { key: 'fehler', label: tr('Fehlerklasse'), wrap: true, cell: (z) => <code className="font-mono text-xs break-all">{z.fehler}</code> },
                                {
                                    key: 'aktionen',
                                    label: tr('Aktionen'),
                                    action: true,
                                    cell: (z) =>
                                        z.retry || z.discard ? (
                                            <span className="flex flex-wrap gap-2">
                                                {z.retry && (
                                                    <Button variant="outline" size="sm" icon={<RefreshSymbol />} aria-label={tr('Erneut versuchen: {0}, {1}', z.name, z.zeit)} onClick={() => setOffen({ step: 'retry', id: z.id, name: z.name })}>
                                                        {tr('Erneut versuchen')}
                                                    </Button>
                                                )}
                                                {z.discard && (
                                                    <Button variant="ghost" size="sm" icon={<TrashSymbol />} aria-label={tr('Verwerfen: {0}, {1}', z.name, z.zeit)} onClick={() => setOffen({ step: 'discard', id: z.id, name: z.name })}>
                                                        {tr('Verwerfen')}
                                                    </Button>
                                                )}
                                            </span>
                                        ) : (
                                            '–'
                                        ),
                                },
                            ]}
                        />
                        <StepDialog
                            open={offen !== null}
                            onClose={() => setOffen(null)}
                            title={verwerfen ? tr('«{0}» verwerfen?', offen?.name ?? '') : tr('«{0}» erneut versuchen?', offen?.name ?? '')}
                            description={verwerfen ? tr('Der Auftrag wird nicht mehr ausgeführt. Das lässt sich nicht rückgängig machen.') : tr('Der Auftrag läuft unverändert nochmals. Ob er noch gilt, prüft der Server vorher.')}
                            confirmLabel={verwerfen ? tr('Verwerfen') : tr('Erneut versuchen')}
                            tone={verwerfen ? 'destructive' : 'default'}
                            step={step}
                            onSubmit={() => void senden()}
                            size="sm"
                        />
                    </>
                );
            }}
        </AdminFrame>
    );
}
