import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { addressKey, fill } from '../lib/address-list';
import { AddressListField, CountedList, useAddressList } from '../lib/address-list-field';
import { Alert } from './alert';
import { Button } from './button';
import { Dialog } from './dialog';
import { Checkbox, Field, NativeSelect } from './field';
import type { InvitationListCheck, InvitationListLimits, InvitationProblem, InvitationRequest, InvitationsData, InvitationsLabels } from './invitations';

/*
 * «Liste einladen» im Baustein «Einladungen» (#293, EduKSX-Architektur KONZEPT-IDENT SL1–SL3, SL5), zwei Schritte im Dialog:
 * 1. Datei wählen, eine Gruppe für alle (Entscheid 25.12.2026), einmal bestätigen, dass keine Lernenden darin stehen.
 *    Vorher verlässt keine Adresse das Gerät.
 * 2. Übersicht mit den Personen, die schon zur Schule gehören; erst dann senden oder den Antrag stellen.
 * Rollen lassen sich für eine Liste nicht vormerken. Mit dem Schliessen sind Datei und Adressen weg.
 */

export type InvitationListDialogProps = {
    groups: InvitationsData['groups'];
    limits: InvitationListLimits;
    t: InvitationsLabels;
    sending: boolean;
    problem: string | null;
    problemText: (problem: InvitationProblem) => string;
    onCheck: (emails: string[]) => Promise<InvitationListCheck | InvitationProblem>;
    onSubmit: (request: InvitationRequest) => void;
    onClose: () => void;
};

type Review = { send: string[]; members: string[]; invited: string[] };

export function InvitationListDialog({ groups, limits, t, sending, problem, problemText, onCheck, onSubmit, onClose }: InvitationListDialogProps) {
    const formId = useId();
    const list = useAddressList(limits.max_addresses, t);
    const [group, setGroup] = useState('');
    const [noPupil, setNoPupil] = useState(false);
    const [tried, setTried] = useState(false);
    const [checking, setChecking] = useState(false);
    const [checkProblem, setCheckProblem] = useState<InvitationProblem | null>(null);
    const [review, setReview] = useState<Review | null>(null);
    const reviewRef = useRef<HTMLDivElement>(null);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    useEffect(() => {
        if (review) reviewRef.current?.focus();
    }, [review]);

    const needsApproval = review !== null && review.send.length > 0 && limits.sent_last_24h + review.send.length >= limits.approval_from;

    const check = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const { addresses } = list;
        if (checking) return;
        if (!addresses || !group || !noPupil) {
            setTried(true);
            e.currentTarget.querySelector<HTMLElement>(!addresses ? '[data-address-list] button' : !group ? 'select[data-group]' : 'input[data-no-pupil]')?.focus();
            return;
        }
        setCheckProblem(null);
        setChecking(true);
        let answer: InvitationListCheck | InvitationProblem;
        try {
            answer = await onCheck(addresses);
        } catch {
            answer = 'unavailable';
        }
        if (!mounted.current) return;
        setChecking(false);
        if (typeof answer === 'string') {
            setCheckProblem(answer);
            return;
        }
        const members = new Set(answer.already_member.map(addressKey));
        const invited = new Set(answer.already_invited.map(addressKey));
        setReview({
            send: addresses.filter((a) => !members.has(addressKey(a)) && !invited.has(addressKey(a))),
            members: addresses.filter((a) => members.has(addressKey(a))),
            invited: addresses.filter((a) => invited.has(addressKey(a)) && !members.has(addressKey(a))),
        });
    };
    const send = (e: FormEvent) => {
        e.preventDefault();
        if (review && review.send.length > 0) onSubmit({ action: 'invite_list', emails: review.send, group, no_pupil: true });
    };
    const mail = (address: string) => <span translate="no">{address}</span>;
    const shownProblem = review ? problem : checkProblem && problemText(checkProblem);
    const count = review?.send.length ?? 0;

    return (
        <Dialog
            open
            onOpenChange={(next) => {
                if (!next && !sending) onClose();
            }}
            size="lg"
            title={review ? t.listReviewTitle : t.inviteList}
            footer={
                <>
                    {review ? (
                        <Button variant="outline" disabled={sending} onClick={() => setReview(null)}>
                            {t.listBack}
                        </Button>
                    ) : (
                        <Button variant="outline" onClick={onClose}>
                            {t.cancel}
                        </Button>
                    )}
                    {(!review || count > 0) && (
                        <Button type="submit" form={formId} loading={checking || sending}>
                            {!review ? t.listCheck : needsApproval ? t.listRequest : count === 1 ? t.listSendOne : fill(t.listSend, { n: count })}
                        </Button>
                    )}
                </>
            }
        >
            {review ? (
                <form key="review" id={formId} noValidate onSubmit={send} className="text-sm">
                    <div ref={reviewRef} tabIndex={-1} data-edx="einladungen" data-slot="invitation-list-review" className="grid gap-4 outline-none">
                        {count > 0 ? (
                            <p>
                                {t.listWillInvite}: <strong className="font-semibold">{count}</strong>, {t.group}: {groups.find((g) => g.id === group)?.name}
                            </p>
                        ) : (
                            <p>{t.listNothing}</p>
                        )}
                        {needsApproval && (
                            <Alert variant="warning" title={t.listApprovalTitle}>
                                {fill(t.listApproval, { n: limits.approval_from })}
                                {!limits.second_person_available && ` ${t.listNoSecond}`}
                            </Alert>
                        )}
                        <CountedList title={t.listAlreadyMember} items={review.members.map(mail)} />
                        <CountedList title={t.listAlreadyInvited} items={review.invited.map(mail)} />
                        {count > 0 && (
                            <>
                                <p className="text-muted-foreground">{t.listMailHint}</p>
                                <p className="text-muted-foreground">{t.freshLogin}</p>
                            </>
                        )}
                    </div>
                </form>
            ) : (
                <form key="choose" id={formId} noValidate onSubmit={(e) => void check(e)} className="grid gap-4 text-sm">
                    <AddressListField list={list} missing={tried} onChoose={() => setNoPupil(false)} t={t} />
                    <Field label={t.group} required hint={t.listGroupHint} error={tried && !group ? t.groupError : undefined}>
                        <NativeSelect data-group placeholder={t.groupPlaceholder} value={group} onChange={(e) => setGroup(e.target.value)}>
                            {groups
                                .filter((g) => g.id !== 'student' && g.id !== 'guardian')
                                .map((g) => (
                                    <option key={g.id} value={g.id}>
                                        {g.name}
                                    </option>
                                ))}
                        </NativeSelect>
                    </Field>
                    <div className="rounded-lg border border-border p-3">
                        <Checkbox data-no-pupil label={t.listNoPupil} required checked={noPupil} error={tried && !noPupil ? t.listConfirmMissing : undefined} onChange={(e) => setNoPupil(e.target.checked)} />
                    </div>
                </form>
            )}
            {shownProblem && (
                <Alert variant="destructive" announce title={t.problemTitle}>
                    {shownProblem}
                </Alert>
            )}
        </Dialog>
    );
}
