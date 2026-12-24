import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { SkeletonText } from './loading';
import { RadioGroup } from './radio-group';
import { day, validity } from './rights-overview';
import { CheckSymbol, ClockSymbol, MinusSymbol } from './symbols';

/*
 * Baustein «Zugehörigkeiten und Übersicht der Organisation» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76,
 * #255; EduKSX-Architektur KONZEPT-IDENT §3b, Etappe 1: VS7, VS9, VS10).
 * - Der Baustein entscheidet nichts. Mögliche Schritte stehen in den Daten (`actions`); Ident prüft jeden Schritt selbst.
 *   Zusätzlich bietet er nie Schritte an der eigenen Person an.
 * - Die Rolle «Admin» entsteht nie direkt, sondern als Antrag mit zweiter Person (VS8).
 * - Datenminimierung (VS10): Die Typen kennen nur Name, Anmeldeweg, Rollen, Fristen und Stand. Die E-Mail-Adresse nur,
 *   wenn sie gleichnamige Personen unterscheidet. Keine Kennung des Anbieters, keine Anmeldezeit, keine andere Schule.
 * - Kein Export, kein Speichern im Browser. Meldungen nennen den Ausweg, nie den technischen Grund.
 */

export type MembershipRole = 'member' | 'admin';
export type MembershipLogin = 'edulog' | 'school_account' | 'passkey';
/** Woher der Vorschlag kommt: Edulog, Abgleich mit der Personalgruppe, Einladung oder Anfrage */
export type MembershipSource = 'edulog' | 'directory' | 'invitation' | 'request';
export type MembershipProblem = 'not_possible' | 'last_admin' | 'changed' | 'unavailable';
/** Ausgang nach einer frischen Anmeldung oder direkt nach dem Schritt */
export type MembershipResult = 'confirmed' | 'requested' | 'rejected' | 'revoked' | 'cancelled' | MembershipProblem;

export type MembershipProposal = {
    /** Kennung des Vorschlags in Ident; geht unverändert an `onAction` zurück */
    id: string;
    name: string;
    /** Nur, wenn der Anbieter sie liefern darf und gleichnamige Personen sonst nicht zu unterscheiden sind */
    email: string | null;
    login: MembershipLogin;
    source: MembershipSource;
    /** Vorgeschlagene Rolle in der Organisation */
    role: MembershipRole;
    proposed_at: string;
    expires_at: string | null;
    actions: ('confirm' | 'reject')[];
};

export type MemberFunctionRole = {
    role: string;
    name: string;
    state: 'active' | 'suspended' | 'pending' | 'inactive';
    valid_from: string | null;
    valid_until: string | null;
    /** Name der Person oder Stelle, die vergeben hat */
    granted_by: string | null;
};

export type OrganizationMember = {
    /** Kennung der Zugehörigkeit; geht unverändert an `onAction` zurück */
    id: string;
    name: string;
    email: string | null;
    login: MembershipLogin;
    /** Eigenes Konto der angemeldeten Person: keine Schritte */
    self: boolean;
    role: MembershipRole;
    /** Antrag auf die Rolle «Admin» wartet auf die zweite Person; bis dahin gilt `role` */
    admin_pending: boolean;
    since: string;
    until: string | null;
    granted_by: string | null;
    roles: MemberFunctionRole[];
    actions: 'revoke'[];
};

/** Daten einer Organisation (VS6: nie mehrere). Tage als `JJJJ-MM-TT`. */
export type MembershipsData = {
    organization: { name: string };
    proposals: MembershipProposal[];
    members: OrganizationMember[];
};

export type MembershipRequest = { action: 'confirm'; id: string; role: MembershipRole } | { action: 'reject' | 'revoke'; id: string };

export const MEMBERSHIPS_LABELS = {
    title: 'Zugehörigkeiten',
    school: 'Schule',
    intro: 'Wer gehört zur Schule und mit welchen Rollen? Jede Änderung verlangt eine frische Anmeldung mit Passkey.',
    proposals: 'Offene Vorschläge',
    proposalsHint: 'Diese Personen haben noch keinen Zugang. Nur bestätigen, wer wirklich an der Schule arbeitet.',
    noProposalsTitle: 'Keine offenen Vorschläge',
    noProposals: 'Neue Vorschläge entstehen, wenn sich eine Person der Schule zum ersten Mal anmeldet.',
    members: 'Personen der Schule',
    noMembersTitle: 'Keine Personen gefunden',
    noMembers: 'Es gibt keine bestätigten Zugehörigkeiten für diese Auswahl.',
    self: 'eigenes Konto',
    selfHint: 'Die eigene Zugehörigkeit ändert eine andere Admin-Person der Schule.',
    login: 'Anmeldung',
    loginEdulog: 'Edulog',
    loginSchoolAccount: 'Schulkonto',
    loginPasskey: 'Passkey',
    unknown: 'nicht angegeben',
    email: 'E-Mail',
    source: 'Herkunft',
    sourceEdulog: 'Edulog',
    sourceDirectory: 'Personalgruppe der Schule',
    sourceInvitation: 'Einladung',
    sourceRequest: 'Anfrage der Person',
    proposed: 'Vorgeschlagen am',
    expires: 'Verfällt am',
    proposedRole: 'Vorgeschlagene Rolle',
    membership: 'Zugehörigkeit',
    grantedBy: 'durch',
    roleMember: 'Mitglied',
    roleAdmin: 'Admin',
    roleMemberHint: 'Gehört zur Schule. Rollen in den Modulen kommen separat dazu.',
    roleAdminHint: 'Verwaltet Zugehörigkeiten und Rollen der Schule. Gilt erst, wenn eine zweite Person den Antrag bestätigt.',
    adminPending: 'Antrag auf Admin offen',
    functionRoles: 'Rollen',
    noRoles: 'Keine weiteren Rollen.',
    active: 'wirksam',
    suspended: 'ausgesetzt',
    pending: 'Antrag offen',
    inactive: 'nicht wirksam',
    confirm: 'Bestätigen',
    reject: 'Ablehnen',
    revoke: 'Entziehen',
    ofMembership: 'Zugehörigkeit',
    person: 'Person',
    confirmTitle: 'Zugehörigkeit bestätigen?',
    rejectTitle: 'Vorschlag ablehnen?',
    revokeTitle: 'Zugehörigkeit entziehen?',
    roleLegend: 'Rolle in der Schule',
    rejectText: 'Der Vorschlag wird mit seinen Angaben gelöscht. Ein neuer entsteht erst bei der nächsten Anmeldung der Person.',
    revokeText: 'Die Person verliert den Zugang zu dieser Schule und alle Rollen, die daran hängen.',
    revokeDelete: 'Ein Konto ohne Zugehörigkeit löscht Ident nach einer Frist endgültig.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Zugehörigkeiten werden geladen',
    loadTitle: 'Zugehörigkeiten nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Diese Änderung ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemLastAdmin: 'Die Schule braucht mindestens eine Admin-Person. Zuerst eine weitere bestimmen, dann entziehen.',
    problemChanged: 'Die Angaben haben sich inzwischen geändert. Die Seite neu laden und nochmals versuchen.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultConfirmed: 'Zugehörigkeit bestätigt.',
    resultRequested: 'Zugehörigkeit bestätigt und Antrag auf Admin gestellt. Die Rolle gilt, sobald eine zweite Person bestätigt.',
    resultRejected: 'Vorschlag abgelehnt und gelöscht.',
    resultRevoked: 'Zugehörigkeit entzogen.',
    resultCancelled: 'Abgebrochen. Es wurde nichts geändert.',
};
export type MembershipsLabels = typeof MEMBERSHIPS_LABELS;

export type MembershipsProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: MembershipsData | null;
    /** Laden gescheitert: Hinweis statt Listen, auch wenn noch alte Daten da sind */
    loadProblem?: MembershipProblem | null;
    onRetry?: () => void;
    /**
     * Schritt ausführen. Ohne Rückgabewert schliesst der Dialog; den Ausgang zeigt danach `result`. Eine Ablehnung als
     * Rückgabewert (oder ein abgelehntes Promise) erscheint im Dialog. Für eine frische Anmeldung wechselt das Portal
     * die Seite und gibt das Promise nicht zurück.
     */
    onAction: (request: MembershipRequest) => Promise<MembershipProblem | void>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: MembershipResult | null;
    onDismissResult?: () => void;
    /** Nur einen Teil zeigen, z. B. auf zwei Seiten des Portals */
    sections?: ('proposals' | 'members')[];
    /** Suche oder Filter über den Personen, nur in der eigenen Organisation */
    toolbar?: ReactNode;
    /** Seitenwechsel unter den Personen */
    footer?: ReactNode;
    /** Ebene der Hauptüberschrift, die Personen liegen zwei tiefer */
    level?: 2 | 3;
    labels?: Partial<MembershipsLabels>;
    className?: string;
};

type Step = { action: 'confirm' | 'reject'; entry: MembershipProposal } | { action: 'revoke'; entry: OrganizationMember };

function problemText(problem: string, t: MembershipsLabels): string {
    switch (problem) {
        case 'last_admin':
            return t.problemLastAdmin;
        case 'changed':
            return t.problemChanged;
        case 'unavailable':
            return t.problemUnavailable;
        default:
            return t.problemNotPossible;
    }
}

function outcomeOf(result: MembershipResult, t: MembershipsLabels): { variant: 'success' | 'info' | 'warning'; title?: string; text: string } {
    switch (result) {
        case 'confirmed':
            return { variant: 'success', text: t.resultConfirmed };
        case 'rejected':
            return { variant: 'success', text: t.resultRejected };
        case 'revoked':
            return { variant: 'success', text: t.resultRevoked };
        case 'requested':
            return { variant: 'info', text: t.resultRequested };
        case 'cancelled':
            return { variant: 'info', text: t.resultCancelled };
        default:
            return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
    }
}

/** Unbekannte Werte aus einer neueren Fassung von Ident zeigen einen allgemeinen Text statt des Schlüssels. */
const loginText = (v: MembershipLogin, t: MembershipsLabels) => ({ edulog: t.loginEdulog, school_account: t.loginSchoolAccount, passkey: t.loginPasskey })[v] ?? t.unknown;
const sourceText = (v: MembershipSource, t: MembershipsLabels) => ({ edulog: t.sourceEdulog, directory: t.sourceDirectory, invitation: t.sourceInvitation, request: t.sourceRequest })[v] ?? t.unknown;
const roleText = (v: MembershipRole, t: MembershipsLabels) => (v === 'admin' ? t.roleAdmin : t.roleMember);

function Facts({ items }: { items: [string, ReactNode][] }) {
    return (
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {items.map(([label, value]) => (
                <div key={label} className="flex min-w-0 flex-wrap gap-x-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

function RoleState({ state, t }: { state: MemberFunctionRole['state']; t: MembershipsLabels }) {
    if (state === 'active') {
        return (
            <Badge variant="success">
                <CheckSymbol /> {t.active}
            </Badge>
        );
    }
    const text = { suspended: t.suspended, pending: t.pending, inactive: undefined }[state];
    return (
        <Badge variant="outline">
            {text ? <ClockSymbol /> : <MinusSymbol />} {text ?? t.inactive}
        </Badge>
    );
}

/** Formular eines Schritts; wird mit jedem Öffnen neu angelegt, darum bleibt keine Wahl stehen. */
function StepForm({ step, t, formId, onSubmit }: { step: Step; t: MembershipsLabels; formId: string; onSubmit: (request: MembershipRequest) => void }) {
    // Vorgabe ist immer «Mitglied»: Admin wählt die Schule ausdrücklich, auch wenn Edulog es vorschlägt
    const [role, setRole] = useState<MembershipRole>('member');
    const submit = (e: FormEvent) => {
        e.preventDefault();
        onSubmit(step.action === 'confirm' ? { action: 'confirm', id: step.entry.id, role } : { action: step.action, id: step.entry.id });
    };
    return (
        <form id={formId} noValidate onSubmit={submit} className="grid gap-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">{t.person}</dt>
                <dd className="min-w-0 break-words font-medium" translate="no">
                    {step.entry.name}
                </dd>
                {step.entry.email && (
                    <>
                        <dt className="text-muted-foreground">{t.email}</dt>
                        <dd className="min-w-0 break-words" translate="no">
                            {step.entry.email}
                        </dd>
                    </>
                )}
                {step.action === 'confirm' && (
                    <>
                        <dt className="text-muted-foreground">{t.proposedRole}</dt>
                        <dd>{roleText(step.entry.role, t)}</dd>
                    </>
                )}
            </dl>
            {step.action === 'confirm' && (
                <RadioGroup
                    legend={t.roleLegend}
                    required
                    value={role}
                    onChange={(value) => setRole(value as MembershipRole)}
                    options={[
                        { value: 'member', label: t.roleMember, hint: t.roleMemberHint },
                        { value: 'admin', label: t.roleAdmin, hint: t.roleAdminHint },
                    ]}
                />
            )}
            {step.action === 'reject' && <p>{t.rejectText}</p>}
            {step.action === 'revoke' && (
                <p>
                    {t.revokeText} {t.revokeDelete}
                </p>
            )}
            <p className="text-muted-foreground">{t.freshLogin}</p>
        </form>
    );
}

export function Memberships({ data, loadProblem, onRetry, onAction, result, onDismissResult, sections = ['proposals', 'members'], toolbar, footer, level = 2, labels, className }: MembershipsProps) {
    const t = { ...MEMBERSHIPS_LABELS, ...labels };
    const H = `h${level}` as 'h2';
    const HList = `h${level + 1}` as 'h3';
    const HPerson = `h${level + 2}` as 'h4';
    const formId = useId();
    const proposalsId = useId();
    const membersId = useId();
    const resultRef = useRef<HTMLDivElement>(null);
    const [step, setStep] = useState<Step | null>(null);
    const [sending, setSending] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        if (result) resultRef.current?.focus();
    }, [result]);

    const open = (next: Step) => {
        setProblem(null);
        setStep(next);
    };
    const submit = async (request: MembershipRequest) => {
        if (sending) return;
        setProblem(null);
        setSending(true);
        try {
            const rejected = await onAction(request);
            if (rejected) setProblem(rejected);
            else setStep(null);
        } catch {
            setProblem('unavailable');
        } finally {
            setSending(false);
        }
    };

    const shown = loadProblem ? null : data;
    const outcome = result ? outcomeOf(result, t) : null;
    const titles = { confirm: t.confirmTitle, reject: t.rejectTitle, revoke: t.revokeTitle };
    const actionLabels = { confirm: t.confirm, reject: t.reject, revoke: t.revoke };
    const card = 'grid gap-3 rounded-lg border border-border bg-card p-4 text-sm';
    const mail = (email: string | null): [string, ReactNode][] => (email ? [[t.email, <span key="m" translate="no">{email}</span>]] : []);

    return (
        <div data-edx="zugehoerigkeiten" data-slot="memberships" className={cn('grid gap-6', className)}>
            <div className="grid gap-1">
                <H className="text-lg font-semibold">{t.title}</H>
                {shown && (
                    <p className="text-sm text-muted-foreground">
                        {t.school}: <span translate="no">{shown.organization.name}</span>
                    </p>
                )}
                <p className="max-w-prose text-sm text-muted-foreground">{t.intro}</p>
            </div>

            {outcome && (
                <div ref={resultRef} tabIndex={-1} className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <Alert variant={outcome.variant} title={outcome.title} onDismiss={onDismissResult}>
                        {outcome.text}
                    </Alert>
                </div>
            )}

            {loadProblem && (
                <Alert
                    variant="destructive"
                    announce
                    title={t.loadTitle}
                    action={
                        onRetry && (
                            <Button variant="outline" size="sm" onClick={onRetry}>
                                {t.retry}
                            </Button>
                        )
                    }
                >
                    {problemText(loadProblem, t)}
                </Alert>
            )}

            {!shown && !loadProblem && (
                <div role="status">
                    <span className="sr-only">{t.loading}</span>
                    <SkeletonText lines={4} />
                </div>
            )}

            {shown && sections.includes('proposals') && (
                <section aria-labelledby={proposalsId} className="grid gap-3">
                    <div className="grid gap-1">
                        <HList id={proposalsId} className="text-base font-semibold">
                            {t.proposals}
                            {shown.proposals.length > 0 && ` (${shown.proposals.length})`}
                        </HList>
                        {shown.proposals.length > 0 && <p className="text-sm text-muted-foreground">{t.proposalsHint}</p>}
                    </div>
                    {shown.proposals.length === 0 ? (
                        <EmptyState title={t.noProposalsTitle} description={t.noProposals} />
                    ) : (
                        <ul className="grid gap-3">
                            {shown.proposals.map((p) => (
                                <li key={p.id} data-edx="zugehoerigkeiten" data-slot="memberships-proposal" className={card}>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <HPerson className="min-w-0 break-words font-semibold" translate="no">
                                            {p.name}
                                        </HPerson>
                                        <div className="flex flex-wrap gap-2">
                                            {(['confirm', 'reject'] as const)
                                                .filter((a) => p.actions.includes(a))
                                                .map((a) => (
                                                    <Button key={a} variant="outline" size="sm" onClick={() => open({ action: a, entry: p })}>
                                                        {actionLabels[a]}
                                                        <span className="sr-only">{`, ${t.ofMembership} ${p.name}`}</span>
                                                    </Button>
                                                ))}
                                        </div>
                                    </div>
                                    <Facts
                                        items={[
                                            ...mail(p.email),
                                            [t.source, sourceText(p.source, t)],
                                            [t.login, loginText(p.login, t)],
                                            [t.proposedRole, roleText(p.role, t)],
                                            [t.proposed, day(p.proposed_at) ?? t.unknown],
                                            ...(day(p.expires_at) ? [[t.expires, day(p.expires_at)] as [string, ReactNode]] : []),
                                        ]}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {shown && sections.includes('members') && (
                <section aria-labelledby={membersId} className="grid gap-3">
                    <HList id={membersId} className="text-base font-semibold">
                        {t.members}
                    </HList>
                    {toolbar}
                    {shown.members.length === 0 ? (
                        <EmptyState title={t.noMembersTitle} description={t.noMembers} />
                    ) : (
                        <ul className="grid gap-3">
                            {shown.members.map((m) => (
                                <li key={m.id} data-edx="zugehoerigkeiten" data-slot="memberships-member" className={card}>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                            <HPerson className="min-w-0 break-words font-semibold" translate="no">
                                                {m.name}
                                            </HPerson>
                                            <Badge variant="outline">{roleText(m.role, t)}</Badge>
                                            {m.admin_pending && (
                                                <Badge variant="outline">
                                                    <ClockSymbol /> {t.adminPending}
                                                </Badge>
                                            )}
                                            {m.self && <Badge variant="outline">{t.self}</Badge>}
                                        </div>
                                        {!m.self && m.actions.includes('revoke') && (
                                            <Button variant="outline" size="sm" onClick={() => open({ action: 'revoke', entry: m })}>
                                                {t.revoke}
                                                <span className="sr-only">{`, ${t.ofMembership} ${m.name}`}</span>
                                            </Button>
                                        )}
                                    </div>
                                    {m.self && <p className="text-muted-foreground">{t.selfHint}</p>}
                                    <Facts
                                        items={[
                                            ...mail(m.email),
                                            [t.login, loginText(m.login, t)],
                                            [t.membership, `${validity(m.since, m.until)}${m.granted_by ? `, ${t.grantedBy} ${m.granted_by}` : ''}`],
                                        ]}
                                    />
                                    {m.roles.length === 0 ? (
                                        <p className="text-muted-foreground">{t.noRoles}</p>
                                    ) : (
                                        <ul aria-label={`${t.functionRoles} ${m.name}`} className="grid divide-y divide-border border-t border-border">
                                            {m.roles.map((r) => (
                                                <li key={r.role} data-role-state={r.state} className="grid gap-1 py-3 last:pb-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="min-w-0 break-words font-medium">{r.name}</span>
                                                        <RoleState state={r.state} t={t} />
                                                    </div>
                                                    <p className="text-muted-foreground">
                                                        {validity(r.valid_from, r.valid_until)}
                                                        {r.granted_by && `, ${t.grantedBy} ${r.granted_by}`}
                                                    </p>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                    {footer}
                </section>
            )}

            <Dialog
                open={step !== null && shown !== null}
                onOpenChange={(next) => {
                    if (!next && !sending) setStep(null);
                }}
                title={step ? titles[step.action] : ''}
                footer={
                    <>
                        <Button variant="outline" disabled={sending} onClick={() => setStep(null)}>
                            {t.cancel}
                        </Button>
                        <Button type="submit" form={formId} variant={step && step.action !== 'confirm' ? 'destructive' : undefined} loading={sending}>
                            {step ? actionLabels[step.action] : ''}
                        </Button>
                    </>
                }
            >
                {step && <StepForm step={step} t={t} formId={formId} onSubmit={submit} />}
                {problem && (
                    <Alert variant="destructive" announce title={t.problemTitle}>
                        {problemText(problem, t)}
                    </Alert>
                )}
            </Dialog>
        </div>
    );
}
