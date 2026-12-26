import { useId, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Button } from './button';
import { ToggleGroup } from './toggle';
import { ChevronDownSymbol, ErrorSymbol, FileSymbol, SearchSymbol, SparklesSymbol, SpinnerSymbol, SuccessSymbol, ClockSymbol, WrenchSymbol } from './symbols';
import { texts, tr, tx, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «KI-Nachvollziehbarkeit» (KI, KONZEPT-BAUSTEINE 2.58, #155):
 * - `SourceList` und `Citation`: Quellen nummeriert unter der Antwort, im Text als hochgestellte Nummer [1], die zur
 *   Quelle springt. Jede Aussage mit Quelle; fehlt eine Quelle, sagt die Antwort das.
 * - `AiTrace`: Ablauf (Trace) als aufklappbare Liste: Schritte (Überlegen, Suchen, Werkzeug, Antwort) mit Status als
 *   Symbol **und** Text, Dauer und bei Werkzeugaufrufen Eingabe und Ergebnis. Standard zugeklappt.
 * - `AiDiff` und `diffWords`: Änderungen der KI vergleichen (Wörter oder Zeilen), eingefügt/entfernt als Farbe, Strich
 *   und Text für Bildschirmleser; «Übernehmen» und «Verwerfen» (Freigabe nach KONZEPT-BAUSTEINE 2.59).
 */

/* ---------------- Quellen ---------------- */

export type AiSource = { id: string; title: string; href?: string; excerpt?: string; /** z. B. «Glossar», «Dokument», «Web» */ kind?: string; date?: string };

export type SourceListProps = { sources: AiSource[]; /** Präfix der Anker, damit mehrere Antworten auf einer Seite stehen können */ idPrefix: string; className?: string };

export function SourceList({ sources, idPrefix, className }: SourceListProps) {
    useUiLanguage();
    if (!sources.length)
        return (
            <p data-edx="ki-nachvollziehbarkeit" data-slot="source-list" className={cn('text-xs text-muted-foreground', className)}>
                {tr('Ohne Quelle: Die Antwort stützt sich auf kein Dokument. Bitte selbst prüfen.')}
            </p>
        );
    return (
        <section data-edx="ki-nachvollziehbarkeit" data-slot="source-list" aria-label={tr('Quellen')} className={cn('rounded-lg border border-border bg-muted/40 p-3', className)}>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tr('Quellen')}</h4>
            <ol className="grid gap-2 text-sm">
                {sources.map((s, i) => (
                    <li key={s.id} id={`${idPrefix}-${i + 1}`} tabIndex={-1} className="flex gap-2 rounded focus:outline-2 focus:outline-ring">
                        <span className="grid size-5 shrink-0 place-items-center rounded bg-secondary text-2xs font-semibold tabular-nums text-secondary-foreground">{i + 1}</span>
                        <span className="min-w-0">
                            {s.href ? (
                                <a href={s.href} className="font-medium text-link underline-offset-4 hover:underline">
                                    {s.title}
                                </a>
                            ) : (
                                <span className="font-medium">{s.title}</span>
                            )}
                            {(s.kind || s.date) && (
                                <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                    <FileSymbol className="size-3" />
                                    {[s.kind, s.date].filter(Boolean).join(' · ')}
                                </span>
                            )}
                            {s.excerpt && <span className="mt-0.5 block border-l-2 border-border pl-2 text-xs text-muted-foreground">«{s.excerpt}»</span>}
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

/** Verweis im Text: [n] springt zur Quelle n (Fokus auf den Eintrag). */
export function Citation({ n, idPrefix, title }: { n: number; idPrefix: string; title?: string }) {
    useUiLanguage();
    return (
        <sup data-edx="ki-nachvollziehbarkeit">
            <a
                href={`#${idPrefix}-${n}`}
                aria-label={tr('Quelle {0}{1}', n, title ? `: ${title}` : '')}
                title={title}
                onClick={(e) => {
                    const ziel = document.getElementById(`${idPrefix}-${n}`);
                    if (ziel) {
                        e.preventDefault();
                        ziel.focus();
                        ziel.scrollIntoView?.({ block: 'nearest' });
                    }
                }}
                className="ml-0.5 rounded px-0.5 text-2xs font-semibold text-link no-underline hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
                [{n}]
            </a>
        </sup>
    );
}

/* ---------------- Ablauf (Trace) ---------------- */

export type AiTraceStep = {
    id: string;
    kind: 'ueberlegen' | 'suchen' | 'werkzeug' | 'antwort';
    title: string;
    status: 'ok' | 'laeuft' | 'fehler' | 'wartet';
    detail?: ReactNode;
    /** Werkzeugaufruf: Eingabe und Ergebnis als Text (JSON o. Ä.) */
    input?: string;
    output?: string;
    durationMs?: number;
};

const ART: Record<AiTraceStep['kind'], { label: string; icon: ReactNode }> = texts({
    ueberlegen: { label: 'Überlegen', icon: <SparklesSymbol className="size-3.5" /> },
    suchen: { label: 'Suchen', icon: <SearchSymbol className="size-3.5" /> },
    werkzeug: { label: 'Werkzeug', icon: <WrenchSymbol className="size-3.5" /> },
    antwort: { label: 'Antwort', icon: <SparklesSymbol className="size-3.5" /> },
});
const STATUS: Record<AiTraceStep['status'], { label: string; icon: ReactNode; cls: string }> = texts({
    ok: { label: 'erledigt', icon: <SuccessSymbol className="size-4" />, cls: 'text-success' },
    laeuft: { label: 'läuft', icon: <SpinnerSymbol className="size-4 animate-spin motion-reduce:animate-none" />, cls: 'text-primary-mark' },
    fehler: { label: 'Fehler', icon: <ErrorSymbol className="size-4" />, cls: 'text-destructive-foreground' },
    wartet: { label: 'wartet', icon: <ClockSymbol className="size-4" />, cls: 'text-muted-foreground' },
});

const sekunden = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);

export function AiTrace({ steps, defaultOpen = false, className }: { steps: AiTraceStep[]; defaultOpen?: boolean; className?: string }) {
    useUiLanguage();
    const [offen, setOffen] = useState(defaultOpen);
    const id = useId();
    const total = steps.reduce((s, x) => s + (x.durationMs ?? 0), 0);
    const fehler = steps.filter((s) => s.status === 'fehler').length;
    return (
        <div data-edx="ki-nachvollziehbarkeit" data-slot="ai-trace" className={cn('rounded-lg border border-border bg-card', className)}>
            <button type="button" aria-expanded={offen} aria-controls={id} onClick={() => setOffen(!offen)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                <ChevronDownSymbol className={cn('size-4 transition-transform motion-reduce:transition-none', !offen && '-rotate-90')} />
                <span className="font-medium">{tr('Ablauf anzeigen')}</span>
                <span className="text-xs text-muted-foreground">
                    {steps.length} {tr('Schritte')}{total ? ` · ${sekunden(total)}` : ''}
                    {fehler ? tr(' · {0} Fehler', fehler) : ''}
                </span>
            </button>
            {offen && (
                <ol id={id} className="grid gap-0 border-t border-border px-3 py-2">
                    {steps.map((s, i) => (
                        <li key={s.id} className="relative grid grid-cols-[1.25rem_1fr] gap-x-2 pb-3 last:pb-0">
                            {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-5 bottom-0 left-2 w-px bg-border" />}
                            <span className={cn('relative mt-0.5 bg-card', STATUS[s.status].cls)} aria-hidden="true">
                                {STATUS[s.status].icon}
                            </span>
                            <div className="min-w-0 text-sm">
                                <p className="flex flex-wrap items-center gap-x-2">
                                    <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 text-2xs text-muted-foreground">
                                        {ART[s.kind].icon}
                                        {ART[s.kind].label}
                                    </span>
                                    <span className="font-medium">{s.title}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {STATUS[s.status].label}
                                        {s.durationMs !== undefined ? ` · ${sekunden(s.durationMs)}` : ''}
                                    </span>
                                </p>
                                {s.detail && <div className="mt-1 text-xs text-muted-foreground">{s.detail}</div>}
                                {(s.input || s.output) && (
                                    <dl className="mt-1.5 grid gap-1 text-xs">
                                        {s.input && (
                                            <div>
                                                <dt className="text-muted-foreground">{tr('Eingabe')}</dt>
                                                <dd>
                                                    <pre className="max-h-32 overflow-auto rounded bg-muted p-2 font-mono text-2xs whitespace-pre-wrap">{s.input}</pre>
                                                </dd>
                                            </div>
                                        )}
                                        {s.output && (
                                            <div>
                                                <dt className="text-muted-foreground">{tr('Ergebnis')}</dt>
                                                <dd>
                                                    <pre className="max-h-32 overflow-auto rounded bg-muted p-2 font-mono text-2xs whitespace-pre-wrap">{s.output}</pre>
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                )}
                            </div>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}

/* ---------------- Änderungen vergleichen ---------------- */

export type DiffPart = { kind: 'gleich' | 'neu' | 'weg'; text: string };

/** Unterschied zweier Texte nach Wörtern (`woerter`) oder Zeilen (`zeilen`), kleinste Änderung (LCS). */
export function diffWords(before: string, after: string, mode: 'woerter' | 'zeilen' = 'woerter'): DiffPart[] {
    const teile = (s: string) => (mode === 'zeilen' ? s.split(/(?<=\n)/) : s.split(/(\s+)/).filter((x) => x !== ''));
    const a = teile(before);
    const b = teile(after);
    const m = a.length;
    const n = b.length;
    const L: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out: DiffPart[] = [];
    const add = (kind: DiffPart['kind'], text: string) => {
        const last = out[out.length - 1];
        if (last && last.kind === kind) last.text += text;
        else out.push({ kind, text });
    };
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (a[i] === b[j]) {
            add('gleich', a[i]);
            i++;
            j++;
        } else if (L[i + 1][j] >= L[i][j + 1]) add('weg', a[i++]);
        else add('neu', b[j++]);
    }
    while (i < m) add('weg', a[i++]);
    while (j < n) add('neu', b[j++]);
    return out;
}

export type AiDiffProps = {
    before: string;
    after: string;
    /** Überschrift, z. B. «Vorschlag der KI für den Elternbrief» */
    title: ReactNode;
    onAccept?: () => void;
    onReject?: () => void;
    className?: string;
};

export function AiDiff({ before, after, title, onAccept, onReject, className }: AiDiffProps) {
    useUiLanguage();
    const [mode, setMode] = useState<'woerter' | 'zeilen'>('woerter');
    const [ansicht, setAnsicht] = useState<'markiert' | 'nebeneinander'>('markiert');
    const teile = diffWords(before, after, mode);
    const neu = teile.filter((t) => t.kind === 'neu').length;
    const weg = teile.filter((t) => t.kind === 'weg').length;
    const stueck = (t: DiffPart, k: number) =>
        t.kind === 'gleich' ? (
            <span key={k}>{t.text}</span>
        ) : t.kind === 'neu' ? (
            <ins key={k} className="mx-px rounded-sm px-0.5 bg-success-soft text-foreground underline decoration-success decoration-2 underline-offset-2">
                <span className="sr-only">{tr('[eingefügt:')} </span>
                {t.text}
                <span className="sr-only">]</span>
            </ins>
        ) : (
            <del key={k} className="mx-px rounded-sm px-0.5 bg-destructive-soft text-foreground line-through decoration-destructive decoration-2">
                <span className="sr-only">{tr('[entfernt:')} </span>
                {t.text}
                <span className="sr-only">]</span>
            </del>
        );
    return (
        <section data-edx="ki-nachvollziehbarkeit" data-slot="ai-diff" className={cn('rounded-lg border border-border bg-card', className)} aria-label={typeof title === 'string' ? title : tr('Änderungen der KI')}>
            <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
                <SparklesSymbol className="size-4 text-primary-mark" />
                <h4 className="mr-auto text-sm font-semibold">{title}</h4>
                <span className="text-xs text-muted-foreground">
                    {neu} {tx('eingefügt, {0} entfernt', weg)}
                </span>
                <ToggleGroup
                    label={tr('Vergleichen nach')}
                    value={mode}
                    onChange={setMode}
                    options={[
                        { value: 'woerter', label: tr('Wörter') },
                        { value: 'zeilen', label: tr('Zeilen') },
                    ]}
                />
                <ToggleGroup
                    label={tr('Darstellung')}
                    value={ansicht}
                    onChange={setAnsicht}
                    options={[
                        { value: 'markiert', label: tr('Markiert') },
                        { value: 'nebeneinander', label: tr('Nebeneinander') },
                    ]}
                />
            </header>
            {ansicht === 'markiert' ? (
                <div className="p-3 text-sm leading-relaxed whitespace-pre-wrap">{teile.map(stueck)}</div>
            ) : (
                <div className="grid gap-px bg-border md:grid-cols-2">
                    <div className="bg-card p-3 text-sm leading-relaxed whitespace-pre-wrap">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">{tr('Vorher')}</p>
                        {teile.filter((t) => t.kind !== 'neu').map(stueck)}
                    </div>
                    <div className="bg-card p-3 text-sm leading-relaxed whitespace-pre-wrap">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">{tr('Nachher (Vorschlag)')}</p>
                        {teile.filter((t) => t.kind !== 'weg').map(stueck)}
                    </div>
                </div>
            )}
            {(onAccept || onReject) && (
                <footer className="flex flex-wrap justify-end gap-2 border-t border-border px-3 py-2">
                    {onReject && (
                        <Button variant="outline" size="sm" onClick={onReject}>
                            {tr('Verwerfen')}
                        </Button>
                    )}
                    {onAccept && (
                        <Button size="sm" onClick={onAccept}>
                            {tr('Übernehmen')}
                        </Button>
                    )}
                </footer>
            )}
        </section>
    );
}
