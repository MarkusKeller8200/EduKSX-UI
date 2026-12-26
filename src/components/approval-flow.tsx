import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Avatar } from './badge';
import { Button } from './button';
import { Field, Textarea } from './field';
import { CheckSymbol, ClockSymbol, ErrorSymbol, RepeatSymbol, UserSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Freigabeweg» (Fachbaustein Freigaben, KONZEPT-BAUSTEINE 2.62, #184, DS32).
 * Herkunft: Prototypen EduKSX-Staffing (Freigabe, Sammelfreigabe, Änderung nach Freigabe), EduKSX-Flow (Vier-Augen,
 * Mehrfachgenehmigung, Stellvertretung), EduKSX-Sign (Unterzeichnende in Reihenfolge), EduKSX-Time (Visum).
 * Unterschied zu `AiApproval` (2.59): dort eine Person prüft einen KI-Vorschlag; hier ein Weg mit mehreren Stufen.
 * - Stufen nacheinander (`mode="sequential"`, Vorgabe) oder gleichzeitig (`parallel`). Eine Stufe kann mehrere
 *   Personen haben und braucht `required` Zustimmungen (Vier-Augen = 2).
 * - Zustand je Person: offen, aktuell (ist dran), freigegeben, abgelehnt, übersprungen. Immer Symbol und Text.
 * - Stellvertretung sichtbar: «Anna Muster (in Vertretung für Ben Beispiel)».
 * - Ablehnen nur mit Begründung; Bemerkung beim Freigeben freiwillig.
 * - Wer selbst eingereicht hat, kann nicht freigeben (Vier-Augen): `canDecide` steuert das Modul.
 */

export type ApprovalState = 'open' | 'current' | 'approved' | 'rejected' | 'skipped';

export type ApprovalPerson = {
    id: string;
    name: string;
    role?: string;
    state: ApprovalState;
    /** «16.03.2027, 09:30» */
    decidedAt?: string;
    comment?: string;
    /** Name der vertretenen Person */
    deputyFor?: string;
};

export type ApprovalStage = {
    id: string;
    title: string;
    people: ApprovalPerson[];
    /** nötige Zustimmungen der Stufe (Vorgabe: alle) */
    required?: number;
    /** Frist, z. B. «bis 20.03.2027» */
    due?: string;
};

const ZUSTAND: Record<ApprovalState, { text: string; icon: ReactNode; cls: string }> = texts({
    open: { text: 'offen', icon: <ClockSymbol className="size-3.5" />, cls: 'text-muted-foreground' },
    current: { text: 'ist dran', icon: <UserSymbol className="size-3.5 text-primary-mark" />, cls: 'font-medium text-foreground' },
    approved: { text: 'freigegeben', icon: <CheckSymbol className="size-3.5" />, cls: 'text-success' },
    rejected: { text: 'abgelehnt', icon: <ErrorSymbol className="size-3.5" />, cls: 'text-destructive-foreground' },
    skipped: { text: 'übersprungen', icon: <RepeatSymbol className="size-3.5" />, cls: 'text-muted-foreground' },
});

/** Zustand einer Stufe aus den Personen. */
export function stageState(stage: ApprovalStage): ApprovalState {
    const need = stage.required ?? stage.people.length;
    const ok = stage.people.filter((p) => p.state === 'approved').length;
    if (stage.people.some((p) => p.state === 'rejected')) return 'rejected';
    if (ok >= need) return 'approved';
    if (stage.people.some((p) => p.state === 'current')) return 'current';
    if (stage.people.every((p) => p.state === 'skipped')) return 'skipped';
    return 'open';
}

export type ApprovalFlowProps = {
    title?: string;
    stages: ApprovalStage[];
    mode?: 'sequential' | 'parallel';
    /** Entscheid der angemeldeten Person; ohne → nur Anzeige */
    onDecide?: (decision: 'approve' | 'reject', comment: string) => void;
    /** darf die angemeldete Person jetzt entscheiden (ist dran und hat nicht selbst eingereicht) */
    canDecide?: boolean;
    /** Text für Bildschirmleser und Kopf, z. B. «Eingereicht von Ben Beispiel am 15.03.2027» */
    submitted?: ReactNode;
    className?: string;
};

export function ApprovalFlow({ title = tr('Freigabeweg'), stages, mode = 'sequential', onDecide, canDecide = false, submitted, className }: ApprovalFlowProps) {
    useUiLanguage();
    const [bemerkung, setBemerkung] = useState('');
    const [fehler, setFehler] = useState('');
    const id = useId();
    const gesamt: ApprovalState = stages.some((s) => stageState(s) === 'rejected') ? 'rejected' : stages.every((s) => ['approved', 'skipped'].includes(stageState(s))) ? 'approved' : 'current';
    const entscheiden = (d: 'approve' | 'reject') => {
        if (d === 'reject' && !bemerkung.trim()) {
            setFehler(tr('Bitte begründen, warum abgelehnt wird.'));
            return;
        }
        setFehler('');
        onDecide?.(d, bemerkung.trim());
        setBemerkung('');
    };
    return (
        <section data-edx="freigabeweg" data-slot="approval-flow" data-state={gesamt} aria-labelledby={`${id}-t`} className={cn('grid gap-3 rounded-lg border border-border bg-card p-4', className)}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 id={`${id}-t`} className="font-semibold">
                    {title}
                </h3>
                <span className={cn('inline-flex items-center gap-1 text-sm font-medium', ZUSTAND[gesamt].cls)}>
                    {ZUSTAND[gesamt].icon}
                    {gesamt === 'approved' ? tr('Freigegeben') : gesamt === 'rejected' ? tr('Abgelehnt') : tr('In Freigabe')}
                </span>
            </div>
            {submitted && <p className="text-xs text-muted-foreground">{submitted}</p>}
            <ol className="grid gap-3" aria-label={mode === 'parallel' ? tr('Stufen, gleichzeitig') : tr('Stufen, nacheinander')}>
                {stages.map((s, i) => {
                    const st = stageState(s);
                    const need = s.required ?? s.people.length;
                    return (
                        <li key={s.id} data-state={st} className={cn('relative grid gap-2 border-l-2 pl-4', st === 'approved' ? 'border-success' : st === 'rejected' ? 'border-destructive' : st === 'current' ? 'border-primary-mark' : 'border-border')}>
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="font-medium">
                                    {mode === 'sequential' && <span className="mr-1 tabular-nums text-muted-foreground">{i + 1}.</span>}
                                    {s.title}
                                </span>
                                <span className={cn('inline-flex items-center gap-1 text-xs', ZUSTAND[st].cls)}>
                                    {ZUSTAND[st].icon}
                                    {ZUSTAND[st].text}
                                </span>
                                {need > 1 && <span className="text-xs text-muted-foreground">{need === 2 && s.people.length >= 2 ? tr('Vier-Augen-Prinzip') : tr('{0} von {1} nötig', need, s.people.length)}</span>}
                                {s.due && <span className="text-xs text-muted-foreground">{s.due}</span>}
                            </div>
                            <ul className="grid gap-2">
                                {s.people.map((p) => (
                                    <li key={p.id} data-state={p.state} className="flex flex-wrap items-start gap-2 text-sm">
                                        <Avatar name={p.name} size="sm" />
                                        <div className="min-w-0 flex-1">
                                            <div>
                                                <span className="font-medium">{p.name}</span>
                                                {p.role && <span className="text-muted-foreground"> · {p.role}</span>}
                                                {p.deputyFor && <span className="text-muted-foreground"> {tr('(in Vertretung für')} {p.deputyFor})</span>}
                                            </div>
                                            <div className={cn('inline-flex items-center gap-1 text-xs', ZUSTAND[p.state].cls)}>
                                                {ZUSTAND[p.state].icon}
                                                {ZUSTAND[p.state].text}
                                                {p.decidedAt && <span className="text-muted-foreground"> · {p.decidedAt}</span>}
                                            </div>
                                            {p.comment && <p className="mt-1 rounded-md bg-muted px-2 py-1 text-xs">«{p.comment}»</p>}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </li>
                    );
                })}
            </ol>
            {onDecide && canDecide && gesamt === 'current' && (
                <div className="grid gap-2 border-t border-border pt-3">
                    <Field label={tr('Bemerkung')} hint={tr('Beim Ablehnen Pflicht')} error={fehler || undefined}>
                        <Textarea value={bemerkung} onChange={(e) => setBemerkung(e.target.value)} rows={2} />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                        <Button onClick={() => entscheiden('approve')}>{tr('Freigeben')}</Button>
                        <Button variant="outline" onClick={() => entscheiden('reject')}>
                            {tr('Ablehnen')}
                        </Button>
                    </div>
                </div>
            )}
        </section>
    );
}
