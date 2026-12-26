import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { IconButton } from './button';
import { InfoSymbol, SuccessSymbol, WarningSymbol, WifiOffSymbol, XSymbol } from './symbols';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Banner» (Rückmeldung, KONZEPT-BAUSTEINE 2.12): Hinweis über die ganze Breite oben auf der Seite, z. B.
 * Wartung, Prototyp, neue Version. Immer mit Symbol und Text, nie nur Farbe. Höchstens ein Banner je Seite.
 */

export type BannerVariant = 'info' | 'warning' | 'success' | 'offline';

const VARIANTS: Record<BannerVariant, { box: string; icon: string; Symbol: typeof InfoSymbol; label: string }> = texts({
    info: { box: 'border-info bg-info-soft', icon: 'text-info', Symbol: InfoSymbol, label: 'Hinweis' },
    warning: { box: 'border-warning bg-warning-soft', icon: 'text-warning', Symbol: WarningSymbol, label: 'Warnung' },
    success: { box: 'border-success bg-success-soft', icon: 'text-success', Symbol: SuccessSymbol, label: 'Erfolg' },
    offline: { box: 'border-border bg-muted', icon: 'text-foreground', Symbol: WifiOffSymbol, label: 'Offline' },
});

export const BANNER_LABELS: Record<BannerVariant, string> = texts({ info: 'Hinweis', warning: 'Warnung', success: 'Erfolg', offline: 'Offline' });

export type BannerProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
    variant?: BannerVariant;
    /** Fett vor dem Text, z. B. «Wartung» */
    title?: ReactNode;
    /** Knopf oder Link, z. B. «Neuerungen ansehen» */
    action?: ReactNode;
    /** Mit `onDismiss` erscheint «Banner schliessen»; das Modul merkt sich das Schliessen selbst */
    onDismiss?: () => void;
    dismissLabel?: string;
};

/** Banner über die ganze Breite (`role="region"` mit Namen, damit es in der Seitenübersicht erscheint). */
export function Banner({ variant = 'info', title, action, onDismiss, dismissLabel = tr('Banner schliessen'), className, children, ...rest }: BannerProps) {
    useUiLanguage();
    const v = VARIANTS[variant];
    return (
        <div
            data-edx="banner"
            data-slot="banner"
            data-variant={variant}
            data-offline={variant === 'offline' || undefined}
            role="region"
            aria-label={rest['aria-label'] ?? v.label}
            className={cn('flex w-full flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 text-sm text-foreground', v.box, className)}
            {...rest}
        >
            <v.Symbol className={cn('size-5 shrink-0', v.icon)} />
            <p className="min-w-0 flex-1 basis-48 leading-normal">
                <span className="sr-only">{v.label}: </span>
                {title && <strong className="font-semibold">{title} </strong>}
                {children}
            </p>
            {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
            {onDismiss && <IconButton label={dismissLabel} icon={<XSymbol />} size="icon-sm" onClick={onDismiss} />}
        </div>
    );
}
