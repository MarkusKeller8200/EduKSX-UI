import { useId, useState, type FormEvent } from 'react';
import { ADDRESS_LIST_LABELS, looksLikeEmail } from '../lib/address-list';
import { cn } from '../lib/cn';
import { PortalHead, useResultFocus, useStep, type Outcome } from '../lib/portal';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { Checkbox, Field, Input, NativeSelect } from './field';
import { InvitationListDialog } from './invitation-list';
import { day } from './rights-overview';
import { CheckSymbol, ClockSymbol, MinusSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Einladungen» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76, #255; EduKSX-Architektur
 * KONZEPT-IDENT §3b EL1–EL13).
 * - Offene Einladungen mit Widerruf, abgeschlossene nur mit Ausgang: Ihre Adresse ist gelöscht (EL9), die Typen kennen sie
 *   darum nicht. Kein Name und kein Freitext (EL8), keine Erinnerung (EL10).
 * - Einladen ergibt immer «Mitglied». Vormerken lässt sich nur, was Ident in `roles` anbietet (EL2).
 * - Lernende und Erziehungsberechtigte stehen nie zur Wahl, auch wenn die Daten sie nennen (EL7).
 * - Ob eine Adresse schon ein Konto in Ident hat, sagt der Baustein nie; nur, ob die Person zur eigenen Schule gehört.
 * - Ganze Liste einladen (#293, SL1–SL3, SL5): siehe `invitation-list.tsx`. Die Grenzen liefert Ident in `list`.
 * - Der Baustein entscheidet nichts: Ident prüft jeden Schritt. Kein Export, nichts wird im Browser gespeichert.
 */

export type InvitationOutcome = 'accepted' | 'awaiting_confirmation' | 'declined' | 'revoked' | 'expired';
export type InvitationProblem = 'not_possible' | 'address_invalid' | 'already_member' | 'already_invited' | 'limit' | 'changed' | 'unavailable';
export type InvitationResult = 'invited' | 'list_invited' | 'list_requested' | 'revoked' | 'cancelled' | InvitationProblem;

export type OpenInvitation = {
    id: string;
    email: string;
    /** Personengruppe in Worten */
    group: string;
    /** Vorgemerkte Funktionsrollen in Worten */
    roles: string[];
    sent_at: string;
    expires_at: string;
    invited_by: string;
    actions: 'revoke'[];
};

/** Abgeschlossen, ohne Adresse; Ident löscht den Eintrag nach 30 Tagen */
export type ClosedInvitation = {
    id: string;
    outcome: InvitationOutcome;
    sent_at: string;
    closed_at: string;
    invited_by: string;
};

/** Daten einer Organisation (VS6: nie mehrere). Tage als `JJJJ-MM-TT`. */
export type InvitationsData = {
    organization: { name: string };
    /** Recht `accounts.invite`; ohne Recht fehlt der Knopf */
    can_invite: boolean;
    /** Wählbare Personengruppen; `student` und `guardian` zeigt der Baustein nie */
    groups: { id: string; name: string }[];
    /** Rollen, die sich vormerken lassen: nie privilegiert, nie heikel, nie mit Freigabe */
    roles: { id: string; name: string; module: string }[];
    open: OpenInvitation[];
    closed: ClosedInvitation[];
    /** Grenzen für das Einladen einer Liste; ohne Angabe fehlt «Liste einladen» */
    list?: InvitationListLimits;
};

/** Grenzen aus Ident (SL3); der Baustein kennt keine eigenen Zahlen */
export type InvitationListLimits = {
    /** Höchstzahl Adressen je Liste */
    max_addresses: number;
    /** Ab so vielen Adressen der Schule in 24 Stunden wird der Versand ein Antrag mit zweiter Person */
    approval_from: number;
    /** Adressen, die in den letzten 24 Stunden schon eingeladen wurden */
    sent_last_24h: number;
    second_person_available: boolean;
};

/** Antwort auf die Prüfung einer Liste: Adressen daraus, die Ident nicht einlädt; nur zur eigenen Schule (RG9) */
export type InvitationListCheck = { already_member: string[]; already_invited: string[] };

export type InvitationRequest =
    | { action: 'invite'; email: string; group: string; roles: string[]; no_pupil: true }
    | { action: 'invite_list'; emails: string[]; group: string; no_pupil: true }
    | { action: 'revoke'; id: string };

export const INVITATIONS_LABELS = texts({
    ...ADDRESS_LIST_LABELS,
    title: 'Einladungen',
    school: 'Schule',
    intro: 'Für Personen, die nicht über Edulog kommen. Der Link gilt einmal und 14 Tage.',
    open: 'Offen',
    noOpenTitle: 'Keine offenen Einladungen',
    noOpen: 'Eingeladene Personen erscheinen hier, bis sie annehmen, ablehnen oder die Frist abläuft.',
    closed: 'Abgeschlossen',
    closedHint: 'Die Adresse ist gelöscht. Der Eintrag verschwindet nach 30 Tagen.',
    email: 'E-Mail-Adresse',
    group: 'Gruppe',
    sent: 'Gesendet',
    expires: 'Gilt bis',
    outcome: 'Ausgang',
    ended: 'Beendet',
    invitedBy: 'Eingeladen durch',
    by: 'durch',
    plannedRoles: 'vorgemerkt',
    unknown: 'nicht angegeben',
    accepted: 'angenommen',
    awaiting: 'wartet auf Bestätigung',
    declined: 'abgelehnt',
    revoked: 'widerrufen',
    expired: 'verfallen',
    endedOther: 'beendet',
    invite: 'Person einladen',
    revoke: 'Widerrufen',
    ofInvitation: 'Einladung für',
    inviteTitle: 'Person einladen',
    revokeTitle: 'Einladung widerrufen?',
    emailHint: 'Am besten die Adresse des Schulkontos.',
    emailError: 'Eine gültige E-Mail-Adresse eingeben.',
    groupPlaceholder: 'Gruppe wählen',
    groupError: 'Eine Gruppe wählen.',
    rolesLegend: 'Rollen vormerken (freiwillig)',
    rolesHint: 'Admin und weitreichende Rollen gibt es erst nach der Annahme, mit zweiter Person.',
    noPupil: 'Die Person ist keine Lernende und kein Lernender der Schule.',
    confirmMissing: 'Zum Einladen dieses Feld ankreuzen.',
    mailHint: 'Die Mail nennt nur die Schule. Ein Konto entsteht erst, wenn die Person annimmt.',
    send: 'Einladung senden',
    revokeText: 'Der Link gilt sofort nicht mehr, und die Adresse wird gelöscht. Eine neue Einladung ist jederzeit möglich.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Einladungen werden geladen',
    loadTitle: 'Einladungen nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Das ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemAddress: 'Diese Adresse lässt sich nicht einladen. Bitte die Schreibweise prüfen.',
    problemMember: 'Diese Person gehört schon zur Schule. Rollen lassen sich ihr direkt geben.',
    problemInvited: 'Für diese Adresse ist schon eine Einladung offen. Zuerst die offene widerrufen.',
    problemLimit: 'Zurzeit sind keine weiteren Einladungen möglich. Bitte später nochmals versuchen.',
    problemChanged: 'Die Einladung hat sich inzwischen geändert. Die Seite neu laden.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultInvited: 'Einladung erstellt. Die Mail wird jetzt versendet.',
    inviteList: 'Liste einladen',
    listGroupHint: 'Gilt für alle Adressen. Für eine andere Gruppe eine eigene Liste einladen.',
    listNoPupil: 'Die Liste enthält keine Lernenden und keine Erziehungsberechtigten.',
    listConfirmMissing: 'Zum Prüfen dieses Feld ankreuzen.',
    listCheck: 'Liste prüfen',
    listReviewTitle: 'Einladungen senden?',
    listBack: 'Zurück',
    listWillInvite: 'Werden eingeladen',
    listAlreadyMember: 'Gehören schon zur Schule, erhalten keine Einladung',
    listAlreadyInvited: 'Haben schon eine offene Einladung',
    listNothing: 'Alle Adressen gehören schon zur Schule oder sind schon eingeladen. Es gibt nichts zu senden.',
    listMailHint: 'Alle werden Mitglied. Die Mails gehen nach und nach raus, das kann etwas dauern.',
    listApprovalTitle: 'Zweite Person nötig',
    listApproval: 'Ab {n} Adressen in 24 Stunden bestätigt eine zweite Person den Versand. Bis dahin geht keine Mail raus.',
    listNoSecond: 'An dieser Schule kann das zurzeit niemand. Der Antrag bleibt offen, bis eine weitere Admin-Person bestimmt ist.',
    listSendOne: '1 Einladung senden',
    listSend: '{n} Einladungen senden',
    listRequest: 'Antrag stellen',
    problemListChanged: 'Seit der Prüfung hat sich etwas geändert. Zurückgehen und die Liste nochmals prüfen.',
    resultListInvited: 'Einladungen erstellt. Die Mails werden nach und nach versendet.',
    resultListRequested: 'Antrag gestellt. Die Mails gehen raus, sobald eine zweite Person bestätigt.',
    resultRevoked: 'Einladung widerrufen. Der Link gilt nicht mehr.',
    resultCancelled: 'Abgebrochen. Es wurde nichts geändert.',
});
export type InvitationsLabels = typeof INVITATIONS_LABELS;

export type InvitationsProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: InvitationsData | null;
    /** Laden gescheitert: Hinweis statt Liste, auch wenn noch alte Daten da sind */
    loadProblem?: InvitationProblem | null;
    onRetry?: () => void;
    /**
     * Einladen oder widerrufen. Ohne Rückgabewert schliesst der Dialog; eine Ablehnung (oder ein abgelehntes Promise)
     * erscheint im Dialog, die Eingaben bleiben.
     */
    onAction: (request: InvitationRequest) => Promise<InvitationProblem | void>;
    /**
     * Liste prüfen, bevor etwas gesendet wird. Erhält nur Adressen, und erst nach der Bestätigung «keine Lernenden». Ohne
     * diese Funktion fehlt «Liste einladen».
     */
    onCheckList?: (emails: string[]) => Promise<InvitationListCheck | InvitationProblem>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: InvitationResult | null;
    onDismissResult?: () => void;
    /** Ebene der Hauptüberschrift, die Abschnitte liegen eine tiefer */
    level?: 2 | 3;
    labels?: Partial<InvitationsLabels>;
    className?: string;
};

type Step = { action: 'invite' | 'invite_list' } | { action: 'revoke'; entry: OpenInvitation };

function problemText(problem: string, t: InvitationsLabels): string {
    switch (problem) {
        case 'address_invalid':
            return t.problemAddress;
        case 'already_member':
            return t.problemMember;
        case 'already_invited':
            return t.problemInvited;
        case 'limit':
            return t.problemLimit;
        case 'changed':
            return t.problemChanged;
        case 'unavailable':
            return t.problemUnavailable;
        default:
            return t.problemNotPossible;
    }
}

function outcomeOf(result: InvitationResult, t: InvitationsLabels): Outcome {
    if (result === 'invited') return { variant: 'success', text: t.resultInvited };
    if (result === 'list_invited') return { variant: 'success', text: t.resultListInvited };
    if (result === 'list_requested') return { variant: 'info', text: t.resultListRequested };
    if (result === 'revoked') return { variant: 'success', text: t.resultRevoked };
    if (result === 'cancelled') return { variant: 'info', text: t.resultCancelled };
    return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
}

function OutcomeBadge({ outcome, t }: { outcome: InvitationOutcome; t: InvitationsLabels }) {
    if (outcome === 'accepted' || outcome === 'awaiting_confirmation') {
        return (
            <div className="flex flex-wrap gap-1.5">
                <Badge variant="success">
                    <CheckSymbol /> {t.accepted}
                </Badge>
                {outcome === 'awaiting_confirmation' && (
                    <Badge variant="info">
                        <ClockSymbol /> {t.awaiting}
                    </Badge>
                )}
            </div>
        );
    }
    return (
        <Badge variant="outline">
            <MinusSymbol /> {{ declined: t.declined, revoked: t.revoked, expired: t.expired }[outcome] ?? t.endedOther}
        </Badge>
    );
}

/** Formular «Person einladen»; wird mit jedem Öffnen neu angelegt, darum bleiben weder Adresse noch Haken stehen. */
function InviteForm({ data, t, formId, onSubmit }: { data: InvitationsData; t: InvitationsLabels; formId: string; onSubmit: (request: InvitationRequest) => void }) {
    const [email, setEmail] = useState('');
    const [group, setGroup] = useState('');
    const [roles, setRoles] = useState<string[]>([]);
    const [noPupil, setNoPupil] = useState(false);
    const [checked, setChecked] = useState(false);
    const address = email.trim();
    const valid = looksLikeEmail(address);
    const groups = data.groups.filter((g) => g.id !== 'student' && g.id !== 'guardian');
    const submit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (valid && group && noPupil) {
            onSubmit({ action: 'invite', email: address, group, roles, no_pupil: true });
            return;
        }
        setChecked(true);
        const form = e.currentTarget;
        form.querySelector<HTMLElement>(!valid ? 'input[type="email"]' : !group ? 'select' : 'input[data-no-pupil]')?.focus();
    };
    return (
        <form id={formId} noValidate onSubmit={submit} className="grid gap-4 text-sm">
            <Field label={t.email} required hint={t.emailHint} error={checked && !valid ? t.emailError : undefined}>
                <Input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label={t.group} required error={checked && !group ? t.groupError : undefined}>
                <NativeSelect placeholder={t.groupPlaceholder} value={group} onChange={(e) => setGroup(e.target.value)}>
                    {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                            {g.name}
                        </option>
                    ))}
                </NativeSelect>
            </Field>
            {data.roles.length > 0 && (
                <fieldset className="grid gap-2">
                    <legend className="mb-1 font-medium">{t.rolesLegend}</legend>
                    {data.roles.map((r) => (
                        <Checkbox
                            key={r.id}
                            label={`${r.name}, ${r.module}`}
                            checked={roles.includes(r.id)}
                            onChange={(e) => setRoles((ids) => (e.target.checked ? [...ids, r.id] : ids.filter((id) => id !== r.id)))}
                        />
                    ))}
                    <p className="text-muted-foreground">{t.rolesHint}</p>
                </fieldset>
            )}
            <div className="rounded-lg border border-border p-3">
                <Checkbox data-no-pupil label={t.noPupil} required checked={noPupil} error={checked && !noPupil ? t.confirmMissing : undefined} onChange={(e) => setNoPupil(e.target.checked)} />
            </div>
            <p className="text-muted-foreground">{t.mailHint}</p>
            <p className="text-muted-foreground">{t.freshLogin}</p>
        </form>
    );
}

const OPEN_COLUMNS = 'sm:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_6rem_6rem_7.5rem]';
const CLOSED_COLUMNS = 'sm:grid-cols-[minmax(0,1.6fr)_6.5rem_6.5rem_minmax(0,1fr)]';

/** Kopfzeile ab `sm`; auf dem Handy steht die Bezeichnung in jeder Zeile, für Bildschirmleser immer */
function Columns({ className, labels }: { className: string; labels: string[] }) {
    return (
        <div aria-hidden="true" className={cn('hidden gap-x-3 bg-muted px-4 py-2 text-xs font-medium text-muted-foreground sm:grid', className)}>
            {labels.map((label) => (
                <span key={label}>{label}</span>
            ))}
        </div>
    );
}

function Cell({ label, children }: { label: string; children: string }) {
    return (
        <p className="min-w-0 break-words">
            <span className="text-muted-foreground sm:sr-only">{label}: </span>
            {children}
        </p>
    );
}

export function Invitations({ data, loadProblem, onRetry, onAction, onCheckList, result, onDismissResult, level = 2, labels, className }: InvitationsProps) {
    useUiLanguage();
    const t = { ...INVITATIONS_LABELS, ...labels };
    const HList = `h${level + 1}` as 'h3';
    const formId = useId();
    const openId = useId();
    const closedId = useId();
    const resultRef = useResultFocus(result);
    const { step, sending, problem, open, close, submit } = useStep<Step, InvitationRequest>(onAction);
    const shown = loadProblem ? null : data;
    const table = 'overflow-hidden rounded-lg border border-border bg-card text-sm';
    const rows = 'divide-y divide-border sm:border-t sm:border-border';

    return (
        <div data-edx="einladungen" data-slot="invitations" className={cn('grid gap-6', className)}>
            <PortalHead
                level={level}
                organization={shown?.organization.name ?? null}
                action={
                    shown?.can_invite && (
                        <div className="flex flex-wrap gap-2">
                            {shown.list && onCheckList && (
                                <Button variant="outline" onClick={() => open({ action: 'invite_list' })}>
                                    {t.inviteList}
                                </Button>
                            )}
                            <Button onClick={() => open({ action: 'invite' })}>{t.invite}</Button>
                        </div>
                    )
                }
                outcome={result ? outcomeOf(result, t) : null}
                outcomeRef={resultRef}
                onDismissResult={onDismissResult}
                loadProblem={loadProblem ? problemText(loadProblem, t) : null}
                onRetry={onRetry}
                loading={!shown && !loadProblem}
                text={t}
            />

            {shown && (
                <section aria-labelledby={openId} className="grid gap-3">
                    <HList id={openId} className="text-base font-semibold">
                        {t.open}
                        {shown.open.length > 0 && ` (${shown.open.length})`}
                    </HList>
                    {shown.open.length === 0 ? (
                        <EmptyState title={t.noOpenTitle} description={t.noOpen} />
                    ) : (
                        <div className={table}>
                            <Columns className={OPEN_COLUMNS} labels={[t.email, t.group, t.sent, t.expires]} />
                            <ul className={rows}>
                                {shown.open.map((i) => (
                                    <li key={i.id} data-edx="einladungen" data-slot="invitations-open" className={cn('grid grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-3', OPEN_COLUMNS)}>
                                        <div className="min-w-0">
                                            <p className="break-words font-medium" translate="no">
                                                {i.email}
                                            </p>
                                            <p className="break-words text-xs text-muted-foreground">
                                                {t.by} {i.invited_by}
                                                {i.roles.length > 0 && `, ${t.plannedRoles}: ${i.roles.join(', ')}`}
                                            </p>
                                        </div>
                                        <Cell label={t.group}>{i.group}</Cell>
                                        <Cell label={t.sent}>{day(i.sent_at) ?? t.unknown}</Cell>
                                        <Cell label={t.expires}>{day(i.expires_at) ?? t.unknown}</Cell>
                                        {i.actions.includes('revoke') && (
                                            <div className="pt-1 sm:pt-0 sm:text-right">
                                                <Button size="sm" variant="outline" onClick={() => open({ action: 'revoke', entry: i })}>
                                                    {t.revoke}
                                                    <span className="sr-only">{`, ${t.ofInvitation} ${i.email}`}</span>
                                                </Button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </section>
            )}

            {shown && shown.closed.length > 0 && (
                <section aria-labelledby={closedId} className="grid gap-3">
                    <div className="grid gap-1">
                        <HList id={closedId} className="text-base font-semibold">
                            {t.closed}
                        </HList>
                        <p className="text-sm text-muted-foreground">{t.closedHint}</p>
                    </div>
                    <div className={table}>
                        <Columns className={CLOSED_COLUMNS} labels={[t.outcome, t.sent, t.ended, t.invitedBy]} />
                        <ul className={rows}>
                            {shown.closed.map((i) => (
                                <li key={i.id} data-edx="einladungen" data-slot="invitations-closed" className={cn('grid grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-2.5', CLOSED_COLUMNS)}>
                                    <div>
                                        <OutcomeBadge outcome={i.outcome} t={t} />
                                    </div>
                                    <Cell label={t.sent}>{day(i.sent_at) ?? t.unknown}</Cell>
                                    <Cell label={t.ended}>{day(i.closed_at) ?? t.unknown}</Cell>
                                    <Cell label={t.invitedBy}>{i.invited_by}</Cell>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

            {step?.action === 'invite_list' && shown?.list && onCheckList && (
                <InvitationListDialog
                    groups={shown.groups}
                    limits={shown.list}
                    t={t}
                    sending={sending}
                    problem={problem && (problem === 'changed' ? t.problemListChanged : problemText(problem, t))}
                    problemText={(p) => problemText(p, t)}
                    onCheck={onCheckList}
                    onSubmit={submit}
                    onClose={close}
                />
            )}

            <Dialog
                open={step !== null && step.action !== 'invite_list'}
                onOpenChange={(next) => {
                    if (!next) close();
                }}
                title={step?.action === 'revoke' ? t.revokeTitle : t.inviteTitle}
                footer={
                    <>
                        <Button variant="outline" onClick={close} disabled={sending}>
                            {t.cancel}
                        </Button>
                        <Button type="submit" form={formId} variant={step?.action === 'revoke' ? 'destructive' : undefined} loading={sending}>
                            {step?.action === 'revoke' ? t.revoke : t.send}
                        </Button>
                    </>
                }
            >
                {step?.action === 'invite' && shown && <InviteForm data={shown} t={t} formId={formId} onSubmit={submit} />}
                {step?.action === 'revoke' && (
                    <form
                        id={formId}
                        noValidate
                        className="grid gap-4 text-sm"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void submit({ action: 'revoke', id: step.entry.id });
                        }}
                    >
                        <p className="break-words font-medium" translate="no">
                            {step.entry.email}
                        </p>
                        <p>{t.revokeText}</p>
                        <p className="text-muted-foreground">{t.freshLogin}</p>
                    </form>
                )}
                {problem && (
                    <Alert variant="destructive" announce title={t.problemTitle}>
                        {problemText(problem, t)}
                    </Alert>
                )}
            </Dialog>
        </div>
    );
}
