import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Badge, ValueBadge, type BadgeProps, type BadgeVariant } from './badge';
import { CircleDashedSymbol, CircleDotSymbol, CircleSymbol, ClockSymbol, ErrorSymbol, SuccessSymbol } from './symbols';
import { texts, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Bearbeitungsstand» (KONZEPT-BAUSTEINE 2.39a, GUIDELINE §2.1, #453): Farbe und Symbol gibt die Bedeutung vor, in jedem
 * Modul gleich. Den Text bestimmt das Modul. Fachliche Stände ausserhalb der Reihe werden der passenden Bedeutung
 * zugeordnet und erhalten ein eigenes Symbol, z. B. «Mit Rückfrage» = `active` mit Fragezeichen.
 */

/** Bedeutung: offen (grau), geplant (gestrichelt), in Arbeit (blau), erledigt (grün), Frist naht (orange), überfällig (rot) */
export type WorkStatus = 'open' | 'planned' | 'active' | 'done' | 'due' | 'overdue';

export const WORK_STATUS_LABELS: Record<WorkStatus, string> = texts({ open: 'Offen', planned: 'Geplant', active: 'In Arbeit', done: 'Erledigt', due: 'Frist naht', overdue: 'Überfällig' });

const STAND: Record<WorkStatus, { variant: BadgeVariant; symbol: ReactNode; className?: string }> = {
    open: { variant: 'secondary', symbol: <CircleSymbol /> },
    planned: { variant: 'outline', symbol: <CircleDashedSymbol />, className: 'border-dashed border-muted-foreground!' },
    active: { variant: 'info', symbol: <CircleDotSymbol /> },
    done: { variant: 'success', symbol: <SuccessSymbol /> },
    due: { variant: 'warning', symbol: <ClockSymbol /> },
    overdue: { variant: 'destructive', symbol: <ErrorSymbol /> },
};

export type StatusBadgeProps = Omit<BadgeProps, 'variant' | 'colored' | 'children'> & {
    status: WorkStatus;
    /** Text des Moduls, z. B. «Bestätigt»; Vorgabe der Name der Bedeutung */
    children?: ReactNode;
    /** eigenes Symbol für einen fachlichen Stand; die Farbe bleibt die der Bedeutung */
    icon?: ReactNode;
};

export function StatusBadge({ status, children, icon, className, ...rest }: StatusBadgeProps) {
    useUiLanguage();
    const s = STAND[status] ?? STAND.open;
    const inhalt = (
        <>
            <span aria-hidden="true" className="contents">
                {icon ?? s.symbol}
            </span>
            {children ?? WORK_STATUS_LABELS[status]}
        </>
    );
    // Grau in jedem Theme; `secondary` nimmt die Farbe des Themes an
    if (s.variant === 'secondary')
        return (
            <ValueBadge {...rest} color="slate" data-work-status={status} className={className}>
                {inhalt}
            </ValueBadge>
        );
    return (
        <Badge {...rest} variant={s.variant} colored data-work-status={status} className={cn(s.className, className)}>
            {inhalt}
        </Badge>
    );
}
