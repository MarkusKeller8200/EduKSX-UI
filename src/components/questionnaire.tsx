import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { PROGRESS_CLASSES } from '../lib/native-bars';
import { Button } from './button';
import { Checkbox, FieldError, Textarea } from './field';
import { RadioGroup } from './radio-group';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Fragebogen» (Eingabe, KONZEPT-BAUSTEINE 2.35): Umfrage in Schritten mit Einfach-, Mehrfachauswahl und
 * Freitext (Modul «Umfragen»). Eine Frage pro Schritt mit Fortschritt («Frage 2 von 5» und Balken), Pflichtfragen mit
 * Fehlermeldung, freiwillige Fragen mit «Überspringen», am Schluss eine Übersicht mit «Ändern» je Frage und
 * «Absenden». Beim Wechsel geht der Fokus auf die Überschrift der neuen Frage.
 */

export type Question =
    | { id: string; type: 'single'; title: string; hint?: string; required?: boolean; options: { value: string; label: string }[] }
    | { id: string; type: 'multi'; title: string; hint?: string; required?: boolean; options: { value: string; label: string }[] }
    | { id: string; type: 'text'; title: string; hint?: string; required?: boolean; maxLength?: number };

export type Answers = Record<string, string | string[] | undefined>;

export function isAnswered(q: Question, a: Answers[string]): boolean {
    if (a === undefined) return false;
    return Array.isArray(a) ? a.length > 0 : a.trim().length > 0;
}

export function answerText(q: Question, a: Answers[string]): string {
    if (!isAnswered(q, a)) return tr('Übersprungen');
    if (q.type === 'text') return String(a);
    const werte = Array.isArray(a) ? a : [a as string];
    return q.options
        .filter((o) => werte.includes(o.value))
        .map((o) => o.label)
        .join(', ');
}

export type QuestionnaireProps = {
    questions: Question[];
    onSubmit: (answers: Answers) => void;
    title?: string;
    className?: string;
};

export function Questionnaire({ questions, onSubmit, title = tr('Umfrage'), className }: QuestionnaireProps) {
    useUiLanguage();
    const [schritt, setSchritt] = useState(0);
    const [antworten, setAntworten] = useState<Answers>({});
    const [fehler, setFehler] = useState(false);
    const [zurUebersicht, setZurUebersicht] = useState(false);
    const kopf = useRef<HTMLHeadingElement>(null);
    const fehlerId = useId();
    const uebersicht = schritt >= questions.length;
    const q = questions[schritt];
    const erstes = useRef(true);
    useEffect(() => {
        if (erstes.current) {
            erstes.current = false;
            return;
        }
        kopf.current?.focus();
    }, [schritt]);

    const setzen = (wert: string | string[]) => {
        setAntworten((a) => ({ ...a, [q.id]: wert }));
        setFehler(false);
    };
    const weiter = (ueberspringen = false) => {
        if (!ueberspringen && q.required && !isAnswered(q, antworten[q.id])) {
            setFehler(true);
            return;
        }
        if (ueberspringen) setAntworten((a) => ({ ...a, [q.id]: undefined }));
        setFehler(false);
        setSchritt(zurUebersicht ? questions.length : schritt + 1);
    };
    const anteil = Math.round((Math.min(schritt, questions.length) / questions.length) * 100);

    return (
        <section data-edx="fragebogen" aria-label={title} data-slot="questionnaire" className={cn('grid gap-5', className)}>
            <div className="grid gap-1.5">
                <p className="text-sm text-muted-foreground">{uebersicht ? tr('Übersicht vor dem Absenden') : tr('Frage {0} von {1}', schritt + 1, questions.length)}</p>
                <progress max={100} value={anteil} aria-label={tr('Fortschritt')} className={cn('h-1.5 w-full', PROGRESS_CLASSES)} />
            </div>
            {uebersicht ? (
                <>
                    <h2 ref={kopf} tabIndex={-1} className="typo-h3 outline-none">
                        {tr('Ihre Antworten')}
                    </h2>
                    <dl className="grid gap-3">
                        {questions.map((f, i) => (
                            <div key={f.id} className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                                <div className="min-w-0">
                                    <dt className="text-sm font-medium">{f.title}</dt>
                                    <dd className={cn('text-sm', isAnswered(f, antworten[f.id]) ? 'text-foreground' : 'text-muted-foreground italic')}>{answerText(f, antworten[f.id])}</dd>
                                </div>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    aria-label={tr('Ändern: {0}', f.title)}
                                    onClick={() => {
                                        setZurUebersicht(true);
                                        setSchritt(i);
                                    }}
                                >
                                    {tr('Ändern')}
                                </Button>
                            </div>
                        ))}
                    </dl>
                    <div className="flex justify-between gap-2">
                        <Button variant="outline" onClick={() => setSchritt(questions.length - 1)}>
                            {tr('Zurück')}
                        </Button>
                        <Button onClick={() => onSubmit(antworten)}>{tr('Absenden')}</Button>
                    </div>
                </>
            ) : (
                <>
                    <h2 ref={kopf} tabIndex={-1} className="typo-h3 outline-none">
                        {q.title}
                        {q.required ? (
                            <span aria-hidden="true" className="ml-0.5 text-destructive-foreground">
                                *
                            </span>
                        ) : (
                            <span className="ml-2 text-sm font-normal text-muted-foreground">{tr('(freiwillig)')}</span>
                        )}
                    </h2>
                    <div aria-describedby={fehler ? fehlerId : undefined}>
                        {q.type === 'single' && (
                            <RadioGroup legend={q.title} hideLegend hint={q.hint} required={q.required} options={q.options} value={(antworten[q.id] as string) ?? null} onChange={setzen} />
                        )}
                        {q.type === 'multi' && (
                            <fieldset className="grid gap-2">
                                <legend className="sr-only">{q.title}</legend>
                                {q.hint && <p className="text-sm text-muted-foreground">{q.hint}</p>}
                                {q.options.map((o) => {
                                    const werte = (antworten[q.id] as string[] | undefined) ?? [];
                                    return (
                                        <Checkbox
                                            key={o.value}
                                            label={o.label}
                                            checked={werte.includes(o.value)}
                                            onChange={() => setzen(werte.includes(o.value) ? werte.filter((w) => w !== o.value) : [...werte, o.value])}
                                        />
                                    );
                                })}
                            </fieldset>
                        )}
                        {q.type === 'text' && (
                            <div className="grid gap-1.5">
                                {q.hint && <p className="text-sm text-muted-foreground">{q.hint}</p>}
                                <Textarea aria-label={q.title} rows={4} maxLength={q.maxLength} value={(antworten[q.id] as string) ?? ''} onChange={(e) => setzen(e.target.value)} />
                            </div>
                        )}
                    </div>
                    {fehler && <FieldError id={fehlerId}>{tr('Diese Frage ist Pflicht. Bitte eine Antwort wählen oder eingeben.')}</FieldError>}
                    <div className="flex flex-wrap justify-between gap-2">
                        <Button variant="outline" disabled={schritt === 0} onClick={() => setSchritt(schritt - 1)}>
                            {tr('Zurück')}
                        </Button>
                        <div className="flex gap-2">
                            {!q.required && (
                                <Button variant="ghost" onClick={() => weiter(true)}>
                                    {tr('Überspringen')}
                                </Button>
                            )}
                            <Button onClick={() => weiter()}>{zurUebersicht || schritt === questions.length - 1 ? tr('Zur Übersicht') : tr('Weiter')}</Button>
                        </div>
                    </div>
                </>
            )}
        </section>
    );
}
