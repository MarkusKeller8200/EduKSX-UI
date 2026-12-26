import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Facts, PortalHead, useResultFocus, useStep, type Outcome } from '../lib/portal';
import { Alert } from './alert';
import { Badge } from './badge';
import { Button } from './button';
import { EmptyState } from './card';
import { Dialog } from './dialog';
import { RadioGroup } from './radio-group';
import { day, validity } from './rights-overview';
import { CheckSymbol, ClockSymbol, MinusSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Überprüfung der Zuweisungen» für das Portal von EduKSX-Ident (KONZEPT-BAUSTEINE 2.76, #255;
 * EduKSX-Architektur KONZEPT-IDENT §3b VS9, ZK9, KONZEPT-ROLLEN §8).
 * - Die Schule entscheidet je Zuweisung: bestätigen oder nicht. Nichts ist vorgewählt, und es gibt kein «Alle
 *   bestätigen», damit die Überprüfung nicht zum Durchwinken wird. Gesendet wird gesammelt, ein Passkey genügt.
 * - Was niemand bestätigt, sperrt Ident nach der Frist; verlängert wird nie still. Fristen stehen in den Daten.
 * - Der Baustein entscheidet nichts: Ident prüft jeden Schritt. Zusätzlich überprüft niemand die eigenen Zuweisungen.
 * - Kein Export, kein Speichern im Browser: Eine nicht gesendete Auswahl geht beim Verlassen der Seite verloren.
 */

export type ReviewDecision = 'confirm' | 'decline';
export type AccessReviewProblem = 'not_possible' | 'last_admin' | 'changed' | 'unavailable';
export type AccessReviewResult = 'saved' | 'cancelled' | AccessReviewProblem;

export type ReviewItem = {
    /** Kennung der Zuweisung in Ident; geht unverändert an `onAction` zurück */
    id: string;
    /** Zugehörigkeit zur Schule oder Rolle */
    kind: 'membership' | 'role';
    name: string;
    description: string | null;
    scope: string | null;
    /** Weitreichende Rechte: kürzere Frist der Überprüfung */
    privileged: boolean;
    valid_from: string | null;
    valid_until: string | null;
    granted_by: string | null;
    /** `open`: noch nicht entschieden; `blocked`: Frist abgelaufen, gesperrt */
    state: 'open' | 'confirmed' | 'declined' | 'blocked';
    /** Wer zuletzt entschieden hat und wann */
    decided_by: string | null;
    decided_at: string | null;
    /** Ab diesem Tag sperrt Ident die Zuweisung, wenn sie nicht bestätigt ist */
    blocked_from: string | null;
    /** Neues Ende, falls Bestätigen eine befristete Zuweisung verlängert (ZK9) */
    extends_to: string | null;
    /** Mögliche Entscheide; leer, wenn nichts zu tun ist */
    actions: ReviewDecision[];
};

export type ReviewPerson = {
    id: string;
    name: string;
    /** Eigenes Konto der angemeldeten Person: keine Schritte */
    self: boolean;
    items: ReviewItem[];
};

/** Daten einer Organisation (VS6: nie mehrere). Tage als `JJJJ-MM-TT`. */
export type AccessReviewData = {
    organization: { name: string };
    /** Überprüfen bis; `null`, wenn keine Überprüfung läuft */
    due_at: string | null;
    /** Stand über alle Seiten, nicht nur die gezeigten Personen */
    progress: { decided: number; total: number };
    people: ReviewPerson[];
};

export type AccessReviewDecision = { id: string; decision: ReviewDecision };

export const ACCESS_REVIEW_LABELS = texts({
    title: 'Zuweisungen überprüfen',
    school: 'Schule',
    intro: 'Braucht jede Person ihre Zugehörigkeit und ihre Rollen noch? Was nicht bestätigt ist, wird nach der Frist gesperrt.',
    due: 'Überprüfen bis',
    progress: 'Entschieden',
    progressOf: 'von',
    people: 'Personen der Schule',
    noneTitle: 'Keine Überprüfung fällig',
    none: 'Sobald Zuweisungen zu überprüfen sind, erscheinen sie hier.',
    emptyTitle: 'Keine Personen gefunden',
    empty: 'Für diese Auswahl gibt es nichts zu überprüfen.',
    self: 'eigenes Konto',
    selfHint: 'Die eigenen Zuweisungen überprüft eine andere Admin-Person der Schule.',
    membership: 'Zugehörigkeit',
    role: 'Rolle',
    privileged: 'weitreichende Rechte',
    scope: 'Geltungsbereich',
    period: 'Gültigkeit',
    grantedBy: 'Vergeben durch',
    blockedFrom: 'Ohne Bestätigung gesperrt ab',
    decided: 'Entschieden',
    decidedBy: 'durch',
    decidedOn: 'am',
    open: 'offen',
    confirmed: 'bestätigt',
    declined: 'nicht bestätigt',
    blocked: 'gesperrt',
    blockedHint: 'Die Frist ist abgelaufen. Eine neue Vergabe ist nötig, falls die Person die Rechte wieder braucht.',
    question: 'Weiterhin nötig?',
    confirm: 'Bestätigen',
    decline: 'Nicht bestätigen',
    extendsTo: 'Verlängert bis',
    declineHint: 'Wird gesperrt ab',
    selected: 'Ausgewählt',
    nothingSelected: 'Noch nichts ausgewählt.',
    leaveHint: 'Erst mit «Entscheide speichern» gilt die Auswahl.',
    save: 'Entscheide speichern',
    reset: 'Auswahl verwerfen',
    saveTitle: 'Entscheide speichern?',
    saveConfirmed: 'Bestätigt',
    saveDeclined: 'Nicht bestätigt',
    saveDeclinedText: 'Diese Zuweisungen sperrt Ident nach der Frist. Soll eine sofort enden, dort entziehen, wo sie vergeben wurde.',
    freshLogin: 'Liegt die Anmeldung schon länger zurück, fragt Ident zuerst nochmals nach dem Passkey.',
    cancel: 'Abbrechen',
    loading: 'Zuweisungen werden geladen',
    loadTitle: 'Überprüfung nicht verfügbar',
    retry: 'Erneut versuchen',
    problemTitle: 'Nichts gespeichert',
    problemNotPossible: 'Das ist hier nicht möglich. Eine andere Admin-Person der Schule oder der Betrieb hilft weiter.',
    problemLastAdmin: 'Die Schule braucht mindestens eine Admin-Person. Zuerst eine weitere bestimmen.',
    problemChanged: 'Die Zuweisungen haben sich inzwischen geändert. Die Seite neu laden und nochmals auswählen.',
    problemUnavailable: 'Ident ist zurzeit nicht erreichbar. Bitte später nochmals versuchen.',
    resultSaved: 'Entscheide gespeichert.',
    resultCancelled: 'Abgebrochen. Es wurde nichts gespeichert.',
});
export type AccessReviewLabels = typeof ACCESS_REVIEW_LABELS;

export type AccessReviewProps = {
    /** `null`, solange geladen wird oder wenn das Laden scheiterte */
    data: AccessReviewData | null;
    /** Laden gescheitert: Hinweis statt Liste, auch wenn noch alte Daten da sind */
    loadProblem?: AccessReviewProblem | null;
    onRetry?: () => void;
    /**
     * Alle gewählten Entscheide zusammen speichern: entweder gelten alle oder keiner. Ohne Rückgabewert schliesst der
     * Dialog, die Auswahl ist leer; eine Ablehnung (oder ein abgelehntes Promise) erscheint im Dialog, die Auswahl bleibt.
     */
    onAction: (decisions: AccessReviewDecision[]) => Promise<AccessReviewProblem | void>;
    /** Ausgang des letzten Schritts; erhält den Fokus, damit er vorgelesen wird */
    result?: AccessReviewResult | null;
    onDismissResult?: () => void;
    /** Suche oder Filter über den Personen, nur in der eigenen Organisation */
    toolbar?: ReactNode;
    /** Seitenwechsel unter den Personen. Die Auswahl gilt nur für die gezeigten Personen */
    footer?: ReactNode;
    /** Ebene der Hauptüberschrift, die Personen liegen zwei tiefer */
    level?: 2 | 3;
    labels?: Partial<AccessReviewLabels>;
    className?: string;
};

type Picked = { person: ReviewPerson; item: ReviewItem; decision: ReviewDecision };

function problemText(problem: string, t: AccessReviewLabels): string {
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

function outcomeOf(result: AccessReviewResult, t: AccessReviewLabels): Outcome {
    if (result === 'saved') return { variant: 'success', text: t.resultSaved };
    if (result === 'cancelled') return { variant: 'info', text: t.resultCancelled };
    return { variant: 'warning', title: t.problemTitle, text: problemText(result, t) };
}

/** Bisheriger Entscheid einer Zuweisung; `null`, solange sie offen ist */
const current = (item: ReviewItem): ReviewDecision | null => (item.state === 'confirmed' ? 'confirm' : item.state === 'declined' ? 'decline' : null);

function StateBadge({ state, t }: { state: ReviewItem['state']; t: AccessReviewLabels }) {
    if (state === 'confirmed') {
        return (
            <Badge variant="success">
                <CheckSymbol /> {t.confirmed}
            </Badge>
        );
    }
    if (state === 'open') {
        return (
            <Badge variant="outline">
                <ClockSymbol /> {t.open}
            </Badge>
        );
    }
    return (
        <Badge variant="outline">
            <MinusSymbol /> {state === 'declined' ? t.declined : t.blocked}
        </Badge>
    );
}

export function AccessReview({ data, loadProblem, onRetry, onAction, result, onDismissResult, toolbar, footer, level = 2, labels, className }: AccessReviewProps) {
    useUiLanguage();
    const t = { ...ACCESS_REVIEW_LABELS, ...labels };
    const HList = `h${level + 1}` as 'h3';
    const HPerson = `h${level + 2}` as 'h4';
    const peopleId = useId();
    const [choice, setChoice] = useState<Record<string, ReviewDecision>>({});
    const resultRef = useResultFocus(result);
    const { step, sending, problem, open, close, submit } = useStep<'save', AccessReviewDecision[]>(async (decisions) => {
        const rejected = await onAction(decisions);
        if (!rejected) setChoice({});
        return rejected;
    });

    const shown = loadProblem ? null : data;
    // Nur was gezeigt, erlaubt und neu ist, zählt: Nach einem Seitenwechsel geht nie etwas Unsichtbares mit
    const picked: Picked[] = (shown?.people ?? []).flatMap((person) =>
        person.self
            ? []
            : person.items.flatMap((item) => {
                  const decision = choice[item.id];
                  return decision && item.actions.includes(decision) && decision !== current(item) ? [{ person, item, decision }] : [];
              }),
    );
    const confirmed = picked.filter((p) => p.decision === 'confirm');
    const declined = picked.filter((p) => p.decision === 'decline');
    const running = shown !== null && shown.due_at !== null;

    const summary = (title: string, entries: Picked[]) =>
        entries.length > 0 && (
            <div className="grid gap-1">
                <p className="font-medium">
                    {title} ({entries.length})
                </p>
                <ul className="list-disc pl-5">
                    {entries.map(({ person, item }) => (
                        <li key={item.id} className="break-words">
                            <span translate="no">{person.name}</span>: {item.name}
                        </li>
                    ))}
                </ul>
            </div>
        );

    return (
        <div data-edx="ueberpruefung" data-slot="access-review" className={cn('grid gap-6', className)}>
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

            {shown && !running && <EmptyState title={t.noneTitle} description={t.none} />}

            {shown && running && (
                <>
                    <Facts
                        items={[
                            [t.due, day(shown.due_at)],
                            [t.progress, `${shown.progress.decided} ${t.progressOf} ${shown.progress.total}`],
                        ]}
                    />
                    <section aria-labelledby={peopleId} className="grid gap-3">
                        <HList id={peopleId} className="text-base font-semibold">
                            {t.people}
                        </HList>
                        {toolbar}
                        {shown.people.length === 0 ? (
                            <EmptyState title={t.emptyTitle} description={t.empty} />
                        ) : (
                            <ul className="grid gap-3">
                                {shown.people.map((person) => (
                                    <li key={person.id} data-edx="ueberpruefung" data-slot="access-review-person" className="grid gap-3 rounded-lg border border-border bg-card p-4 text-sm">
                                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                                            <HPerson className="min-w-0 break-words font-semibold" translate="no">
                                                {person.name}
                                            </HPerson>
                                            {person.self && <Badge variant="outline">{t.self}</Badge>}
                                        </div>
                                        {person.self && <p className="text-muted-foreground">{t.selfHint}</p>}
                                        <ul className="grid divide-y divide-border border-t border-border">
                                            {person.items.map((item) => (
                                                <li key={item.id} data-review-state={item.state} className="grid gap-3 py-3 last:pb-0">
                                                    <div className="grid gap-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="min-w-0 break-words">
                                                                <span className="text-muted-foreground">{item.kind === 'membership' ? t.membership : t.role}: </span>
                                                                <span className="font-medium">{item.name}</span>
                                                            </span>
                                                            <StateBadge state={item.state} t={t} />
                                                            {item.privileged && <Badge variant="outline">{t.privileged}</Badge>}
                                                        </div>
                                                        {item.description && <p className="text-muted-foreground">{item.description}</p>}
                                                        {item.state === 'blocked' && <p>{t.blockedHint}</p>}
                                                    </div>
                                                    <Facts
                                                        items={[
                                                            ...(item.scope ? [[t.scope, item.scope] as [string, ReactNode]] : []),
                                                            [t.period, validity(item.valid_from, item.valid_until)],
                                                            ...(item.granted_by ? [[t.grantedBy, item.granted_by] as [string, ReactNode]] : []),
                                                            ...(item.state === 'open' && day(item.blocked_from) ? [[t.blockedFrom, day(item.blocked_from)] as [string, ReactNode]] : []),
                                                            ...(day(item.decided_at)
                                                                ? [[t.decided, `${t.decidedOn} ${day(item.decided_at)}${item.decided_by ? ` ${t.decidedBy} ${item.decided_by}` : ''}`] as [string, ReactNode]]
                                                                : []),
                                                        ]}
                                                    />
                                                    {!person.self && item.actions.length > 0 && (
                                                        <RadioGroup
                                                            orientation="horizontal"
                                                            legend={
                                                                <>
                                                                    {t.question}
                                                                    <span className="sr-only">{` ${person.name}, ${item.name}`}</span>
                                                                </>
                                                            }
                                                            value={choice[item.id] ?? current(item)}
                                                            onChange={(value) => setChoice((c) => ({ ...c, [item.id]: value as ReviewDecision }))}
                                                            options={(['confirm', 'decline'] as const)
                                                                .filter((d) => item.actions.includes(d))
                                                                .map((d) => ({
                                                                    value: d,
                                                                    label: d === 'confirm' ? t.confirm : t.decline,
                                                                    hint:
                                                                        d === 'confirm'
                                                                            ? day(item.extends_to) && `${t.extendsTo} ${day(item.extends_to)}`
                                                                            : day(item.blocked_from) && `${t.declineHint} ${day(item.blocked_from)}`,
                                                                }))}
                                                        />
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {footer}
                    </section>
                    {shown.people.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm">
                            <p role="status">{picked.length > 0 ? `${t.selected}: ${picked.length}. ${t.leaveHint}` : t.nothingSelected}</p>
                            <div className="flex flex-wrap gap-2">
                                <Button variant="outline" disabled={picked.length === 0} onClick={() => setChoice({})}>
                                    {t.reset}
                                </Button>
                                <Button disabled={picked.length === 0} onClick={() => open('save')}>
                                    {t.save}
                                </Button>
                            </div>
                        </div>
                    )}
                </>
            )}

            <Dialog
                open={step !== null && picked.length > 0}
                onOpenChange={(next) => {
                    if (!next) close();
                }}
                title={t.saveTitle}
                footer={
                    <>
                        <Button variant="outline" disabled={sending} onClick={close}>
                            {t.cancel}
                        </Button>
                        <Button loading={sending} onClick={() => submit(picked.map(({ item, decision }) => ({ id: item.id, decision })))}>
                            {t.save}
                        </Button>
                    </>
                }
            >
                <div className="grid gap-4 text-sm">
                    {summary(t.saveDeclined, declined)}
                    {declined.length > 0 && <p>{t.saveDeclinedText}</p>}
                    {summary(t.saveConfirmed, confirmed)}
                    <p className="text-muted-foreground">{t.freshLogin}</p>
                </div>
                {problem && (
                    <Alert variant="destructive" announce title={t.problemTitle}>
                        {problemText(problem, t)}
                    </Alert>
                )}
            </Dialog>
        </div>
    );
}
