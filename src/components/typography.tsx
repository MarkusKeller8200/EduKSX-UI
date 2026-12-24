import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Typografie» (Daten anzeigen, KONZEPT-BAUSTEINE 2.36): einheitliche Überschriften, Absätze, Listen, Zitate,
 * Code im Text, Tasten und Trennlinien – Grundlage für Mitteilungen und Handbuch. Grössen und Rollen aus den Tokens
 * (KONZEPT-TOKENS §2, T1/T2). Überschriften folgen der Gliederung der Seite (keine Ebene überspringen), die Grösse
 * folgt der Ebene. `Prose` setzt die Regeln für Fliesstext aus Markdown, ohne jedes Element einzeln zu wrappen.
 */

type Level = 1 | 2 | 3 | 4;

const HEADING: Record<Level, string> = {
    1: 'text-3xl font-bold tracking-tight',
    2: 'text-2xl font-semibold tracking-tight',
    3: 'text-xl font-semibold',
    4: 'text-base font-semibold',
};

export function Heading({ level = 2, className, ...rest }: HTMLAttributes<HTMLHeadingElement> & { level?: Level }) {
    const Tag = `h${level}` as 'h1';
    return <Tag data-edx="text" data-slot="heading" className={cn('text-foreground text-balance', HEADING[level], className)} {...rest} />;
}

/** Einleitung unter dem Titel: grösser und gedämpft. */
export function Lead({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
    return <p data-edx="text" data-slot="lead" className={cn('text-lg text-muted-foreground text-pretty', className)} {...rest} />;
}

export function Text({ className, size = 'default', muted, ...rest }: HTMLAttributes<HTMLParagraphElement> & { size?: 'default' | 'small'; muted?: boolean }) {
    return <p data-edx="text" data-slot="text" className={cn(size === 'small' ? 'text-sm' : 'text-base', muted && 'text-muted-foreground', 'leading-relaxed', className)} {...rest} />;
}

export function Blockquote({ className, cite, children, ...rest }: HTMLAttributes<HTMLQuoteElement> & { cite?: ReactNode }) {
    return (
        <figure data-edx="text" data-slot="blockquote" className={cn('grid gap-1', className)}>
            <blockquote className="border-l-4 border-border pl-4 italic text-foreground" {...rest}>
                {children}
            </blockquote>
            {cite && <figcaption className="pl-5 text-sm text-muted-foreground">– {cite}</figcaption>}
        </figure>
    );
}

/** Code im Text: Dateinamen, Befehle, Werte. Wird nicht übersetzt. */
export function InlineCode({ className, ...rest }: HTMLAttributes<HTMLElement>) {
    return <code data-edx="text" data-slot="inline-code" translate="no" className={cn('rounded bg-muted px-1.5 py-0.5 font-mono text-[0.875em]', className)} {...rest} />;
}

/** Taste, z. B. <Kbd>Ctrl</Kbd>. */
export function Kbd({ className, ...rest }: HTMLAttributes<HTMLElement>) {
    return (
        <kbd
            data-edx="text"
            data-slot="kbd"
            className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded border border-b-2 border-border bg-muted px-1 font-mono text-2xs font-medium text-muted-foreground', className)}
            {...rest}
        />
    );
}

/** Tastenkürzel «Ctrl + K»; auf dem Mac ⌘ statt Ctrl über die Aufrufstelle. */
export function KbdGroup({ keys, className }: { keys: string[]; className?: string }) {
    return (
        <span data-edx="text" data-slot="kbd-group" className={cn('inline-flex items-center gap-1', className)}>
            {keys.map((k, i) => (
                <span key={`${k}-${i}`} className="inline-flex items-center gap-1">
                    {i > 0 && <span className="text-xs text-muted-foreground" aria-hidden="true">+</span>}
                    <Kbd>{k}</Kbd>
                </span>
            ))}
        </span>
    );
}

/** Trennlinie; `decorative` blendet sie für Bildschirmleser aus. */
export function Separator({ orientation = 'horizontal', decorative = true, className }: { orientation?: 'horizontal' | 'vertical'; decorative?: boolean; className?: string }) {
    return (
        <div
            data-edx="text"
            data-slot="separator"
            role={decorative ? 'none' : 'separator'}
            aria-orientation={decorative || orientation === 'horizontal' ? undefined : orientation}
            className={cn('shrink-0 bg-border', orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px self-stretch', className)}
        />
    );
}

/** Fliesstext (z. B. aus Markdown): Abstände, Listen, Links, Zitate und Code nach den Regeln oben. */
export function Prose({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            data-edx="text"
            data-slot="prose"
            className={cn(
                'max-w-[70ch] text-base leading-relaxed text-foreground',
                '[&>*+*]:mt-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h4]:font-semibold',
                '[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li+li]:mt-1 [&_li::marker]:text-muted-foreground',
                '[&_a]:text-link [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic',
                '[&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_hr]:border-border [&_small]:text-sm [&_small]:text-muted-foreground',
                className,
            )}
            {...rest}
        />
    );
}
