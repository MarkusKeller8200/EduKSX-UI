import { useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { CheckSymbol, CopySymbol } from './symbols';
import { useSidewaysScroll } from '../lib/sideways-scroll';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Codeblock» (Daten anzeigen, KONZEPT-BAUSTEINE 2.45): Code, Konsolenausgabe und Vergleiche mit Kopfzeile,
 * Zeilennummern und «Kopieren» – für API-Tester, Plugins und Skripte. Schrift JetBrains Mono, nicht übersetzt
 * (translate="no"), lange Zeilen scrollen im Block (nur dann mit Tab erreichbar, #501). Zeilennummern werden nicht mitkopiert.
 * Vergleich: Zeilen mit «+» (neu) und «−/-» (entfernt) farbig und mit Zeichen; «Kopieren» übernimmt den neuen Stand.
 * Konsole: dunkle Fläche in beiden Modi, Eingabezeilen mit «$».
 */

export type CodeVariant = 'code' | 'console' | 'diff';

export type DiffKind = 'add' | 'del' | null;

export function diffKind(line: string): DiffKind {
    if (line.startsWith('+')) return 'add';
    if (line.startsWith('-') || line.startsWith('−')) return 'del';
    return null;
}

/** Text, den «Kopieren» übernimmt: beim Vergleich ohne entfernte Zeilen und ohne Vorzeichen. */
export function copyText(code: string, variant: CodeVariant): string {
    if (variant !== 'diff') return code.replace(/\n$/, '');
    return code
        .replace(/\n$/, '')
        .split('\n')
        .filter((l) => diffKind(l) !== 'del')
        .map((l) => l.replace(/^[+ ]/, ''))
        .join('\n');
}

export function CodeBlock({
    code,
    title,
    language,
    variant = 'code',
    lineNumbers = false,
    className,
}: {
    code: string;
    title?: string;
    language?: string;
    variant?: CodeVariant;
    lineNumbers?: boolean;
    className?: string;
}) {
    useUiLanguage();
    const [copied, setCopied] = useState(false);
    const pre = useRef<HTMLPreElement>(null);
    const scrolls = useSidewaysScroll(pre);
    const lines = code.replace(/\n$/, '').split('\n');
    const consoleLike = variant === 'console';
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(copyText(code, variant));
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    };
    return (
        <figure data-edx="codeblock" data-slot="code-block" data-variant={variant} className={cn('overflow-hidden rounded-lg border border-border text-sm', consoleLike ? 'bg-console text-console-foreground' : 'bg-muted/40', className)}>
            <figcaption className={cn('flex items-center justify-between gap-2 border-b px-3 py-1.5 text-xs', consoleLike ? 'border-console-accent text-console-muted' : 'border-border bg-muted/60 text-muted-foreground')}>
                <span className="truncate" translate="no">
                    {title ?? language ?? (consoleLike ? tr('Konsole') : tr('Code'))}
                </span>
                <button
                    type="button"
                    onClick={() => void copy()}
                    className={cn('inline-flex min-h-7 items-center gap-1 rounded px-1.5 focus-visible:outline-2 focus-visible:outline-ring', consoleLike ? 'hover:bg-console-accent' : 'hover:bg-accent')}
                >
                    {copied ? <CheckSymbol className="size-3.5" /> : <CopySymbol className="size-3.5" />}
                    <span aria-live="polite">{copied ? tr('Kopiert') : tr('Kopieren')}</span>
                </button>
            </figcaption>
            <pre
                ref={pre}
                {...(scrolls ? { role: 'group', 'aria-label': tr('{0}, seitlich verschiebbar', title ?? language ?? (consoleLike ? tr('Konsole') : tr('Code'))), tabIndex: 0 } : {})}
                className="overflow-x-auto p-3 font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                translate="no"
            >
                <code>
                    {lines.map((line, i) => {
                        const kind = variant === 'diff' ? diffKind(line) : null;
                        const prompt = consoleLike && line.startsWith('$ ');
                        return (
                            <span
                                key={i}
                                data-diff={kind ?? undefined}
                                className={cn('block', kind === 'add' && 'bg-success-soft text-foreground', kind === 'del' && 'bg-destructive-soft text-destructive-foreground line-through decoration-1')}
                            >
                                {lineNumbers && (
                                    <span className={cn('mr-3 inline-block w-6 select-none text-right', consoleLike ? 'text-console-muted' : 'text-muted-foreground')} aria-hidden="true">
                                        {i + 1}
                                    </span>
                                )}
                                {kind && <span className="sr-only">{kind === 'add' ? tr('neu: ') : tr('entfernt: ')}</span>}
                                {prompt ? (
                                    <>
                                        <span className="select-none text-console-prompt">$ </span>
                                        {line.slice(2)}
                                    </>
                                ) : (
                                    line || ' '
                                )}
                            </span>
                        );
                    })}
                </code>
            </pre>
        </figure>
    );
}
