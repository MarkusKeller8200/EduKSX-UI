import { useId, useState, type FormEvent } from 'react';
import { ADDRESS_LIST_LABELS, fill } from '../lib/address-list';
import { AddressListField, CountedList, useAddressList } from '../lib/address-list-field';
import { cn } from '../lib/cn';
import { PortalHead, useResultFocus, useStep, type Outcome } from '../lib/portal';
import { Alert } from './alert';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { Checkbox } from './field';
import { day } from './rights-overview';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Mit Liste vergleichen» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76, #293; EduKSX-Architektur
 * KONZEPT-IDENT SL4): Wer gehört zur Schule und steht nicht mehr auf der neuen Liste?
 * - Das Ergebnis ist ein Vorschlag. Nichts ist vorgewählt, es gibt kein «Alle wählen», und entzogen wird erst nach der
 *   Bestätigung im Dialog.
 * - Wer sich nicht vergleichen lässt (keine bestätigte Adresse, Edulog, Personalgruppe), steht getrennt und ist nicht wählbar.
 * - Ident vergleicht und entscheidet; der Baustein sendet nur Adressen. Nach dem Entzug ist die Liste weg.
 */

export type ComparisonProblem = 'not_possible' | 'last_admin' | 'changed' | 'unavailable';
export type ComparisonResult = 'revoked' | 'requested' | 'cancelled' | ComparisonProblem;

export type MissingMember = {
    /** Kennung der Zugehörigkeit; geht unverändert an `onAction` zurück */
    id: string;
    name: string;
    /** Bestätigte Adresse, mit der verglichen wurde */
    email: string;
    since: string;
    /** Rollen in Worten, die mit der Zugehörigkeit wegfallen */
    roles: string[];
    /** Eigenes Konto oder letzte Admin-Person (E48): nicht wählbar */
    blocked: 'self' | 'last_admin' | null;
};
export type IncomparableMember = { id: string; name: string; reason: 'no_confirmed_address' | 'edulog' | 'directory' };

/** Antwort von Ident auf den Vergleich, nur zur eigenen Schule */
export type MembershipComparisonOutcome = {
    /** Personen der Schule, die auf der Liste stehen */
    matched: number;
    missing: MissingMember[];
    not_comparable: IncomparableMember[];
};

export type MembershipComparisonData = {
    organization: { name: string };
    /** Höchstzahl Adressen je Liste, aus Ident */
    max_addresses: number;
    /** Werden mehr Personen als so viele entzogen, wird es ein Antrag mit zweiter Person */
    approval_above: number;
    second_person_available: boolean;
};

export type MembershipComparisonRequest = { action: 'revoke'; ids: string[] };

export const MEMBERSHIP_COMPARISON_LABELS = texts({
    ...ADDRESS_LIST_LABELS,
    title: 'Mit Liste vergleichen',
    school: 'Schule',
    intro: 'Zeigt, wer zur Schule gehört und nicht auf der neuen Liste steht. Entzogen wird nur, was hier ausgewählt und bestätigt wird.',
    noPupil: 'Die Liste enthält keine Lernenden und keine Erziehungsberechtigten.',
    confirmMissing: 'Zum Vergleichen dieses Feld ankreuzen.',
    compare: 'Vergleichen',
    otherList: 'Andere Liste wählen',
    matched: 'Auf der Liste und an der Schule',
    missing: 'Nicht auf der Liste',
    missingHint: 'Bitte einzeln prüfen: Eine Person kann auch mit einer anderen Adresse auf der Liste stehen.',
    noneMissingTitle: 'Niemand fehlt auf der Liste',
    noneMissing: 'Alle vergleichbaren Personen der Schule stehen auf der Liste.',
    since: 'dabei seit',
    roles: 'Rollen',
    unknown: 'nicht angegeben',
    blockedSelf: 'Eigenes Konto: Das ändert eine andere Admin-Person.',
    blockedLastAdmin: 'Letzte Admin-Person: Zuerst eine weitere bestimmen.',
    notComparable: 'Nicht vergleichbar',
    reasonAddress: 'keine bestätigte Adresse',
    reasonEdulog: 'kommt über Edulog',
    reasonDirectory: 'kommt aus der Personalgruppe',
    reasonOther: 'anderer Grund',
    selected: '{n} ausgewählt',
    selectMissing: 'Zuerst mindestens eine Person auswählen.',
    revoke: 'Zugehörigkeit entziehen',
    revokeTitle: 'Zugehörigkeiten entziehen?',
    revokePeople: 'Betroffene Personen',
    revokeText: 'Diese Personen verlieren den Zugang zu dieser Schule und alle Rollen, die daran hängen. Ein Konto ohne Zugehörigkeit löscht Ident nach einer Frist endgültig.',
    confirmRevoke: 'Entziehen',
    request: 'Antrag stellen',
    approvalTitle: 'Zweite Person nötig',
    approval: 'Bei mehr als {n} Personen bestätigt eine zweite Person den Entzug. Bis dahin ändert sich nichts.',
    noSecond: 'An dieser Schule kann das zurzeit niemand. Der Antrag bleibt offen, bis eine weitere Admin-Person bestimmt ist.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Vergleich wird geladen',
    loadTitle: 'Vergleich nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts geändert',
    problemNotPossible: 'Das ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemLastAdmin: 'Die Schule braucht mindestens eine Admin-Person. Bitte die Auswahl anpassen.',
    problemChanged: 'Die Angaben haben sich inzwischen geändert. Die Liste nochmals vergleichen.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultRevoked: 'Zugehörigkeiten entzogen.',
    resultRequested: 'Antrag gestellt. Entzogen wird erst, wenn eine zweite Person bestätigt.',
    resultCancelled: 'Abgebrochen. Es wurde nichts geändert.',
});
export type MembershipComparisonLabels = typeof MEMBERSHIP_COMPARISON_LABELS;

export type MembershipComparisonProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: MembershipComparisonData | null;
    loadProblem?: ComparisonProblem | null;
    onRetry?: () => void;
    /** Erhält nur die Adressen der Liste, erst nach der Bestätigung «keine Lernenden» */
    onCompare: (emails: string[]) => Promise<MembershipComparisonOutcome | ComparisonProblem>;
    /** Ohne Rückgabewert schliesst der Dialog und die Liste ist weg; eine Ablehnung erscheint im Dialog */
    onAction: (request: MembershipComparisonRequest) => Promise<ComparisonProblem | void>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: ComparisonResult | null;
    onDismissResult?: () => void;
    /** Ebene der Hauptüberschrift, die Abschnitte liegen eine tiefer */
    level?: 2 | 3;
    labels?: Partial<MembershipComparisonLabels>;
    className?: string;
};

function problemText(problem: string, t: MembershipComparisonLabels): string {
    return { last_admin: t.problemLastAdmin, changed: t.problemChanged, unavailable: t.problemUnavailable }[problem] ?? t.problemNotPossible;
}

function outcomeOf(result: ComparisonResult, t: MembershipComparisonLabels): Outcome {
    if (result === 'revoked') return { variant: 'success', text: t.resultRevoked };
    if (result === 'requested') return { variant: 'info', text: t.resultRequested };
    if (result === 'cancelled') return { variant: 'info', text: t.resultCancelled };
    return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
}

export function MembershipComparison({ data, loadProblem, onRetry, onCompare, onAction, result, onDismissResult, level = 2, labels, className }: MembershipComparisonProps) {
    useUiLanguage();
    const t = { ...MEMBERSHIP_COMPARISON_LABELS, ...labels };
    const HList = `h${level + 1}` as 'h3';
    const id = useId();
    const list = useAddressList(data?.max_addresses ?? 0, t);
    const [noPupil, setNoPupil] = useState(false);
    const [tried, setTried] = useState(false);
    const [comparing, setComparing] = useState(false);
    const [compareProblem, setCompareProblem] = useState<string | null>(null);
    const [outcome, setOutcome] = useState<MembershipComparisonOutcome | null>(null);
    const [chosen, setChosen] = useState<string[]>([]);
    const [noneChosen, setNoneChosen] = useState(false);
    const resultRef = useResultFocus(result);
    const outcomeRef = useResultFocus(outcome ? 'compared' : null);

    const startOver = () => {
        list.reset();
        setNoPupil(false);
        setTried(false);
        setCompareProblem(null);
        setOutcome(null);
        setChosen([]);
        setNoneChosen(false);
    };
    const { step, sending, problem, open, close, submit } = useStep<'revoke', MembershipComparisonRequest>(async (request) => {
        const rejected = await onAction(request);
        if (!rejected) startOver();
        return rejected;
    });

    const compare = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const { addresses } = list;
        if (comparing) return;
        if (!addresses || !noPupil) {
            setTried(true);
            e.currentTarget.querySelector<HTMLElement>(!addresses ? '[data-address-list] button' : 'input[data-no-pupil]')?.focus();
            return;
        }
        setCompareProblem(null);
        setComparing(true);
        try {
            const answer = await onCompare(addresses);
            if (typeof answer === 'string') setCompareProblem(answer);
            else setOutcome(answer);
        } catch {
            setCompareProblem('unavailable');
        } finally {
            setComparing(false);
        }
    };

    const shown = loadProblem ? null : data;
    const people = outcome?.missing.filter((m) => chosen.includes(m.id)) ?? [];
    const needsApproval = shown !== null && people.length > shown.approval_above;
    const reasons = { no_confirmed_address: t.reasonAddress, edulog: t.reasonEdulog, directory: t.reasonDirectory };

    return (
        <div data-edx="listenvergleich" data-slot="membership-comparison" className={cn('grid gap-6', className)}>
            <PortalHead
                level={level}
                organization={shown?.organization.name ?? null}
                action={
                    outcome && shown ? (
                        <Button variant="outline" onClick={startOver}>
                            {t.otherList}
                        </Button>
                    ) : undefined
                }
                outcome={result ? outcomeOf(result, t) : null}
                outcomeRef={resultRef}
                onDismissResult={onDismissResult}
                loadProblem={loadProblem ? problemText(loadProblem, t) : null}
                onRetry={onRetry}
                loading={!shown && !loadProblem}
                text={t}
            />

            {shown && !outcome && (
                <form noValidate onSubmit={(e) => void compare(e)} className="grid max-w-2xl gap-4 text-sm">
                    <AddressListField list={list} missing={tried} onChoose={() => setNoPupil(false)} t={t} />
                    <div className="rounded-lg border border-border p-3">
                        <Checkbox data-no-pupil label={t.noPupil} required checked={noPupil} error={tried && !noPupil ? t.confirmMissing : undefined} onChange={(e) => setNoPupil(e.target.checked)} />
                    </div>
                    {compareProblem && (
                        <Alert variant="destructive" announce title={t.problemTitle}>
                            {problemText(compareProblem, t)}
                        </Alert>
                    )}
                    <div>
                        <Button type="submit" loading={comparing}>
                            {t.compare}
                        </Button>
                    </div>
                </form>
            )}

            {shown && outcome && (
                <div ref={outcomeRef} tabIndex={-1} className="grid gap-6 text-sm outline-none">
                    <p>
                        {t.matched}: <strong className="font-semibold">{outcome.matched}</strong>
                    </p>
                    <section aria-labelledby={`${id}-missing`} className="grid gap-3">
                        <div className="grid gap-1">
                            <HList id={`${id}-missing`} className="text-base font-semibold">
                                {t.missing}
                                {outcome.missing.length > 0 && ` (${outcome.missing.length})`}
                            </HList>
                            {outcome.missing.length > 0 && <p className="text-muted-foreground">{t.missingHint}</p>}
                        </div>
                        {outcome.missing.length === 0 ? (
                            <EmptyState title={t.noneMissingTitle} description={t.noneMissing} />
                        ) : (
                            <>
                                <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                                    {outcome.missing.map((m) => (
                                        <li key={m.id} data-edx="listenvergleich" data-slot="membership-comparison-missing" className="px-4 py-3">
                                            <Checkbox
                                                label={
                                                    <span className="font-medium" translate="no">
                                                        {m.name}
                                                    </span>
                                                }
                                                disabled={m.blocked !== null}
                                                checked={chosen.includes(m.id)}
                                                onChange={(e) => {
                                                    setNoneChosen(false);
                                                    setChosen((ids) => (e.target.checked ? [...ids, m.id] : ids.filter((x) => x !== m.id)));
                                                }}
                                                hint={
                                                    <span className="break-words">
                                                        <span translate="no">{m.email}</span>, {t.since} {day(m.since) ?? t.unknown}
                                                        {m.roles.length > 0 && `, ${t.roles}: ${m.roles.join(', ')}`}
                                                        {m.blocked && <span className="block">{m.blocked === 'self' ? t.blockedSelf : t.blockedLastAdmin}</span>}
                                                    </span>
                                                }
                                            />
                                        </li>
                                    ))}
                                </ul>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Button variant="outline" onClick={() => (people.length > 0 ? open('revoke') : setNoneChosen(true))}>
                                        {t.revoke}
                                    </Button>
                                    <p role="status" className={noneChosen ? 'font-medium text-destructive-foreground' : 'text-muted-foreground'}>
                                        {noneChosen ? t.selectMissing : fill(t.selected, { n: people.length })}
                                    </p>
                                </div>
                            </>
                        )}
                    </section>
                    <CountedList
                        title={t.notComparable}
                        items={outcome.not_comparable.map((m) => (
                            <>
                                <span translate="no">{m.name}</span>
                                <span className="text-muted-foreground"> ({reasons[m.reason] ?? t.reasonOther})</span>
                            </>
                        ))}
                    />
                </div>
            )}

            <Dialog
                open={step !== null && outcome !== null}
                onOpenChange={(next) => {
                    if (!next) close();
                }}
                title={t.revokeTitle}
                footer={
                    <>
                        <Button variant="outline" onClick={close} disabled={sending}>
                            {t.cancel}
                        </Button>
                        <Button variant="destructive" loading={sending} onClick={() => void submit({ action: 'revoke', ids: people.map((m) => m.id) })}>
                            {needsApproval ? t.request : t.confirmRevoke}
                        </Button>
                    </>
                }
            >
                <div className="grid gap-4 text-sm">
                    <CountedList
                        title={t.revokePeople}
                        items={people.map((m) => (
                            <span key={m.id} translate="no">
                                {m.name}
                            </span>
                        ))}
                    />
                    <p>{t.revokeText}</p>
                    {needsApproval && (
                        <Alert variant="warning" title={t.approvalTitle}>
                            {fill(t.approval, { n: shown.approval_above })}
                            {!shown.second_person_available && ` ${t.noSecond}`}
                        </Alert>
                    )}
                    <p className="text-muted-foreground">{t.freshLogin}</p>
                    {problem && (
                        <Alert variant="destructive" announce title={t.problemTitle}>
                            {problemText(problem, t)}
                        </Alert>
                    )}
                </div>
            </Dialog>
        </div>
    );
}
