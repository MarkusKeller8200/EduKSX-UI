import { useState } from 'react';
import { AdminFrame, personText, StepDialog, StepNotice, useAdminStep, type AdminPageProps, type AdminPerson, type AdminStepAnswer } from '../lib/admin-page';
import { Facts } from '../lib/portal';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { RadioGroup } from './radio-group';
import { DownloadSymbol } from './symbols';

/*
 * Baustein «Archivangebote» (KONZEPT-BAUSTEINE 2.113, #516; KONZEPT-ADMINSEITEN A8, E4-6, E4-7), zu `archive` aus EduKSX-Core. Unterlagen
 * nach Ablauf der Frist: dem Archiv anbieten, entscheiden, dann löschen. Ohne Entscheid löscht niemand. Keine Notiz: Freitext könnte
 * Personen nennen. Dateien öffnet das Modul (POST, `no-store`); der Dateiname steht nie in einer Adresse.
 */

export type ArchiveOffersData = {
    items: {
        id: string;
        /** Art der Unterlagen */
        kind: string;
        status: 'offered' | 'taken_over' | 'not_archival';
        records: number;
        files: string[];
        offered_at: string;
        reminded_at: string | null;
        reminder_count: number;
        decided_at: string | null;
        decided_by: AdminPerson | null;
    }[];
    reminder_days: number;
    /** Entscheid → Text */
    decisions: Record<string, string>;
    hint: string;
};
export type ArchiveOffersStep = { step: 'file'; id: string; file: string } | { step: 'decide'; id: string; decision: string };

export type ArchiveOffersProps = AdminPageProps<ArchiveOffersData> & {
    /** Bei `file` lädt das Modul die Datei herunter und gibt nur einen Fehler zurück */
    onStep: (step: ArchiveOffersStep) => Promise<AdminStepAnswer>;
    /** Verständliche Namen je Art der Unterlagen */
    kindLabels?: Record<string, string>;
};

export function ArchiveOffers({ data, onStep, kindLabels = {}, ...frame }: ArchiveOffersProps) {
    useUiLanguage();
    const step = useAdminStep(onStep);
    const datei = useAdminStep(onStep);
    const [offen, setOffen] = useState<{ id: string; name: string } | null>(null);
    const [entscheid, setEntscheid] = useState('');
    const [fehlt, setFehlt] = useState(false);
    const [meldung, setMeldung] = useState('');
    const senden = async () => {
        if (!entscheid) return setFehlt(true);
        if (!offen || !(await step.run({ step: 'decide', id: offen.id, decision: entscheid }))) return;
        setMeldung(tr('Der Entscheid ist festgehalten. Die Anwendung löscht die Unterlagen.'));
        setOffen(null);
    };
    return (
        <AdminFrame data-edx="core-archiv" slot="archive-offers" data={data} {...frame}>
            {() => (
                <>
                    <StepNotice text={meldung} />
                    <div role="alert" className="empty:hidden">
                        {datei.problem && <Alert variant="destructive">{datei.problem}</Alert>}
                    </div>
                    <div className="grid max-w-prose gap-1 text-sm text-muted-foreground">
                        <p>{data!.hint}</p>
                        <p>{tr('Ohne Entscheid erinnert die Anwendung alle {0} Tage.', data!.reminder_days)}</p>
                    </div>
                    {data!.items.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{tr('Keine Angebote an das Archiv.')}</p>
                    ) : (
                        <ul className="grid gap-3">
                            {data!.items.map((a) => {
                                const name = Object.hasOwn(kindLabels, a.kind) ? kindLabels[a.kind] : a.kind;
                                const wartet = a.status === 'offered';
                                return (
                                    <li key={a.id} className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-base font-semibold break-words">{name}</p>
                                            <Badge variant={wartet ? 'warning' : 'secondary'}>{wartet ? tr('Entscheid offen') : (data!.decisions[a.status] ?? tr('entschieden'))}</Badge>
                                        </div>
                                        <Facts
                                            items={[
                                                [tr('Unterlagen'), a.records],
                                                [tr('Angeboten am'), serverTimeText(a.offered_at, undefined, true) ?? '–'],
                                                ...(wartet
                                                    ? ([[tr('Letzte Erinnerung'), a.reminded_at ? `${serverTimeText(a.reminded_at, undefined, true)} (${a.reminder_count})` : tr('noch keine')]] as [string, string][])
                                                    : ([
                                                          [tr('Entschieden am'), serverTimeText(a.decided_at, undefined, true) ?? '–'],
                                                          [tr('Entschieden von'), personText(a.decided_by)],
                                                      ] as [string, string][])),
                                            ]}
                                        />
                                        {wartet && (
                                            <div className="flex flex-wrap gap-2">
                                                {a.files.map((f) => (
                                                    <Button key={f} variant="outline" size="sm" icon={<DownloadSymbol />} loading={datei.busy} aria-label={tr('Datei herunterladen: {0}', f)} onClick={() => void datei.run({ step: 'file', id: a.id, file: f })}>
                                                        <span className="break-all">{f}</span>
                                                    </Button>
                                                ))}
                                                <Button
                                                    size="sm"
                                                    aria-label={tr('Entscheiden: {0}', name)}
                                                    onClick={() => {
                                                        setEntscheid('');
                                                        setFehlt(false);
                                                        setOffen({ id: a.id, name });
                                                    }}
                                                >
                                                    {tr('Entscheiden')}
                                                </Button>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <StepDialog
                        open={offen !== null}
                        onClose={() => setOffen(null)}
                        title={tr('Über «{0}» entscheiden', offen?.name ?? '')}
                        description={tr('Danach löscht die Anwendung die Unterlagen endgültig. In Sicherungen bleiben sie, bis diese ablaufen.')}
                        confirmLabel={tr('Entscheiden und löschen')}
                        tone="destructive"
                        step={step}
                        onSubmit={() => void senden()}
                    >
                        <RadioGroup
                            legend={tr('Entscheid')}
                            required
                            options={Object.entries(data!.decisions).map(([value, label]) => ({ value, label }))}
                            value={entscheid}
                            onChange={setEntscheid}
                            error={fehlt && !entscheid ? tr('Bitte einen Entscheid wählen.') : undefined}
                        />
                    </StepDialog>
                </>
            )}
        </AdminFrame>
    );
}
