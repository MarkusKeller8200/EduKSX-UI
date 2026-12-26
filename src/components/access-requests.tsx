import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { fill } from '../lib/address-list';
import { CountedList } from '../lib/address-list-field';
import { cn } from '../lib/cn';
import { Facts, PortalHead, useResultFocus, useStep, type Outcome } from '../lib/portal';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { Checkbox } from './field';
import { day, validity } from './rights-overview';
import { ClockSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Anträge mit zweiter Person» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76, #255;
 * EduKSX-Architektur KONZEPT-IDENT §3b VS8, KONZEPT-ROLLEN VM5, VM10, HI4).
 * - Der Baustein entscheidet nichts. Mögliche Schritte stehen in den Daten (`actions`); Ident prüft jeden Schritt selbst.
 *   Zusätzlich bestätigt oder lehnt hier nie jemand den eigenen Antrag oder einen Antrag zum eigenen Konto ab.
 * - Ohne zweite Person bleibt der Antrag offen; es gibt keinen Weg daran vorbei.
 * - Kein Freitext und keine Begründung: Betroffene erfahren den Ausgang ohne Grund (VS11).
 * - Kein Export, kein Speichern im Browser. Meldungen nennen den Ausweg, nie den technischen Grund.
 */

/**
 * Rolle vergeben, Rolle «Admin» in der Organisation, längere oder wiederholte Aussetzung, Zuordnung einer Funktion zu
 * einer Rolle im Modul (`RoleMapping`); bei `mapping` steht in `person` die Funktion statt einer Person.
 * Ganze Listen (#293): Einladungen versenden (`invite_list`, SL3) und Zugehörigkeiten entziehen (`revoke_list`, SL4); wen es
 * betrifft, steht in `people`, und `person` bleibt leer.
 */
export type AccessRequestKind = 'assign' | 'admin' | 'suspend' | 'mapping' | 'invite_list' | 'revoke_list';
export type AccessRequestAction = 'approve' | 'reject' | 'withdraw';
export type AccessRequestProblem = 'not_possible' | 'same_person' | 'changed' | 'unavailable';
export type AccessRequestResult = 'approved' | 'rejected' | 'withdrawn' | 'cancelled' | AccessRequestProblem;

export type AccessRequest = {
    /** Kennung des Antrags in Ident; geht unverändert an `onAction` zurück */
    id: string;
    kind: AccessRequestKind;
    person: string;
    /** Nur bei ganzen Listen: Adressen bei `invite_list`, Namen bei `revoke_list`; die zweite Person sieht sie vor dem Entscheid */
    people?: string[];
    /** Der Antrag betrifft das eigene Konto: kein Bestätigen und kein Ablehnen */
    person_self: boolean;
    /** Bezeichnung der Rolle; bei `admin` nicht nötig */
    role: string | null;
    description: string | null;
    /** Geltungsbereich in Worten, z. B. ein Schulhaus; bei `invite_list` die Personengruppe */
    scope: string | null;
    valid_from: string | null;
    valid_until: string | null;
    requested_by: string;
    /** Von der angemeldeten Person gestellt: nur zurückziehen */
    requested_self: boolean;
    requested_at: string;
    expires_at: string | null;
    /** Wartefrist: Bestätigen geht erst ab diesem Tag; vorher nennen die Daten `approve` nicht */
    approve_from: string | null;
    /**
     * Personen, die dieses Recht schon haben (HI4). Ist die Liste da, bestätigt die zweite Person ausdrücklich, dass
     * niemand davon dieselbe Person mit einem anderen Konto ist. `null`, wenn die Rolle das nicht verlangt.
     */
    holders: string[] | null;
    actions: AccessRequestAction[];
};

/** Daten einer Organisation (VS6: nie mehrere). Tage als `JJJJ-MM-TT`. */
export type AccessRequestsData = {
    organization: { name: string };
    /** Gibt es ausser der angemeldeten Person jemanden, der bestätigen kann? */
    second_person_available: boolean;
    requests: AccessRequest[];
};

/** `different_person` nur bei `approve`, wenn der Antrag `holders` nennt */
export type AccessRequestDecision = { action: 'approve'; id: string; different_person?: true } | { action: 'reject' | 'withdraw'; id: string };

export const ACCESS_REQUESTS_LABELS = texts({
    title: 'Offene Anträge',
    school: 'Schule',
    intro: 'Weitreichende Rollen gelten erst, wenn eine zweite Person den Antrag bestätigt. Bis dahin ändert sich nichts.',
    forDecision: 'Zu entscheiden',
    others: 'Warten auf eine andere Person',
    noneTitle: 'Keine offenen Anträge',
    none: 'Neue Anträge erscheinen hier, sobald jemand eine weitreichende Rolle vergeben will.',
    noSecondTitle: 'Zweite Person fehlt',
    noSecond: 'An dieser Schule kann sonst niemand Anträge bestätigen. Eigene Anträge bleiben offen, bis eine weitere Admin-Person bestimmt ist.',
    kindAssign: 'Rolle geben',
    kindAdmin: 'Rolle in der Schule',
    kindSuspend: 'Rolle aussetzen',
    kindMapping: 'Rolle im Modul',
    kindInviteList: 'Liste einladen',
    kindRevokeList: 'Zugehörigkeiten entziehen',
    inviteList: '{n} Einladungen',
    revokeList: '{n} Personen',
    inviteListPeople: 'Adressen',
    revokeListPeople: 'Betroffene Personen',
    approveInviteList: 'Danach gehen die Einladungen raus. Bitte prüfen, dass keine Lernenden auf der Liste stehen.',
    approveRevokeList: 'Diese Personen verlieren danach den Zugang zur Schule und alle Rollen, die daran hängen.',
    rejectList: 'Es ändert sich nichts. Der Antrag wird mit seiner Liste gelöscht.',
    group: 'Gruppe',
    functionRole: 'Funktion an der Schule',
    admin: 'Admin',
    adminDescription: 'Verwaltet Zugehörigkeiten und Rollen der Schule.',
    unknownRole: 'Rolle ohne Bezeichnung',
    person: 'Person',
    role: 'Rolle',
    scope: 'Geltungsbereich',
    period: 'Zeitraum',
    requestedBy: 'Beantragt von',
    requestedOn: 'am',
    expires: 'Verfällt am',
    unknown: 'nicht angegeben',
    ownRequest: 'eigener Antrag',
    ownAccount: 'eigenes Konto',
    ownRequestHint: 'Den eigenen Antrag bestätigt eine andere Person.',
    ownAccountHint: 'Über Rollen für das eigene Konto entscheidet eine andere Person.',
    ownMappingHint: 'Wer die Funktion selbst hat, kann die Zuordnung nicht bestätigen.',
    rejectMapping: 'Es ändert sich nichts. Die Zuordnung bleibt ohne Wirkung.',
    waiting: 'Bestätigen möglich ab',
    approve: 'Bestätigen',
    reject: 'Ablehnen',
    withdraw: 'Zurückziehen',
    ofRequest: 'Antrag für',
    approveTitle: 'Antrag bestätigen?',
    rejectTitle: 'Antrag ablehnen?',
    withdrawTitle: 'Antrag zurückziehen?',
    approveAssign: 'Die Rolle gilt danach für diese Person.',
    approveMapping: 'Alle Personen mit dieser Funktion erhalten danach die Rolle im Modul.',
    approveSuspend: 'Die Rolle gibt der Person im genannten Zeitraum keine Rechte.',
    rejectText: 'Es ändert sich nichts. Die Person erfährt, dass der Antrag abgelehnt ist, ohne Begründung.',
    withdrawText: 'Es ändert sich nichts. Ein neuer Antrag ist jederzeit möglich.',
    holders: 'Dieses Recht haben an der Schule schon',
    noHolders: 'Dieses Recht hat an der Schule noch niemand.',
    differentPerson: 'Ich bestätige: Keine dieser Personen ist dieselbe Person mit einem anderen Konto.',
    differentPersonNone: 'Ich bestätige: Die Person ist nicht dieselbe wie jene, die den Antrag gestellt hat.',
    differentPersonMissing: 'Zum Bestätigen dieses Feld ankreuzen.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Anträge werden geladen',
    loadTitle: 'Anträge nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Dieser Schritt ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemSamePerson: 'Diesen Antrag muss eine andere Person entscheiden.',
    problemChanged: 'Der Antrag hat sich inzwischen geändert oder ist erledigt. Die Seite neu laden.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultApproved: 'Antrag bestätigt. Die Änderung gilt jetzt.',
    resultRejected: 'Antrag abgelehnt. Es wurde nichts geändert.',
    resultWithdrawn: 'Antrag zurückgezogen.',
    resultCancelled: 'Abgebrochen. Der Antrag bleibt offen.',
});
export type AccessRequestsLabels = typeof ACCESS_REQUESTS_LABELS;

export type AccessRequestsProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: AccessRequestsData | null;
    /** Laden gescheitert: Hinweis statt Liste, auch wenn noch alte Daten da sind */
    loadProblem?: AccessRequestProblem | null;
    onRetry?: () => void;
    /**
     * Schritt ausführen. Ohne Rückgabewert schliesst der Dialog; den Ausgang zeigt danach `result`. Eine Ablehnung als
     * Rückgabewert (oder ein abgelehntes Promise) erscheint im Dialog.
     */
    onAction: (decision: AccessRequestDecision) => Promise<AccessRequestProblem | void>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: AccessRequestResult | null;
    onDismissResult?: () => void;
    /** Ebene der Hauptüberschrift, die Anträge liegen zwei tiefer */
    level?: 2 | 3;
    labels?: Partial<AccessRequestsLabels>;
    className?: string;
};

type Step = { action: AccessRequestAction; entry: AccessRequest };

function problemText(problem: string, t: AccessRequestsLabels): string {
    switch (problem) {
        case 'same_person':
            return t.problemSamePerson;
        case 'changed':
            return t.problemChanged;
        case 'unavailable':
            return t.problemUnavailable;
        default:
            return t.problemNotPossible;
    }
}

function outcomeOf(result: AccessRequestResult, t: AccessRequestsLabels): Outcome {
    switch (result) {
        case 'approved':
            return { variant: 'success', text: t.resultApproved };
        case 'rejected':
            return { variant: 'success', text: t.resultRejected };
        case 'withdrawn':
            return { variant: 'success', text: t.resultWithdrawn };
        case 'cancelled':
            return { variant: 'info', text: t.resultCancelled };
        default:
            return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
    }
}

/** Schritte, die der Baustein anbietet: nie über den eigenen Antrag oder das eigene Konto entscheiden. */
function offered(r: AccessRequest): AccessRequestAction[] {
    return (['approve', 'reject', 'withdraw'] as const).filter((a) => r.actions.includes(a) && (a === 'withdraw' ? r.requested_self : !r.requested_self && !r.person_self));
}

const kindText = (r: AccessRequest, t: AccessRequestsLabels) => ({ assign: t.kindAssign, admin: t.kindAdmin, suspend: t.kindSuspend, mapping: t.kindMapping, invite_list: t.kindInviteList, revoke_list: t.kindRevokeList })[r.kind] ?? t.role;
const isList = (r: AccessRequest) => r.kind === 'invite_list' || r.kind === 'revoke_list';
/** Überschrift des Antrags: Person, Funktion oder bei Listen die Anzahl */
const subject = (r: AccessRequest, t: AccessRequestsLabels) => (isList(r) ? fill(r.kind === 'invite_list' ? t.inviteList : t.revokeList, { n: r.people?.length ?? 0 }) : r.person);
const scopeText = (r: AccessRequest, t: AccessRequestsLabels) => (r.kind === 'invite_list' ? t.group : t.scope);
const roleName = (r: AccessRequest, t: AccessRequestsLabels) => r.role ?? (r.kind === 'admin' ? t.admin : t.unknownRole);

/** Formular eines Schritts; wird mit jedem Öffnen neu angelegt, darum bleibt kein Haken stehen. */
function StepForm({ step, t, formId, onSubmit }: { step: Step; t: AccessRequestsLabels; formId: string; onSubmit: (decision: AccessRequestDecision) => void }) {
    useUiLanguage();
    const { action, entry } = step;
    const [different, setDifferent] = useState(false);
    const [missing, setMissing] = useState(false);
    const asks = action === 'approve' && entry.holders !== null;
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (asks && !different) {
            setMissing(true);
            return;
        }
        if (action === 'approve') onSubmit({ action, id: entry.id, ...(asks ? { different_person: true as const } : {}) });
        else onSubmit({ action, id: entry.id });
    };
    return (
        <form id={formId} noValidate onSubmit={submit} className="grid gap-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                {isList(entry) ? (
                    <>
                        <dt className="text-muted-foreground">{kindText(entry, t)}</dt>
                        <dd className="min-w-0 break-words font-medium">{subject(entry, t)}</dd>
                    </>
                ) : (
                    <>
                        <dt className="text-muted-foreground">{entry.kind === 'mapping' ? t.functionRole : t.person}</dt>
                        <dd className="min-w-0 break-words font-medium" translate="no">
                            {entry.person}
                        </dd>
                        <dt className="text-muted-foreground">{kindText(entry, t)}</dt>
                        <dd className="min-w-0 break-words font-medium">{roleName(entry, t)}</dd>
                    </>
                )}
                {entry.scope && (
                    <>
                        <dt className="text-muted-foreground">{scopeText(entry, t)}</dt>
                        <dd className="min-w-0 break-words">{entry.scope}</dd>
                    </>
                )}
                {entry.kind !== 'mapping' && !isList(entry) && (
                    <>
                        <dt className="text-muted-foreground">{t.period}</dt>
                        <dd>{validity(entry.valid_from, entry.valid_until)}</dd>
                    </>
                )}
                <dt className="text-muted-foreground">{t.requestedBy}</dt>
                <dd className="min-w-0 break-words" translate="no">
                    {entry.requested_by}
                </dd>
            </dl>
            <p>{action === 'approve' ? { suspend: t.approveSuspend, mapping: t.approveMapping, assign: t.approveAssign, admin: t.approveAssign, invite_list: t.approveInviteList, revoke_list: t.approveRevokeList }[entry.kind] : action === 'reject' ? (isList(entry) ? t.rejectList : entry.kind === 'mapping' ? t.rejectMapping : t.rejectText) : t.withdrawText}</p>
            {isList(entry) && <CountedList title={entry.kind === 'invite_list' ? t.inviteListPeople : t.revokeListPeople} items={(entry.people ?? []).map((p) => <span translate="no">{p}</span>)} />}
            {asks && (
                <div className="grid gap-3 rounded-lg border border-border p-3">
                    {entry.holders!.length > 0 ? (
                        <div className="grid gap-1">
                            <p className="font-medium">{t.holders}</p>
                            <ul className="list-disc pl-5" translate="no">
                                {entry.holders!.map((name, i) => (
                                    <li key={i}>{name}</li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <p>{t.noHolders}</p>
                    )}
                    <Checkbox
                        label={entry.holders!.length > 0 ? t.differentPerson : t.differentPersonNone}
                        required
                        checked={different}
                        error={missing && !different ? t.differentPersonMissing : undefined}
                        onChange={(e) => setDifferent(e.target.checked)}
                    />
                </div>
            )}
            <p className="text-muted-foreground">{t.freshLogin}</p>
        </form>
    );
}

export function AccessRequests({ data, loadProblem, onRetry, onAction, result, onDismissResult, level = 2, labels, className }: AccessRequestsProps) {
    useUiLanguage();
    const t = { ...ACCESS_REQUESTS_LABELS, ...labels };
    const HList = `h${level + 1}` as 'h3';
    const HRequest = `h${level + 2}` as 'h4';
    const baseId = useId();
    const formId = `${baseId}-form`;
    const resultRef = useResultFocus(result);
    const { step, sending, problem, open, close, submit } = useStep<Step, AccessRequestDecision>(onAction);

    const shown = loadProblem ? null : data;
    const mine = shown?.requests.filter((r) => !r.requested_self && !r.person_self) ?? [];
    const others = shown?.requests.filter((r) => r.requested_self || r.person_self) ?? [];
    const titles = { approve: t.approveTitle, reject: t.rejectTitle, withdraw: t.withdrawTitle };
    const actionLabels = { approve: t.approve, reject: t.reject, withdraw: t.withdraw };

    const item = (r: AccessRequest): ReactNode => (
        <li key={r.id} data-edx="antraege" data-slot="access-request" className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <HRequest className="min-w-0 break-words font-semibold" translate="no">
                        {subject(r, t)}
                    </HRequest>
                    {r.person_self && r.kind !== 'mapping' && <Badge variant="outline">{t.ownAccount}</Badge>}
                    {r.requested_self && <Badge variant="outline">{t.ownRequest}</Badge>}
                </div>
                <div className="flex flex-wrap gap-2">
                    {offered(r).map((a) => (
                        <Button key={a} variant="outline" size="sm" onClick={() => open({ action: a, entry: r })}>
                            {actionLabels[a]}
                            <span className="sr-only">{`, ${t.ofRequest} ${subject(r, t)}: ${isList(r) ? kindText(r, t) : roleName(r, t)}`}</span>
                        </Button>
                    ))}
                </div>
            </div>
            <div className="grid gap-1">
                <p>
                    <span className="text-muted-foreground">
                        {kindText(r, t)}
                        {!isList(r) && ': '}
                    </span>
                    {!isList(r) && <span className="font-medium">{roleName(r, t)}</span>}
                </p>
                {(r.description ?? (r.kind === 'admin' ? t.adminDescription : null)) && <p className="text-muted-foreground">{r.description ?? t.adminDescription}</p>}
            </div>
            {(r.person_self || r.requested_self) && <p className="text-muted-foreground">{r.person_self ? (r.kind === 'mapping' ? t.ownMappingHint : t.ownAccountHint) : t.ownRequestHint}</p>}
            {day(r.approve_from) && (
                <p className="flex items-center gap-1.5">
                    <ClockSymbol /> {t.waiting} {day(r.approve_from)}
                </p>
            )}
            <Facts
                items={[
                    ...(r.scope ? [[scopeText(r, t), r.scope] as [string, ReactNode]] : []),
                    ...(r.kind === 'mapping' || isList(r) ? [] : [[t.period, validity(r.valid_from, r.valid_until)] as [string, ReactNode]]),
                    [t.requestedBy, `${r.requested_by}, ${t.requestedOn} ${day(r.requested_at) ?? t.unknown}`],
                    ...(day(r.expires_at) ? [[t.expires, day(r.expires_at)] as [string, ReactNode]] : []),
                ]}
            />
        </li>
    );
    const list = (id: string, title: string, entries: AccessRequest[]) =>
        entries.length > 0 && (
            <section aria-labelledby={`${baseId}-${id}`} className="grid gap-3">
                <HList id={`${baseId}-${id}`} className="text-base font-semibold">
                    {title} ({entries.length})
                </HList>
                <ul className="grid gap-3">{entries.map(item)}</ul>
            </section>
        );

    return (
        <div data-edx="antraege" data-slot="access-requests" className={cn('grid gap-6', className)}>
            <PortalHead
                level={level}
                organization={shown?.organization.name ?? null}
                outcome={result ? outcomeOf(result, t) : null}
                outcomeRef={resultRef}
                onDismissResult={onDismissResult}
                loadProblem={loadProblem ? problemText(loadProblem, t) : null}
                onRetry={onRetry}
                loading={!shown && !loadProblem}
                text={t}
            />

            {shown && !shown.second_person_available && (
                <Alert variant="warning" title={t.noSecondTitle}>
                    {t.noSecond}
                </Alert>
            )}
            {shown && shown.requests.length === 0 && <EmptyState title={t.noneTitle} description={t.none} />}
            {list('mine', t.forDecision, mine)}
            {list('others', t.others, others)}

            <Dialog
                open={step !== null && shown !== null}
                onOpenChange={(next) => {
                    if (!next) close();
                }}
                title={step ? titles[step.action] : ''}
                footer={
                    <>
                        <Button variant="outline" disabled={sending} onClick={close}>
                            {t.cancel}
                        </Button>
                        <Button type="submit" form={formId} variant={step?.action === 'reject' ? 'destructive' : undefined} loading={sending}>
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
