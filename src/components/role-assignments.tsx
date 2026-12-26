import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { Field, Input, NativeSelect } from './field';
import { SkeletonText } from './loading';
import { RadioGroup } from './radio-group';
import { contactLink, day, suspension, validity } from './rights-overview';
import { CheckSymbol, ClockSymbol, MinusSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Rollen im Modul vergeben» (KONZEPT-BAUSTEINE 2.74, #264; EduKSX-Architektur KONZEPT-ROLLEN §8m, VM1–VM21).
 * Für Organisationen, die Ident führt: Die Vergabe beginnt im Modul, gespeichert und bestätigt wird in Ident.
 * - Der Baustein entscheidet nichts. Welche Rolle vergebbar ist und welche Schritte möglich sind, steht in den Daten;
 *   Ident prüft jeden Schritt selbst (VM7). Zusätzlich bietet er nie Schritte an der eigenen Person an.
 * - Jeder Schritt führt zu Ident und zurück. Vorher gilt nichts, darum heisst der Knopf «Weiter zu Ident».
 * - Er speichert nichts (VM8). Kann Ident nicht antworten, erscheint keine Liste, auch keine alte.
 * - Die Funktionsrolle einer Person kommt in den Daten nicht vor; eine Rolle nennt nur ihre Herkunft.
 * - Meldungen nennen den Ausweg, nie den technischen Grund; unbekannte Werte zeigen einen allgemeinen Text.
 */

export type AssignmentAction = 'assign' | 'revoke' | 'suspend' | 'resume';
/** Abschliessende Liste aus VM10; freien Text gibt es nicht */
export type SuspensionReason = 'task_paused' | 'long_absence' | 'responsibility_unclear' | 'requested_by_person';
export type AssignmentProblem = 'not_possible' | 'limit_reached' | 'review_pending' | 'changed' | 'unavailable';
/** Ausgang nach der Rückkehr von Ident */
export type AssignmentResult = 'assigned' | 'requested' | 'revoked' | 'suspended' | 'resumed' | 'cancelled' | AssignmentProblem;

export type AssignableRole = {
    role: string;
    name: string;
    description: string | null;
    /** Weitreichende Rechte: Die Vergabe ist ein Antrag, den eine zweite Person bestätigt (VM5) */
    second_person: boolean;
};

export type AssignedRole = {
    role: string;
    name: string;
    description: string | null;
    /** Eine Rolle kann aus einer Funktion und aus einer Vergabe im Modul stammen */
    sources: { origin: 'function' | 'module'; valid_from: string | null; valid_until: string | null }[];
    /** `resting`: ruht bis zur Bestätigung (VM3); `inactive`: nur beantragt, noch nie wirksam */
    state: 'active' | 'suspended' | 'resting' | 'inactive';
    /**
     * Offener Antrag, unabhängig vom Zustand: `assign` wartet auf die zweite Person (VM5), `suspend` auf die
     * Rechteverwaltung der Schule (VM10). Bis dahin gilt `state` weiter.
     */
    pending: 'assign' | 'suspend' | null;
    suspension: { since: string; until: string } | null;
    /** Schritte, die für diese Rolle möglich sind */
    actions: Exclude<AssignmentAction, 'assign'>[];
};

export type AssignmentPerson = {
    /** Kennung des Kontos im Modul; geht unverändert an `onAction` zurück */
    id: string;
    name: string;
    /** Eigenes Konto der angemeldeten Person: keine Schritte (VM4) */
    self: boolean;
    roles: AssignedRole[];
    /** Schlüssel aus `assignable_roles`, die diese Person erhalten kann */
    assignable: string[];
};

/** Daten der Seite, im Durchlauf von Ident geholt. Tage als `JJJJ-MM-TT`. */
export type RoleAssignmentsData = {
    organization: { name: string };
    people: AssignmentPerson[];
    /** Rollen, die das Modul kennzeichnet und die Schule freigegeben hat (VM3) */
    assignable_roles: AssignableRole[];
    /** Frühere Änderungen sind noch nicht gesichtet: kein Vergeben und Aussetzen (VM13) */
    review_pending: boolean;
    limits: {
        /** Frühestes Ende einer Vergabe oder Aussetzung */
        earliest_end: string;
        assign_until: string;
        /** Bis hier setzt eine Person allein aus, danach bestätigt die Rechteverwaltung der Schule (VM10) */
        suspend_alone_until: string;
        suspend_until: string;
    };
    /** Rechteverwaltung der Schule */
    contact: { type: 'email' | 'url'; value: string } | null;
};

export type AssignmentRequest =
    | { action: 'assign'; person: string; role: string; until: string }
    | { action: 'suspend'; person: string; role: string; until: string; reason: SuspensionReason }
    | { action: 'revoke' | 'resume'; person: string; role: string };

export const ROLE_ASSIGNMENTS_LABELS = texts({
    title: 'Rollen vergeben',
    school: 'Schule',
    intro: 'Rollen dieses Moduls geben, entziehen oder aussetzen. Jede Änderung wird in Ident bestätigt und gespeichert.',
    people: 'Personen mit Konto in diesem Modul',
    self: 'eigenes Konto',
    selfHint: 'Rollen für das eigene Konto ändert die Rechteverwaltung der Schule.',
    noRoles: 'Keine Rolle in diesem Modul.',
    active: 'wirksam',
    suspended: 'ausgesetzt',
    pendingAssign: 'Die Vergabe wartet auf eine zweite Person.',
    pendingSuspend: 'Die Aussetzung wartet auf die Rechteverwaltung der Schule.',
    pending: 'Antrag offen',
    resting: 'ruht bis zur Bestätigung',
    notEffective: 'nicht wirksam',
    originFunction: 'Aus einer Funktion an der Schule',
    originModule: 'Im Modul vergeben',
    functionHint: 'Die Rechteverwaltung der Schule ändert Rollen aus einer Funktion.',
    assign: 'Rolle geben',
    revoke: 'Entziehen',
    suspend: 'Aussetzen',
    resume: 'Aussetzung aufheben',
    ofRole: 'Rolle',
    person: 'Person',
    emptyTitle: 'Keine Personen gefunden',
    empty: 'Rollen erhalten nur Personen mit einem Konto in diesem Modul.',
    noneReleasedTitle: 'Keine Rolle zum Vergeben freigegeben',
    noneReleased: 'Die Rechteverwaltung der Schule legt fest, welche Rollen in diesem Modul vergeben werden.',
    reviewTitle: 'Vergeben und Aussetzen zurzeit nicht möglich',
    loading: 'Rollen werden geladen',
    loadTitle: 'Rollen nicht verfügbar',
    retry: 'Erneut versuchen',
    contact: 'Rechteverwaltung der Schule',
    contactPage: 'Kontaktseite der Stelle',
    assignTitle: 'Rolle geben?',
    revokeTitle: 'Rolle entziehen?',
    suspendTitle: 'Rolle aussetzen?',
    resumeTitle: 'Aussetzung aufheben?',
    revokeText: 'Die im Modul vergebene Rolle gilt nach der Bestätigung sofort nicht mehr.',
    revokeKeepsFunction: 'Aus der Funktion an der Schule bleibt die Rolle bestehen.',
    resumeText: 'Die Rolle gilt nach der Bestätigung wieder.',
    suspendText: 'Die Rolle gibt bis zum gewählten Tag keine Rechte, danach gilt sie von selbst wieder.',
    suspendTransparency: 'Die Person sieht Rolle, Beginn und Ende der Aussetzung. Den Grund nennt die Schule auf Anfrage.',
    suspendRepeated: 'Eine längere oder wiederholte Aussetzung bestätigt die Rechteverwaltung der Schule.',
    role: 'Rolle',
    choose: 'Bitte wählen',
    secondPerson: 'Diese Rolle hat weitreichende Rechte. Sie gilt erst, wenn eine zweite Person den Antrag bestätigt.',
    until: 'Gültig bis',
    suspendUntil: 'Ausgesetzt bis',
    reason: 'Grund',
    reasonTaskPaused: 'Aufgabe ruht vorübergehend',
    reasonLongAbsence: 'Längere Abwesenheit',
    reasonResponsibilityUnclear: 'Zuständigkeit wird geklärt',
    reasonRequestedByPerson: 'Auf Wunsch der Person',
    roleMissing: 'Eine Rolle wählen.',
    reasonMissing: 'Einen Grund wählen.',
    identHint: 'Zum Bestätigen geht es kurz zu Ident und wieder zurück. Vorher ändert sich nichts.',
    toIdent: 'Weiter zu Ident',
    cancel: 'Abbrechen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Diese Änderung ist hier nicht möglich. Die Rechteverwaltung der Schule hilft weiter.',
    problemLimitReached: 'Die Höchstzahl der Änderungen für heute ist erreicht. Morgen geht es weiter; in dringenden Fällen hilft die Rechteverwaltung der Schule.',
    problemReviewPending: 'Frühere Änderungen warten auf die Sichtung durch die Schule. Danach geht es weiter. Entziehen und Aufheben bleiben möglich.',
    problemChanged: 'Die Rollen dieser Person haben sich inzwischen geändert. Die Seite neu laden und nochmals versuchen.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultAssigned: 'Rolle vergeben. Ist die Person angemeldet, gilt sie nach wenigen Minuten, sonst ab der nächsten Anmeldung.',
    resultRequested: 'Antrag gestellt. Die Änderung gilt, sobald sie bestätigt ist.',
    resultRevoked: 'Rolle entzogen.',
    resultSuspended: 'Rolle ausgesetzt.',
    resultResumed: 'Aussetzung aufgehoben.',
    resultCancelled: 'In Ident abgebrochen. Es wurde nichts geändert.',
});
export type RoleAssignmentsLabels = typeof ROLE_ASSIGNMENTS_LABELS;

export type RoleAssignmentsProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: RoleAssignmentsData | null;
    /** Laden gescheitert: Hinweis statt Liste, auch wenn noch alte Daten da sind */
    loadProblem?: AssignmentProblem | null;
    onRetry?: () => void;
    /**
     * Schritt anstossen und zur Seite von Ident wechseln. Ohne Ergebnis bleibt der Dialog bis zum Seitenwechsel stehen;
     * eine Ablehnung als Rückgabewert (oder ein abgelehntes Promise) erscheint im Dialog.
     */
    onAction: (request: AssignmentRequest) => Promise<AssignmentProblem | void>;
    /** Ausgang nach der Rückkehr von Ident; erhält den Fokus, damit er vorgelesen wird */
    result?: AssignmentResult | null;
    onDismissResult?: () => void;
    /** Suche oder Filter des Moduls über der Liste */
    toolbar?: ReactNode;
    /** Seitenwechsel des Moduls unter der Liste */
    footer?: ReactNode;
    /** Ebene der Hauptüberschrift, die Personen liegen zwei tiefer */
    level?: 2 | 3;
    labels?: Partial<RoleAssignmentsLabels>;
    className?: string;
};

type Step = { action: AssignmentAction; person: AssignmentPerson; role?: AssignedRole };

function problemText(problem: string, t: RoleAssignmentsLabels): string {
    switch (problem) {
        case 'limit_reached':
            return t.problemLimitReached;
        case 'review_pending':
            return t.problemReviewPending;
        case 'changed':
            return t.problemChanged;
        case 'unavailable':
            return t.problemUnavailable;
        default:
            return t.problemNotPossible;
    }
}

function resultText(result: AssignmentResult, t: RoleAssignmentsLabels): { variant: 'success' | 'info' | 'warning'; title?: string; text: string } {
    switch (result) {
        case 'assigned':
            return { variant: 'success', text: t.resultAssigned };
        case 'revoked':
            return { variant: 'success', text: t.resultRevoked };
        case 'suspended':
            return { variant: 'success', text: t.resultSuspended };
        case 'resumed':
            return { variant: 'success', text: t.resultResumed };
        case 'requested':
            return { variant: 'info', text: t.resultRequested };
        case 'cancelled':
            return { variant: 'info', text: t.resultCancelled };
        default:
            return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
    }
}

function StateBadge({ state, t }: { state: AssignedRole['state']; t: RoleAssignmentsLabels }) {
    if (state === 'active') {
        return (
            <Badge variant="success">
                <CheckSymbol /> {t.active}
            </Badge>
        );
    }
    const text = { suspended: t.suspended, resting: t.resting, inactive: undefined }[state];
    return (
        <Badge variant="outline">
            {text ? <ClockSymbol /> : <MinusSymbol />} {text ?? t.notEffective}
        </Badge>
    );
}

/** Formular eines Schritts; wird mit jedem Öffnen neu angelegt, darum bleibt keine Eingabe stehen. */
function StepForm({ step, data, t, formId, busy, onSubmit }: { step: Step; data: RoleAssignmentsData; t: RoleAssignmentsLabels; formId: string; busy: boolean; onSubmit: (request: AssignmentRequest) => void }) {
    useUiLanguage();
    const { action, person, role } = step;
    const [chosen, setChosen] = useState('');
    const [until, setUntil] = useState('');
    const [reason, setReason] = useState<SuspensionReason | null>(null);
    const [checked, setChecked] = useState(false);
    const { limits } = data;
    const needsEnd = action === 'assign' || action === 'suspend';
    const latest = action === 'assign' ? limits.assign_until : limits.suspend_until;
    const options = data.assignable_roles.filter((r) => person.assignable.includes(r.role));
    const option = options.find((r) => r.role === chosen);
    const errors = {
        role: action === 'assign' && !option ? t.roleMissing : undefined,
        until: needsEnd && !(until >= limits.earliest_end && until <= latest) ? tr('Ein Datum vom {0} bis {1} wählen.', day(limits.earliest_end), day(latest)) : undefined,
        reason: action === 'suspend' && !reason ? t.reasonMissing : undefined,
    };

    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (busy) return;
        setChecked(true);
        if (errors.role || errors.until || errors.reason) {
            // Erstes Feld mit Fehler: Rolle, dann Datum, dann Grund (Reihenfolge im Formular)
            const slot = errors.role ? 'select' : errors.until ? 'input[type="date"]' : 'input[type="radio"]';
            e.currentTarget.querySelector<HTMLElement>(slot)?.focus();
            return;
        }
        if (action === 'assign') onSubmit({ action, person: person.id, role: chosen, until });
        else if (action === 'suspend') onSubmit({ action, person: person.id, role: role!.role, until, reason: reason! });
        else onSubmit({ action, person: person.id, role: role!.role });
    };

    return (
        <form id={formId} noValidate onSubmit={submit} className="grid gap-4 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">{t.person}</dt>
                <dd className="min-w-0 break-words font-medium" translate="no">
                    {person.name}
                </dd>
                {role && (
                    <>
                        <dt className="text-muted-foreground">{t.ofRole}</dt>
                        <dd className="min-w-0 break-words font-medium">{role.name}</dd>
                    </>
                )}
            </dl>
            {action === 'revoke' && (
                <p>
                    {t.revokeText} {role!.sources.some((s) => s.origin === 'function') && t.revokeKeepsFunction}
                </p>
            )}
            {action === 'resume' && <p>{t.resumeText}</p>}
            {action === 'suspend' && <p>{t.suspendText}</p>}
            {action === 'assign' && (
                <Field label={t.role} required error={checked && errors.role} hint={option?.description}>
                    <NativeSelect placeholder={t.choose} value={chosen} onChange={(e) => setChosen(e.target.value)}>
                        {options.map((r) => (
                            <option key={r.role} value={r.role}>
                                {r.name}
                            </option>
                        ))}
                    </NativeSelect>
                </Field>
            )}
            {needsEnd && (
                <Field
                    label={action === 'assign' ? t.until : t.suspendUntil}
                    required
                    hint={action === 'assign' ? tr('Spätestens {0}', day(latest)) : tr('Allein bis {0}, spätestens {1}. {2}', day(limits.suspend_alone_until), day(latest), t.suspendRepeated)}
                    error={checked && errors.until}
                >
                    <Input type="date" min={limits.earliest_end} max={latest} value={until} onChange={(e) => setUntil(e.target.value)} className="max-w-44" />
                </Field>
            )}
            {action === 'suspend' && (
                <RadioGroup
                    legend={t.reason}
                    required
                    value={reason}
                    onChange={(value) => setReason(value as SuspensionReason)}
                    error={checked && errors.reason}
                    hint={t.suspendTransparency}
                    options={[
                        { value: 'task_paused', label: t.reasonTaskPaused },
                        { value: 'long_absence', label: t.reasonLongAbsence },
                        { value: 'responsibility_unclear', label: t.reasonResponsibilityUnclear },
                        { value: 'requested_by_person', label: t.reasonRequestedByPerson },
                    ]}
                />
            )}
            <div aria-live="polite" className="empty:hidden">
                {option?.second_person && <Alert variant="info">{t.secondPerson}</Alert>}
            </div>
            <p className="text-muted-foreground">{t.identHint}</p>
        </form>
    );
}

export function RoleAssignments({ data, loadProblem, onRetry, onAction, result, onDismissResult, toolbar, footer, level = 2, labels, className }: RoleAssignmentsProps) {
    useUiLanguage();
    const t = { ...ROLE_ASSIGNMENTS_LABELS, ...labels };
    const H = `h${level}` as 'h2';
    const HList = `h${level + 1}` as 'h3';
    const HPerson = `h${level + 2}` as 'h4';
    const formId = useId();
    const listId = useId();
    const resultRef = useRef<HTMLDivElement>(null);
    const [step, setStep] = useState<Step | null>(null);
    // `sending`: Anfrage läuft, Dialog bleibt offen; `leaving`: angenommen, der Browser wechselt zu Ident
    const [phase, setPhase] = useState<'idle' | 'sending' | 'leaving'>('idle');
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        if (result) resultRef.current?.focus();
    }, [result]);

    const open = (next: Step) => {
        setProblem(null);
        setPhase('idle');
        setStep(next);
    };
    const submit = async (request: AssignmentRequest) => {
        setProblem(null);
        setPhase('sending');
        try {
            const rejected = await onAction(request);
            setProblem(rejected ?? null);
            setPhase(rejected ? 'idle' : 'leaving');
        } catch {
            setProblem('unavailable');
            setPhase('idle');
        }
    };

    const shown = loadProblem ? null : data;
    const contact = contactLink(data?.contact ?? null, t.contactPage);
    const contactLine = contact && (
        <p>
            {t.contact}:{' '}
            <a href={contact.href} rel="noreferrer" className="break-words text-link underline underline-offset-2">
                {contact.text}
            </a>
        </p>
    );
    const outcome = result ? resultText(result, t) : null;
    const titles = { assign: t.assignTitle, revoke: t.revokeTitle, suspend: t.suspendTitle, resume: t.resumeTitle };
    const actionLabels = { revoke: t.revoke, suspend: t.suspend, resume: t.resume };

    const actionsOf = (person: AssignmentPerson, role: AssignedRole) =>
        (['revoke', 'suspend', 'resume'] as const).filter(
            (a) =>
                !person.self &&
                role.actions.includes(a) &&
                // Entziehen nur, was im Modul vergeben ist (VM9); ohne Sichtung kein Aussetzen (VM13)
                (a !== 'revoke' || role.sources.some((s) => s.origin === 'module')) &&
                (a !== 'suspend' || !shown?.review_pending),
        );
    const canAssign = (person: AssignmentPerson) => !person.self && !shown?.review_pending && !!shown?.assignable_roles.some((r) => person.assignable.includes(r.role));

    return (
        <div data-edx="rollenvergabe" data-slot="role-assignments" className={cn('grid gap-6', className)}>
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

            {shown?.review_pending && (
                <Alert variant="warning" title={t.reviewTitle}>
                    {t.problemReviewPending}
                    {contactLine}
                </Alert>
            )}
            {shown && !shown.review_pending && shown.assignable_roles.length === 0 && (
                <Alert title={t.noneReleasedTitle}>
                    {t.noneReleased}
                    {contactLine}
                </Alert>
            )}

            {shown && (
                <section aria-labelledby={listId} className="grid gap-3">
                    <div className="grid gap-1">
                        <HList id={listId} className="text-base font-semibold">
                            {t.people}
                        </HList>
                        <div className="grid gap-1 text-sm text-muted-foreground">
                            <p>{t.functionHint}</p>
                            {!shown.review_pending && shown.assignable_roles.length > 0 && contactLine}
                        </div>
                    </div>
                    {toolbar}
                    {shown.people.length === 0 ? (
                        <EmptyState title={t.emptyTitle} description={t.empty} />
                    ) : (
                        <ul className="grid gap-3">
                            {shown.people.map((person) => (
                                <li key={person.id} data-edx="rollenvergabe" data-slot="role-assignments-person" className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                            <HPerson className="min-w-0 break-words font-semibold" translate="no">
                                                {person.name}
                                            </HPerson>
                                            {person.self && <Badge variant="outline">{t.self}</Badge>}
                                        </div>
                                        {canAssign(person) && (
                                            <Button variant="outline" size="sm" onClick={() => open({ action: 'assign', person })}>
                                                {t.assign}
                                                <span className="sr-only">{`, ${person.name}`}</span>
                                            </Button>
                                        )}
                                    </div>
                                    {person.self && <p className="text-muted-foreground">{t.selfHint}</p>}
                                    {person.roles.length === 0 ? (
                                        <p className="text-muted-foreground">{t.noRoles}</p>
                                    ) : (
                                        <ul className="grid divide-y divide-border border-t border-border">
                                            {person.roles.map((role) => {
                                                const actions = actionsOf(person, role);
                                                return (
                                                    <li key={role.role} data-role-state={role.state} className="flex flex-col gap-2 py-3 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                                                        <div className="grid min-w-0 gap-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="min-w-0 break-words font-medium">{role.name}</span>
                                                                {/* Nur beantragt: Der offene Antrag sagt schon alles */}
                                                                {!(role.state === 'inactive' && role.pending) && <StateBadge state={role.state} t={t} />}
                                                                {role.pending && (
                                                                    <Badge variant="outline">
                                                                        <ClockSymbol /> {t.pending}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            {role.description && <p className="text-muted-foreground">{role.description}</p>}
                                                            {role.sources.map((s, i) => (
                                                                <p key={i} className="text-muted-foreground">
                                                                    {s.origin === 'function' && <>{t.originFunction} · </>}
                                                                    {s.origin === 'module' && <>{t.originModule} · </>}
                                                                    {validity(s.valid_from, s.valid_until)}
                                                                </p>
                                                            ))}
                                                            {role.pending === 'assign' && <p>{t.pendingAssign}</p>}
                                                            {role.pending === 'suspend' && <p>{t.pendingSuspend}</p>}
                                                            {role.state === 'suspended' && role.suspension && <p>{suspension(role.suspension.since, role.suspension.until)}</p>}
                                                        </div>
                                                        {actions.length > 0 && (
                                                            <div className="flex shrink-0 flex-wrap gap-2">
                                                                {actions.map((a) => (
                                                                    <Button key={a} variant="outline" size="sm" onClick={() => open({ action: a, person, role })}>
                                                                        {actionLabels[a]}
                                                                        <span className="sr-only">{`, ${t.ofRole} ${role.name}, ${person.name}`}</span>
                                                                    </Button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </li>
                                                );
                                            })}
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
                    if (!next && phase !== 'sending') setStep(null);
                }}
                title={step ? titles[step.action] : ''}
                footer={
                    <>
                        <Button variant="outline" disabled={phase === 'sending'} onClick={() => setStep(null)}>
                            {t.cancel}
                        </Button>
                        <Button type="submit" form={formId} loading={phase !== 'idle'}>
                            {t.toIdent}
                        </Button>
                    </>
                }
            >
                {step && shown && <StepForm step={step} data={shown} t={t} formId={formId} busy={phase !== 'idle'} onSubmit={submit} />}
                {problem && (
                    <Alert variant="destructive" announce title={t.problemTitle}>
                        {problemText(problem, t)}
                    </Alert>
                )}
            </Dialog>
        </div>
    );
}
