import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Markdown» (Daten anzeigen, KONZEPT-BAUSTEINE 2.68, #187, DS32). Aus dem INTRANET übernommen.
 * Markdown **sicher** anzeigen, ohne HTML: Überschriften (#, ##, ###), Absätze, Listen (-, *, 1.), Zitate (>),
 * **fett**, *kursiv*, `Code`, Links [Text](https://…) und nackte https-Links. Alles andere bleibt Text.
 * - Kein `dangerouslySetInnerHTML`: HTML im Text erscheint als Text (Schutz vor Skripten aus Daten, KI-Antworten,
 *   Changelogs). Links nur `https:` und `mailto:`, extern mit `rel="noopener noreferrer"` und Hinweis für Bildschirmleser.
 * - Überschriften beginnen ab `headingOffset` (Vorgabe 2: «#» wird h2), damit die Seitengliederung stimmt.
 * - Für Begriffe aus dem Glossar kann `renderText` den Text ersetzen (z. B. `TermText`).
 */

export type MarkdownProps = {
    source: string;
    /** «#» wird zu h(1 + headingOffset − 1); Vorgabe 2 → «#» = h2 */
    headingOffset?: number;
    /** Text-Stücke umwandeln, z. B. (t) => <TermText text={t} /> */
    renderText?: (text: string) => ReactNode;
    className?: string;
};

const SICHER = /^(https:\/\/|mailto:)/i;

function inline(text: string, renderText?: (t: string) => ReactNode, key = 'i'): ReactNode[] {
    const out: ReactNode[] = [];
    // Reihenfolge: Code, Link, nackter Link, fett, kursiv
    const re = /(`[^`]+`)|\[([^\]]+)\]\(([^)\s]+)\)|(https:\/\/[^\s<>()]+[^\s<>().,;:!?])|\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_/g;
    let last = 0;
    let m: RegExpExecArray | null;
    let n = 0;
    const text_ = (t: string) => (renderText ? renderText(t) : t);
    while ((m = re.exec(text))) {
        if (m.index > last) out.push(<span key={`${key}-t${n++}`}>{text_(text.slice(last, m.index))}</span>);
        const k = `${key}-${n++}`;
        if (m[1]) out.push(<code key={k} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{m[1].slice(1, -1)}</code>);
        else if (m[2] !== undefined) {
            const href = m[3];
            out.push(
                SICHER.test(href) ? (
                    <a key={k} href={href} target={href.startsWith('https') ? '_blank' : undefined} rel="noopener noreferrer" className="text-link underline underline-offset-4 hover:decoration-2">
                        {m[2]}
                        {href.startsWith('https') && <span className="sr-only"> {tr('(öffnet in neuem Tab)')}</span>}
                    </a>
                ) : (
                    <span key={k}>{m[2]}</span>
                ),
            );
        } else if (m[4])
            out.push(
                <a key={k} href={m[4]} target="_blank" rel="noopener noreferrer" className="break-all text-link underline underline-offset-4 hover:decoration-2">
                    {m[4]}
                    <span className="sr-only"> {tr('(öffnet in neuem Tab)')}</span>
                </a>,
            );
        else if (m[5]) out.push(<strong key={k}>{inline(m[5], renderText, k)}</strong>);
        else out.push(<em key={k}>{inline(m[6] ?? m[7], renderText, k)}</em>);
        last = re.lastIndex;
    }
    if (last < text.length) out.push(<span key={`${key}-t${n++}`}>{text_(text.slice(last))}</span>);
    return out;
}

export function Markdown({ source, headingOffset = 2, renderText, className }: MarkdownProps) {
    useUiLanguage();
    const zeilen = source.replace(/\r\n?/g, '\n').split('\n');
    const bloecke: ReactNode[] = [];
    let i = 0;
    let b = 0;
    while (i < zeilen.length) {
        const z = zeilen[i];
        if (!z.trim()) {
            i++;
            continue;
        }
        const h = /^(#{1,3})\s+(.*)$/.exec(z);
        if (h) {
            const level = Math.min(6, h[1].length + headingOffset - 1);
            const Tag = `h${level}` as 'h2';
            bloecke.push(
                <Tag key={b++} className={cn('font-semibold', level <= 2 ? 'text-lg' : 'text-base')}>
                    {inline(h[2], renderText, `h${b}`)}
                </Tag>,
            );
            i++;
            continue;
        }
        if (/^\s*([-*]|\d+\.)\s+/.test(z)) {
            const geordnet = /^\s*\d+\./.test(z);
            const items: string[] = [];
            while (i < zeilen.length && /^\s*([-*]|\d+\.)\s+/.test(zeilen[i])) items.push(zeilen[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
            const L = geordnet ? 'ol' : 'ul';
            bloecke.push(
                <L key={b++} className={cn('space-y-1 pl-5', geordnet ? 'list-decimal' : 'list-disc')}>
                    {items.map((t, j) => (
                        <li key={j}>{inline(t, renderText, `l${b}-${j}`)}</li>
                    ))}
                </L>,
            );
            continue;
        }
        if (/^>\s?/.test(z)) {
            const teile: string[] = [];
            while (i < zeilen.length && /^>\s?/.test(zeilen[i])) teile.push(zeilen[i++].replace(/^>\s?/, ''));
            bloecke.push(
                <blockquote key={b++} className="border-l-4 border-border pl-3 text-muted-foreground">
                    {inline(teile.join(' '), renderText, `q${b}`)}
                </blockquote>,
            );
            continue;
        }
        const absatz: string[] = [];
        while (i < zeilen.length && zeilen[i].trim() && !/^(#{1,3}\s|>|\s*([-*]|\d+\.)\s)/.test(zeilen[i])) absatz.push(zeilen[i++].trim());
        bloecke.push(<p key={b++}>{inline(absatz.join(' '), renderText, `p${b}`)}</p>);
    }
    return (
        <div data-edx="markdown" data-slot="markdown" className={cn('max-w-prose space-y-3 text-sm leading-relaxed', className)}>
            {bloecke}
        </div>
    );
}
