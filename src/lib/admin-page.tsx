import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Alert } from '../components/alert';
import { Button } from '../components/button';
import { DataTable, type DataRow, type DataTableProps } from '../components/data-table';
import { Dialog } from '../components/dialog';
import { Field, Input } from '../components/field';
import { SkeletonText } from '../components/loading';
import { RadioGroup } from '../components/radio-group';
import { CheckSymbol, CopySymbol, SearchSymbol } from '../components/symbols';
import { cn } from './cn';
import { COPY_FAILED, useCopy } from './copy';
import { tr, useUiLanguage } from './i18n';

/*
 * Gemeinsame Teile der Administrationsseiten zu EduKSX-Core (KONZEPT-BAUSTEINE 2.108, #495, #507, #514, #515, #516).
 * - Die Daten haben die Form des Core. Jeder Schritt geht als `{ step, … }` an das Modul, das ihn an den Core sendet
 *   (`POST <Seite>/<step>`) und danach die Daten neu lädt.
 * - Was möglich ist, steht in den Daten; der Server prüft jeden Schritt. Seinen festen Fehlertext zeigt die Seite als reinen Text.
 * - Antworten (Code, Token, Treffer) leben nur im Fenster und sind nach dem Schliessen weg. Nichts wird gespeichert oder exportiert.
 */

/** Antwort auf einen Schritt: `problem` ist der feste Text des Servers (422), `result` das Ergebnis des Schritts */
export type AdminStepAnswer<Result = unknown> = { problem?: string | null; result?: Result | null } | void;

export type AdminPerson = { id: string; name: string | null };
/** Treffer einer Personensuche */
export type AdminAccountHit = { id: string; name: string; email?: string };

export type AdminPageProps<Data> = {
    /** Daten der Seite aus EduKSX-Core; `null`, solange geladen wird */
    data: Data | null;
    /** Laden gescheitert: Hinweis statt Daten */
    loadProblem?: boolean;
    onReload?: () => void;
    className?: string;
};

/** Ohne Namen gehört die Person nicht (mehr) zur Organisation; die Kennung zeigt die Seite nie. */
export const personText = (p: AdminPerson | null | undefined) => (p ? (p.name ?? tr('Konto ohne Namen')) : '–');

export function AdminFrame({ 'data-edx': edx, slot, data, loadProblem, onReload, className, children }: Omit<AdminPageProps<unknown>, 'data'> & { 'data-edx': string; slot: string; data: unknown; children: () => ReactNode }) {
    useUiLanguage();
    return (
        <div data-edx={edx} data-slot={slot} className={cn('grid min-w-0 grid-cols-1 gap-6', className)}>
            {loadProblem ? (
                <Alert
                    variant="destructive"
                    announce
                    title={tr('Die Angaben sind nicht verfügbar')}
                    action={
                        onReload && (
                            <Button variant="outline" size="sm" onClick={onReload}>
                                {tr('Nochmals versuchen')}
                            </Button>
                        )
                    }
                >
                    {tr('Sie liessen sich nicht laden. Bitte später nochmals versuchen.')}
                </Alert>
            ) : data === null ? (
                <div role="status">
                    <span className="sr-only">{tr('Wird geladen')}</span>
                    <SkeletonText lines={4} />
                </div>
            ) : (
                children()
            )}
        </div>
    );
}

/** Tabelle ohne Export, Filter je Spalte und Spaltenwahl; auf dem Handy als Karten */
export function AdminTable<T extends DataRow>({ empty, ...props }: DataTableProps<T> & { empty: string }) {
    if (!props.rows.length && !props.filtered) return <p className="text-sm text-muted-foreground">{empty}</p>;
    return <DataTable exportable={false} searchable={false} filterable={false} columnPicker={false} scroll="page" {...props} />;
}

/** Einen Schritt senden. Nach dem Schliessen oder Verlassen zählt eine späte Antwort nicht mehr. */
export function useAdminStep<Step>(onStep: ((step: Step) => Promise<AdminStepAnswer>) | undefined) {
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const round = useRef(0);
    useEffect(() => {
        round.current = Math.max(round.current, 0); // zweites Einhängen im Strict Mode
        return () => {
            round.current = -1;
        };
    }, []);
    return {
        busy,
        problem,
        clear: () => {
            if (round.current < 0) return;
            round.current++;
            setProblem(null);
            setBusy(false);
        },
        /** `null`, wenn der Schritt nicht ausgeführt ist; sonst das Ergebnis (`true` ohne Angabe) */
        run: async (step: Step): Promise<unknown> => {
            if (busy || !onStep) return null;
            const mine = round.current;
            setBusy(true);
            setProblem(null);
            let answer: AdminStepAnswer;
            try {
                answer = await onStep(step);
            } catch {
                answer = { problem: tr('Das hat nicht geklappt. Bitte nochmals versuchen.') };
            }
            if (mine !== round.current) return null;
            setBusy(false);
            if (answer?.problem) {
                setProblem(answer.problem);
                return null;
            }
            return answer?.result ?? true;
        },
    };
}
export type AdminStepState = ReturnType<typeof useAdminStep>;

/** Fenster für einen Schritt: Angaben, Fehlertext des Servers, Abbrechen und Bestätigen */
export function StepDialog({
    open,
    onClose,
    title,
    description,
    confirmLabel,
    tone = 'default',
    step,
    onSubmit,
    children,
    size,
    hold,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    confirmLabel: string;
    tone?: 'default' | 'destructive';
    step: Pick<AdminStepState, 'busy' | 'problem' | 'clear'>;
    onSubmit: () => void;
    children?: ReactNode;
    size?: 'sm' | 'md' | 'lg';
    /** Während des Sendens offen bleiben: Die Antwort bringt einen Code oder ein Token, das sonst niemand sähe */
    hold?: boolean;
}) {
    const form = useId();
    const close = () => {
        if (hold && step.busy) return;
        step.clear();
        onClose();
    };
    return (
        <Dialog
            open={open}
            onOpenChange={(o) => !o && close()}
            title={title}
            description={description}
            size={size}
            closeLabel={tr('Abbrechen')}
            footer={
                <>
                    <Button type="button" variant="outline" disabled={hold && step.busy} onClick={close} data-autofocus={tone === 'destructive' && !children ? '' : undefined}>
                        {tr('Abbrechen')}
                    </Button>
                    <Button type="submit" form={form} variant={tone} loading={step.busy}>
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <form
                id={form}
                noValidate
                className="grid gap-4"
                onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    if (!step.busy) onSubmit();
                }}
            >
                {children}
                <div role="alert" className="empty:hidden">
                    {step.problem && <Alert variant="destructive">{step.problem}</Alert>}
                </div>
            </form>
        </Dialog>
    );
}

/**
 * Code oder Token im Klartext, genau einmal. Er steht nur in diesem Fenster und ist nach dem Schliessen weg. Wer ohne Kopieren schliesst,
 * wird einmal gewarnt.
 */
export function OneTimeSecret({ secret, onClose, title, description, label }: { secret: string | null; onClose: () => void; title: string; description: string; label: string }) {
    return (
        secret !== null && (
            <SecretDialog key={secret} secret={secret} onClose={onClose} title={title} description={description} label={label} />
        )
    );
}

function SecretDialog({ secret, onClose, title, description, label }: { secret: string; onClose: () => void; title: string; description: string; label: string }) {
    const value = useRef<HTMLElement>(null);
    const [state, copy] = useCopy(value);
    const [safe, setSafe] = useState(false);
    const [warned, setWarned] = useState(false);
    const close = () => (safe || warned ? onClose() : setWarned(true));
    return (
        <Dialog open onOpenChange={(o) => !o && close()} title={title} description={description} footer={<Button onClick={close}>{tr('Fertig')}</Button>}>
            <div className="grid gap-3">
                <Alert variant="warning">{tr('Nur jetzt sichtbar. Nach dem Schliessen lässt sich der Wert nicht mehr anzeigen.')}</Alert>
                <div className="grid gap-1">
                    <p className="text-sm font-medium">{label}</p>
                    <code ref={value} translate="no" className="rounded-md border border-border bg-muted px-3 py-2 font-mono text-sm break-all">
                        {secret}
                    </code>
                </div>
                <Button
                    variant="outline"
                    icon={state === 'copied' ? <CheckSymbol /> : <CopySymbol />}
                    onClick={() => {
                        setSafe(true);
                        void copy(secret);
                    }}
                >
                    {state === 'copied' ? tr('Kopiert') : tr('Kopieren')}
                </Button>
                <p role="status" className={cn('text-sm', state === 'failed' ? 'text-destructive-foreground' : 'sr-only')}>
                    {state === 'copied' ? tr('In die Zwischenablage kopiert') : state === 'failed' ? tr(COPY_FAILED) : ''}
                </p>
                <div role="alert" className="empty:hidden">
                    {warned && !safe && <Alert variant="warning">{tr('Noch nicht kopiert. Nochmals schliessen verwirft den Wert.')}</Alert>}
                </div>
            </div>
        </Dialog>
    );
}

/** Rückmeldung nach einem Schritt; bleibt im Dokument, damit sie vorgelesen wird */
export function StepNotice({ text }: { text: string }) {
    return (
        <div role="status" className="empty:hidden">
            {text && <Alert variant="success">{text}</Alert>}
        </div>
    );
}

const MIN_CHARS = 3;
const MAX_HITS = 20;

/**
 * Person suchen statt alle auflisten: ab drei Zeichen, erst auf Knopfdruck, höchstens 20 Treffer. Steht in einem `StepDialog`.
 * Die Suche ist auf die eigene Organisation begrenzt; das sorgt der Server.
 */
export function AccountSearch({ onFind, value, onChange, label = tr('Person') }: { onFind: (query: string) => Promise<AdminAccountHit[]>; value: string | null; onChange: (id: string | null, name?: string) => void; label?: string }) {
    const name = useId();
    const [query, setQuery] = useState('');
    const [hits, setHits] = useState<AdminAccountHit[] | null>(null);
    const [problem, setProblem] = useState('');
    const [busy, setBusy] = useState(false);
    const alive = useRef(true);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
        };
    }, []);
    const find = async () => {
        if (busy) return;
        onChange(null);
        setHits(null);
        if (query.trim().length < MIN_CHARS) return setProblem(tr('Bitte mindestens drei Zeichen eingeben.'));
        setProblem('');
        setBusy(true);
        try {
            const found = await onFind(query.trim());
            if (alive.current) setHits(found.slice(0, MAX_HITS));
        } catch {
            if (alive.current) setProblem(tr('Die Suche hat nicht geklappt. Bitte nochmals versuchen.'));
        } finally {
            if (alive.current) setBusy(false);
        }
    };
    return (
        <div className="grid gap-3">
            <div className="flex items-end gap-2">
                <Field label={label} hint={tr('Name oder E-Mail, mindestens drei Zeichen')} error={problem} required className="flex-1">
                    <Input
                        value={query}
                        autoComplete="off"
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                            // Enter sucht, statt das Fenster abzusenden
                            if (e.key !== 'Enter') return;
                            e.preventDefault();
                            void find();
                        }}
                    />
                </Field>
                <Button type="button" variant="outline" icon={<SearchSymbol />} loading={busy} onClick={() => void find()}>
                    {tr('Suchen')}
                </Button>
            </div>
            <div role="status" className="text-sm text-muted-foreground empty:hidden">
                {hits && (hits.length === 0 ? tr('Niemand gefunden.') : hits.length === MAX_HITS ? tr('Die ersten {0} Treffer. Bitte genauer suchen, wenn die Person fehlt.', MAX_HITS) : tr('{0} gefunden', hits.length))}
            </div>
            {/* Die Kennung des Kontos bleibt im Speicher: RadioGroup schreibt `value` ins Dokument */}
            {hits && hits.length > 0 && <RadioGroup legend={tr('Treffer')} name={name} required options={hits.map((h, n) => ({ value: String(n), label: h.name, hint: h.email }))} value={value === null ? '' : String(hits.findIndex((h) => h.id === value))} onChange={(n) => onChange(hits[Number(n)].id, hits[Number(n)].name)} />}
        </div>
    );
}

/** Geschäftsnummer: Form wie im Core (`AuditPurpose::CASE_PATTERN`), nie ein Name */
const CASE = /^(?=[^0-9]*[0-9])[A-Za-z0-9][A-Za-z0-9./_-]{0,49}$/;
export const caseProblem = (value: string) => (CASE.test(value.trim()) ? '' : tr('Bitte eine Geschäftsnummer mit mindestens einer Ziffer und ohne Leerzeichen angeben, z. B. ISV-2027-0042.'));

export function CaseField({ value, onChange, error, label = tr('Geschäftsnummer') }: { value: string; onChange: (value: string) => void; error?: string; label?: string }) {
    return (
        <Field label={label} hint={tr('Nummer des Vorgangs, nie ein Name')} error={error} required>
            <Input value={value} maxLength={50} autoComplete="off" onChange={(e) => onChange(e.target.value)} />
        </Field>
    );
}
