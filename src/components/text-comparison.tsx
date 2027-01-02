import { Fragment, useId, useMemo, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { DiffMark } from '../lib/diff-mark';
import { tr, useUiLanguage } from '../lib/i18n';
import { compareTexts, textParagraphs, type TextChange } from '../lib/text-diff';
import { ToggleGroup } from './toggle';

/*
 * Baustein «Textfassungen vergleichen» (KONZEPT-BAUSTEINE 2.105, #499): zwei Fassungen Absatz für Absatz, ohne Bezug zu KI.
 * - Neu, gestrichen und geändert stehen als Wort am Absatz, dazu Balken und Strich; Farbe nur zusätzlich.
 * - Die Änderungen rechnet der Baustein selbst oder er nimmt fertige vom Server (`changes`). Der Text wird nie als HTML eingesetzt.
 * - Fussnoten, Tabellen und Anker kennt nur das Modul: `renderParagraph` zeichnet einen Absatz selbst.
 */

export type TextComparisonView = 'all' | 'changes';

export type TextComparisonProps = {
    /** Überschrift, z. B. «Fassung vom 01.08.2026 gegenüber 01.08.2025» */
    title: string;
    /** Neue Fassung: Text oder fertige Absätze. Mit `changes` müssen die Absätze gleich gezählt sein wie auf dem Server. */
    after: string | string[];
    /** Alte Fassung; nicht nötig mit `changes` */
    before?: string | string[];
    /** Fertig berechnete Änderungen vom Server; ersetzt den Vergleich im Browser */
    changes?: TextChange[];
    /** Überschrift in einem Absatz erkennen; Vorgabe: Zeilen mit «#» wie in Markdown. `null`: keine Überschrift */
    headingOf?: (paragraph: string) => string | null;
    /** Absatz selbst zeichnen, z. B. mit Fussnoten; gilt nicht für Absätze mit einzelnen geänderten Wörtern */
    renderParagraph?: (paragraph: string) => ReactNode;
    defaultView?: TextComparisonView;
    /** Ebene der Überschrift */
    level?: 2 | 3 | 4;
    className?: string;
};

const MARKDOWN_HEADING = /^#{1,6} +(\S.*)$/;
const markdownHeading = (p: string) => (p.includes('\n') ? null : (MARKDOWN_HEADING.exec(p.trim())?.[1] ?? null));

const ART = {
    neu: { box: 'border-l-success bg-success-soft/40', label: () => tr('Neu') },
    weg: { box: 'border-l-destructive border-dashed bg-destructive-soft/40', label: () => tr('Gestrichen') },
    anders: { box: 'border-l-info', label: () => tr('Geändert') },
};

function Markiert({ art, children }: { art: keyof typeof ART; children: ReactNode }) {
    return (
        <div data-change={art} className={cn('grid gap-1 border-l-4 py-1 pl-3', ART[art].box)}>
            <p className="text-xs font-semibold text-foreground">{ART[art].label()}</p>
            {children}
        </div>
    );
}

export function TextComparison({ title, after, before, changes, headingOf = markdownHeading, renderParagraph, defaultView = 'all', level = 3, className }: TextComparisonProps) {
    useUiLanguage();
    const id = useId();
    const [view, setView] = useState(defaultView);
    const paragraphs = useMemo(() => (Array.isArray(after) ? after : textParagraphs(after)), [after]);
    const list = useMemo(() => changes ?? (before === undefined ? [] : compareTexts(before, paragraphs)), [changes, before, paragraphs]);
    const H = `h${level}` as 'h3';
    const Stelle = `h${level + 1}` as 'h4';

    const { gone, marked, count } = useMemo(() => {
        const gone = new Map<number, string[]>();
        const marked = new Map<number, Exclude<TextChange, { op: '-' }>>();
        const count = { neu: 0, weg: 0, anders: 0 };
        for (const c of list) {
            if (c.op === '-') {
                const vor = Math.min(Math.max(c.vor, 0), paragraphs.length);
                gone.set(vor, [...(gone.get(vor) ?? []), c.text]);
                count.weg++;
            } else {
                marked.set(c.i, c);
                count[c.op === '+' ? 'neu' : 'anders']++;
            }
        }
        return { gone, marked, count };
    }, [list, paragraphs.length]);

    const absatz = (text: string) => {
        const heading = headingOf(text);
        if (heading !== null) return <Stelle className="font-semibold">{heading}</Stelle>;
        return renderParagraph ? renderParagraph(text) : <p className="break-words whitespace-pre-wrap">{text}</p>;
    };
    const rows: ReactNode[] = [];
    let heading: number | null = null;
    let shown: number | null = null;
    // «Nur Änderungen»: Die Überschrift der Stelle steht einmal vor ihrer ersten Änderung
    const stelle = (key: number | string) => {
        if (view !== 'changes' || heading === null || heading === shown) return;
        shown = heading;
        rows.push(
            <Stelle key={`h${key}`} className="mt-2 font-semibold text-muted-foreground">
                {headingOf(paragraphs[heading])}
            </Stelle>,
        );
    };
    for (let i = 0; i <= paragraphs.length; i++) {
        gone.get(i)?.forEach((text, n) => {
            stelle(`${i}-${n}`);
            rows.push(
                <Markiert key={`-${i}-${n}`} art="weg">
                    <del className="block decoration-destructive">{absatz(text)}</del>
                </Markiert>,
            );
        });
        if (i === paragraphs.length) break;
        const c = marked.get(i);
        const own = headingOf(paragraphs[i]);
        if (own !== null) {
            heading = i;
            // Eine geänderte Überschrift zeigt sich selbst
            if (c) shown = i;
        }
        if (c) {
            stelle(i);
            rows.push(
                <Markiert key={i} art={c.op === '+' ? 'neu' : 'anders'}>
                    {c.op === '+' ? (
                        absatz(paragraphs[i])
                    ) : (
                        <p className={cn('break-words', own !== null && 'font-semibold')}>
                            {c.teile.map(([op, text], n) => (
                                <Fragment key={n}>
                                    {n > 0 && ' '}
                                    {op === '=' ? text : <DiffMark kind={op === '+' ? 'neu' : 'weg'}>{text}</DiffMark>}
                                </Fragment>
                            ))}
                        </p>
                    )}
                </Markiert>,
            );
        } else if (view === 'all')
            rows.push(
                <div key={i} className="pl-4">
                    {absatz(paragraphs[i])}
                </div>,
            );
    }
    const none = list.length === 0;
    return (
        <section data-edx="textvergleich" data-slot="text-comparison" aria-labelledby={id} className={cn('rounded-lg border border-border bg-card', className)}>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3">
                <div className="mr-auto grid min-w-0 gap-0.5">
                    <H id={id} className="text-base font-semibold break-words">
                        {title}
                    </H>
                    <p className="text-sm text-muted-foreground">{none ? tr('Keine Unterschiede.') : tr('{0} neu, {1} gestrichen, {2} geändert', count.neu, count.weg, count.anders)}</p>
                </div>
                {!none && (
                    <ToggleGroup
                        label={tr('Absätze anzeigen')}
                        value={view}
                        onChange={setView}
                        options={[
                            { value: 'all', label: tr('Ganzer Text') },
                            { value: 'changes', label: tr('Nur Änderungen') },
                        ]}
                    />
                )}
            </header>
            {rows.length > 0 && <div className="grid grid-cols-1 gap-3 p-4 text-sm leading-relaxed">{rows}</div>}
        </section>
    );
}
