import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Alert } from '../components/alert';
import { Button } from '../components/button';
import { SkeletonText } from '../components/loading';

/*
 * Gemeinsame Teile der Seiten im Portal von EduKSX-Ident (#255, KONZEPT-BAUSTEINE 2.76): Kopf mit Schule, Ausgang des
 * letzten Schritts, Ladefehler und Ladezustand, dazu der Ablauf eines Schritts. Nicht Teil der Schnittstelle.
 */

export type Outcome = { variant: 'success' | 'info' | 'warning'; title?: string; text: string };

/** Paare aus Bezeichnung und Wert, ab `sm` zweispaltig */
export function Facts({ items }: { items: [string, ReactNode][] }) {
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

export type PortalHeadProps = {
    level: 2 | 3;
    organization: string | null;
    /** Hauptaktion der Seite, ab `sm` rechts neben dem Titel */
    action?: ReactNode;
    outcome: Outcome | null;
    /** Aus `useResultFocus` */
    outcomeRef: RefObject<HTMLDivElement | null>;
    onDismissResult?: () => void;
    /** Text zum Ladefehler; `null` ohne Fehler */
    loadProblem: string | null;
    onRetry?: () => void;
    loading: boolean;
    text: { title: string; school: string; intro: string; loadTitle: string; retry: string; loading: string };
};

/**
 * Fokus auf den Ausgang, damit er vorgelesen wird. Gehört in den Baustein selbst, nicht in `PortalHead`: Effekte der
 * Kinder laufen zuerst, und der Dialog gibt den Fokus beim Schliessen noch an den Knopf zurück.
 */
export function useResultFocus(result: string | null | undefined) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (result) ref.current?.focus();
    }, [result]);
    return ref;
}

/** Kopf der Seite */
export function PortalHead({ level, organization, action, outcome, outcomeRef, onDismissResult, loadProblem, onRetry, loading, text }: PortalHeadProps) {
    const H = `h${level}` as 'h2';
    return (
        <>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="grid gap-1">
                    <H className="text-lg font-semibold">{text.title}</H>
                    {organization && (
                        <p className="text-sm text-muted-foreground">
                            {text.school}: <span translate="no">{organization}</span>
                        </p>
                    )}
                    <p className="max-w-prose text-sm text-muted-foreground">{text.intro}</p>
                </div>
                {action}
            </div>
            {outcome && (
                <div ref={outcomeRef} tabIndex={-1} className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    <Alert variant={outcome.variant} title={outcome.title} onDismiss={onDismissResult}>
                        {outcome.text}
                    </Alert>
                </div>
            )}
            {loadProblem && (
                <Alert
                    variant="destructive"
                    announce
                    title={text.loadTitle}
                    action={
                        onRetry && (
                            <Button variant="outline" size="sm" onClick={onRetry}>
                                {text.retry}
                            </Button>
                        )
                    }
                >
                    {loadProblem}
                </Alert>
            )}
            {loading && (
                <div role="status">
                    <span className="sr-only">{text.loading}</span>
                    <SkeletonText lines={4} />
                </div>
            )}
        </>
    );
}

/** Ablauf eines Schritts im Dialog: senden, Ablehnung im Dialog zeigen, bei Erfolg schliessen. */
export function useStep<Step, Request>(onAction: (request: Request) => Promise<string | void>) {
    const [step, setStep] = useState<Step | null>(null);
    const [sending, setSending] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    return {
        step,
        sending,
        problem,
        open: (next: Step) => {
            setProblem(null);
            setStep(next);
        },
        close: () => {
            if (!sending) setStep(null);
        },
        submit: async (request: Request) => {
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
        },
    };
}
