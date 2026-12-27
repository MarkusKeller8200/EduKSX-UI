import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Textaktion» (KONZEPT-BAUSTEINE 2.1a, #443): ergänzt Fehlendes direkt neben der Angabe («Zuweisen», «Ergänzen»).
 * Unterstrichen ist nur der Text, das Klickziel ist mindestens 32 px hoch.
 */

/** Klassen der Textaktion, auch für Links und den Link-Baustein eines Routers: `<Link className={textButtonClasses()}>`. */
export function textButtonClasses(className?: string): string {
    return cn(
        'inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-sm text-left text-sm font-medium text-link underline underline-offset-4 hover:decoration-2',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
        '[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
        className,
    );
}

export type TextButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    /** Symbol vor dem Text (16 px) */
    icon?: ReactNode;
};

export function TextButton({ icon, className, children, type = 'button', ...rest }: TextButtonProps) {
    return (
        <button data-edx="button" data-slot="text-button" type={type} className={textButtonClasses(className)} {...rest}>
            {icon && (
                <span aria-hidden="true" className="contents">
                    {icon}
                </span>
            )}
            {children}
        </button>
    );
}
