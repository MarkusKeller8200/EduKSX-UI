import { useState } from 'react';
import { AccountSearch, AdminFrame, AdminTable, CaseField, caseProblem, personText, StepDialog, StepNotice, useAdminStep, type AdminAccountHit, type AdminPageProps, type AdminPerson, type AdminStepAnswer } from '../lib/admin-page';
import { tr, useUiLanguage } from '../lib/i18n';
import { serverTimeText } from '../lib/server-time';
import { Badge, type BadgeVariant } from './badge';
import { Button } from './button';
import { Field, NativeSelect } from './field';
import { PlusSymbol } from './symbols';

/*
 * Baustein «Rollenanträge» (KONZEPT-BAUSTEINE 2.114, #514; KONZEPT-ADMINSEITEN A4, E2-2 bis E2-4), zu `role_requests` aus EduKSX-Core.
 * `AccessRequests` gehört zum Portal von EduKSX-Ident und hat eine andere Form. Hier: fester Grund statt Freitext, nur solange der Antrag
 * offen ist; Verfall nach 30 Tagen sichtbar; bestätigen kann nur eine andere Person, was die Daten sagen (`can_approve`).
 */

export type RoleRequestStatus = 'pending' | 'approved' | 'rejected' | 'expired';
export type RoleRequestsData = {
    items: {
        id: string;
        person: AdminPerson | null;
        role: string;
        scope: string;
        valid_until: string | null;
        requested_by: AdminPerson | null;
        requested_at: string | null;
        expires_at: string;
        decided_at: string | null;
        status: RoleRequestStatus;
        /** Schlüssel aus `reasons`, nur solange offen */
        reason: string | null;
        can_approve: boolean;
        can_reject: boolean;
    }[];
    /** Rollen, die sich beantragen lassen */
    roles: string[];
    reasons: Record<string, string>;
    can: { request: boolean; confirm: boolean };
};
export type RoleRequestsStep = { step: 'approve' | 'reject'; id: string } | { step: 'request'; account: string; role: string; mandate_reference: string; reason: string };

export type RoleRequestsProps = AdminPageProps<RoleRequestsData> & {
    onStep: (step: RoleRequestsStep) => Promise<AdminStepAnswer>;
    /** Bezeichnung je Rolle */
    roleLabels?: Record<string, string>;
    /** Personen der eigenen Organisation suchen; ohne Angabe fehlt «Rolle beantragen» */
    onFindAccount?: (query: string) => Promise<AdminAccountHit[]>;
};

const STAND: Record<RoleRequestStatus, { variant: BadgeVariant; label: () => string }> = {
    pending: { variant: 'warning', label: () => tr('offen') },
    approved: { variant: 'success', label: () => tr('bestätigt') },
    rejected: { variant: 'secondary', label: () => tr('abgelehnt') },
    expired: { variant: 'outline', label: () => tr('verfallen') },
};

export function RoleRequests({ data, onStep, roleLabels = {}, onFindAccount, ...frame }: RoleRequestsProps) {
    useUiLanguage();
    const step = useAdminStep(onStep);
    const [offen, setOffen] = useState<{ step: 'approve' | 'reject'; item: RoleRequestsData['items'][number] } | null>(null);
    const [neu, setNeu] = useState(false);
    const [meldung, setMeldung] = useState('');
    const rolle = (r: string) => (Object.hasOwn(roleLabels, r) ? roleLabels[r] : r);
    const entscheiden = async () => {
        if (!offen || !(await step.run({ step: offen.step, id: offen.item.id }))) return;
        setMeldung(offen.step === 'approve' ? tr('Der Antrag ist bestätigt. Die Rolle gilt jetzt.') : tr('Der Antrag ist abgelehnt.'));
        setOffen(null);
    };
    return (
        <AdminFrame data-edx="core-rollenantraege" slot="role-requests" data={data} {...frame}>
            {() => (
                <>
                    <StepNotice text={meldung} />
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="max-w-prose text-sm text-muted-foreground">{tr('Eine Rolle gilt erst, wenn eine zweite Person den Antrag bestätigt. Offene Anträge verfallen spätestens nach 30 Tagen.')}</p>
                        {data!.can.request && onFindAccount && (
                            <Button icon={<PlusSymbol />} onClick={() => setNeu(true)}>
                                {tr('Rolle beantragen')}
                            </Button>
                        )}
                    </div>
                    <AdminTable
                        caption={tr('Rollenanträge')}
                        empty={tr('Keine Rollenanträge.')}
                        rows={data!.items.map((item) => ({ id: item.id, person: personText(item.person), rolle: rolle(item.role), von: personText(item.requested_by), am: serverTimeText(item.requested_at, undefined, true) ?? '–', item }))}
                        columns={[
                            { key: 'person', label: tr('Person'), card: 'title', wrap: true },
                            { key: 'rolle', label: tr('Rolle'), wrap: true },
                            {
                                key: 'gilt',
                                label: tr('Gilt für'),
                                wrap: true,
                                sortValue: () => '',
                                cell: ({ item }) => `${item.scope === 'organization' ? tr('ganze Organisation') : tr('unbekannt')}, ${item.valid_until ? tr('bis {0}', serverTimeText(item.valid_until, undefined, true)) : tr('unbefristet')}`,
                            },
                            {
                                key: 'stand',
                                label: tr('Stand'),
                                wrap: true,
                                sortValue: ({ item }) => item.status,
                                cell: ({ item }) => {
                                    const s = Object.hasOwn(STAND, item.status) ? STAND[item.status] : { variant: 'outline' as const, label: () => tr('unbekannt') };
                                    return (
                                        <span className="grid justify-items-start gap-1">
                                            <Badge variant={s.variant}>{s.label()}</Badge>
                                            {item.status === 'pending' && (
                                                <span className="text-muted-foreground">
                                                    {item.reason && `${data!.reasons[item.reason] ?? tr('Grund unbekannt')} · `}
                                                    {tr('verfällt am {0}', serverTimeText(item.expires_at, undefined, true) ?? '–')}
                                                </span>
                                            )}
                                            {item.status !== 'pending' && item.decided_at && <span className="text-muted-foreground">{serverTimeText(item.decided_at, undefined, true)}</span>}
                                        </span>
                                    );
                                },
                            },
                            { key: 'von', label: tr('Beantragt von'), wrap: true },
                            { key: 'am', label: tr('Beantragt am'), sortValue: ({ item }) => item.requested_at },
                            {
                                key: 'aktionen',
                                label: tr('Aktionen'),
                                action: true,
                                cell: ({ item, person, rolle: r }) =>
                                    item.can_approve || item.can_reject ? (
                                        <span className="flex flex-wrap gap-2">
                                            {item.can_approve && (
                                                <Button size="sm" aria-label={tr('Bestätigen: {0}, {1}', person, r)} onClick={() => setOffen({ step: 'approve', item })}>
                                                    {tr('Bestätigen')}
                                                </Button>
                                            )}
                                            {item.can_reject && (
                                                <Button size="sm" variant="outline" aria-label={tr('Ablehnen: {0}, {1}', person, r)} onClick={() => setOffen({ step: 'reject', item })}>
                                                    {tr('Ablehnen')}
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
                        title={offen?.step === 'reject' ? tr('Antrag ablehnen?') : tr('Antrag bestätigen?')}
                        description={
                            offen && (offen.step === 'reject' ? tr('{0} erhält die Rolle «{1}» nicht.', personText(offen.item.person), rolle(offen.item.role)) : tr('{0} hat danach die Rolle «{1}».', personText(offen.item.person), rolle(offen.item.role)))
                        }
                        confirmLabel={offen?.step === 'reject' ? tr('Ablehnen') : tr('Bestätigen')}
                        step={step}
                        onSubmit={() => void entscheiden()}
                        size="sm"
                    />
                    {neu && onFindAccount && (
                        <NeuerAntrag
                            data={data!}
                            rolle={rolle}
                            onFindAccount={onFindAccount}
                            onStep={onStep}
                            onClose={(gestellt) => {
                                setNeu(false);
                                if (gestellt) setMeldung(tr('Der Antrag ist gestellt. Eine zweite Person entscheidet.'));
                            }}
                        />
                    )}
                </>
            )}
        </AdminFrame>
    );
}

function NeuerAntrag({ data, rolle, onFindAccount, onStep, onClose }: { data: RoleRequestsData; rolle: (r: string) => string; onFindAccount: NonNullable<RoleRequestsProps['onFindAccount']>; onStep: RoleRequestsProps['onStep']; onClose: (gestellt: boolean) => void }) {
    const step = useAdminStep(onStep);
    const [konto, setKonto] = useState<string | null>(null);
    const [wahl, setWahl] = useState('');
    const [grund, setGrund] = useState('');
    const [nummer, setNummer] = useState('');
    const [geprueft, setGeprueft] = useState(false);
    const fehlt = (wert: string | null) => (geprueft && !wert ? tr('Bitte wählen.') : undefined);
    const senden = async () => {
        setGeprueft(true);
        if (!konto || !wahl || !grund || caseProblem(nummer)) return;
        if (await step.run({ step: 'request', account: konto, role: wahl, mandate_reference: nummer.trim(), reason: grund })) onClose(true);
    };
    return (
        <StepDialog open onClose={() => onClose(false)} title={tr('Rolle beantragen')} description={tr('Ohne Freitext: Angaben zu Gesundheit oder Familie gehören nicht hierher.')} confirmLabel={tr('Beantragen')} step={step} onSubmit={() => void senden()}>
            <AccountSearch onFind={onFindAccount} value={konto} onChange={setKonto} />
            {fehlt(konto) && (
                <p role="alert" className="text-sm text-destructive-foreground">
                    {tr('Bitte eine Person suchen und wählen.')}
                </p>
            )}
            <Field label={tr('Rolle')} required error={fehlt(wahl)}>
                <NativeSelect placeholder={tr('Bitte wählen')} value={wahl} onChange={(e) => setWahl(e.target.value)}>
                    {data.roles.map((r) => (
                        <option key={r} value={r}>
                            {rolle(r)}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <Field label={tr('Grund')} required error={fehlt(grund)}>
                <NativeSelect placeholder={tr('Bitte wählen')} value={grund} onChange={(e) => setGrund(e.target.value)}>
                    {Object.entries(data.reasons).map(([key, text]) => (
                        <option key={key} value={key}>
                            {text}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            <CaseField value={nummer} onChange={setNummer} error={geprueft ? caseProblem(nummer) : ''} label={tr('Geschäftsnummer des Auftrags')} />
        </StepDialog>
    );
}
