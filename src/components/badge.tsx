import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ClockSymbol } from './symbols';

/*
 * Baustein «Badges, Status & Avatar» (Daten anzeigen, KONZEPT-BAUSTEINE 2.39).
 * - Badge: kurzes Kennzeichen (ein bis zwei Wörter). Status immer mit Text, Farbe nur zusätzlich (WCAG 1.4.1).
 * - ValueBadge: Auswahlwert (Kategorie, Rolle, Standort) in der Farbe aus dem Farbkonzept. Welcher Wert welche Farbe
 *   hat, steht in den Daten des Moduls (Einstellung), nie fest im Code. Variante `dot` für ruhige Listen.
 * - CountBadge: Zähler; ab 100 «99+», Name für Bildschirmleser mit der Zahl («3 ungelesen»).
 * - Avatar: Bild oder Initialen; nie Fotos von Schülerinnen und Schülern, Initialen als Ersatz.
 */

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning' | 'info';

const BADGE: Record<BadgeVariant, string> = {
    default: 'border-transparent bg-primary text-primary-foreground',
    secondary: 'border-transparent bg-secondary text-secondary-foreground',
    outline: 'border-border text-foreground',
    destructive: 'border-transparent bg-destructive-soft text-destructive-foreground',
    success: 'border-transparent bg-success-soft text-foreground',
    warning: 'border-transparent bg-warning-soft text-foreground',
    info: 'border-transparent bg-info-soft text-foreground',
};

export function Badge({ variant = 'default', className, ...rest }: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
    return (
        <span
            data-slot="badge"
            data-variant={variant}
            data-status={variant === 'success' || variant === 'warning' ? variant : undefined}
            className={cn('inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium [&_svg]:size-3', BADGE[variant], className)}
            {...rest}
        />
    );
}

/** Entwicklungsstufe eines Builds; «stabil» (bzw. leer) zeigt keinen Stempel. */
export type ReleaseStage = 'alpha' | 'beta' | 'rc' | 'stabil' | '';

const STAGE_LABEL: Record<Exclude<ReleaseStage, 'stabil' | ''>, string> = { alpha: 'Alpha', beta: 'Beta', rc: 'RC' };

/** Versionstext mit Stufe, z. B. «0.7.0-beta» (für Titel, Protokolle, Berichte). */
export function versionWithStage(version: string, stage?: ReleaseStage | string): string {
    return stage && stage !== 'stabil' ? `${version}-${stage}` : version;
}

/**
 * Stempel hinter der Version (Beta-Stempel): jeder Build vor der stabilen Version zeigt seine Stufe sichtbar neben der
 * Versionsnummer, in Kopf- und Fusszeile. Optional mit Build (kurzer Commit) als Tooltip und für Bildschirmleser.
 */
export function StageBadge({ stage = 'beta', build, className }: { stage?: ReleaseStage | string; build?: string; className?: string }) {
    if (!stage || stage === 'stabil') return null;
    const label = STAGE_LABEL[stage as keyof typeof STAGE_LABEL] ?? stage;
    return (
        <span
            data-slot="stage-badge"
            data-stage={stage}
            title={build ? `${label}, Build ${build}` : label}
            className={cn('inline-flex h-5 shrink-0 items-center rounded-md border border-warning bg-warning-soft px-1.5 text-[11px] font-semibold uppercase tracking-wide text-foreground', className)}
        >
            {label}
            {build && <span className="sr-only">, Build {build}</span>}
        </span>
    );
}

/** Farben des Farbkonzepts für Auswahlwerte (hell/dunkel mit Kontrast AA). */
export const VALUE_COLORS = ['brand', 'slate', 'sky', 'cyan', 'teal', 'emerald', 'amber', 'orange', 'rose', 'violet', 'indigo'] as const;
export type ValueColor = (typeof VALUE_COLORS)[number];

/* Klassen ausgeschrieben, damit Tailwind sie findet. */
export const VALUE_COLOR_CLASSES: Record<ValueColor, { badge: string; dot: string }> = {
    brand: { badge: 'border-primary/30 bg-info-soft text-foreground', dot: 'bg-primary' },
    slate: { badge: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200', dot: 'bg-slate-400' },
    sky: { badge: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200', dot: 'bg-sky-500' },
    cyan: { badge: 'border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-900 dark:bg-cyan-950 dark:text-cyan-200', dot: 'bg-cyan-500' },
    teal: { badge: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-200', dot: 'bg-teal-500' },
    emerald: { badge: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200', dot: 'bg-emerald-500' },
    amber: { badge: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200', dot: 'bg-amber-500' },
    orange: { badge: 'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200', dot: 'bg-orange-500' },
    rose: { badge: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200', dot: 'bg-rose-500' },
    violet: { badge: 'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200', dot: 'bg-violet-500' },
    indigo: { badge: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-200', dot: 'bg-indigo-500' },
};

export function ValueBadge({ color = 'slate', dot = false, children, className }: { color?: ValueColor; dot?: boolean; children: ReactNode; className?: string }) {
    const c = VALUE_COLOR_CLASSES[color] ?? VALUE_COLOR_CLASSES.slate;
    return (
        <span
            data-slot="value-badge"
            data-color={color}
            className={cn(
                'inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium',
                dot ? 'border-border bg-transparent text-foreground' : c.badge,
                className,
            )}
        >
            {dot && <span className={cn('size-2 rounded-full', c.dot)} aria-hidden="true" />}
            {children}
        </span>
    );
}

/** Zustand «Wartet» (DS26, #141): Uhr-Symbol und Text, `data-state="pending"`, z. B. Freigabe oder Abgleich. */
export function PendingBadge({ children = 'wird geprüft', className }: { children?: ReactNode; className?: string }) {
    return (
        <Badge variant="outline" data-state="pending" className={className}>
            <ClockSymbol aria-hidden="true" />
            {children}
        </Badge>
    );
}

/** Zähler als Text: über `max` «99+». */
export function countText(count: number, max = 99): string {
    return count > max ? `${max}+` : String(Math.max(0, count));
}

export function CountBadge({ count, max = 99, label, className }: { count: number; max?: number; label: string; className?: string }) {
    return (
        <span
            data-slot="count-badge"
            aria-label={`${count} ${label}`}
            className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-primary-foreground', count <= 0 && 'bg-muted text-muted-foreground', className)}
        >
            {countText(count, max)}
        </span>
    );
}

/** Initialen aus einem Namen: erster und letzter Teil, «Anna Muster» → «AM». */
export function initials(name: string): string {
    const parts = name.trim().split(/[\s-]+/).filter(Boolean);
    if (parts.length === 0) return '?';
    const first = parts[0]!.charAt(0);
    const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : '';
    return (first + last).toLocaleUpperCase('de-CH');
}

const AVATAR_SIZE = { sm: 'size-6 text-[10px]', default: 'size-8 text-xs', lg: 'size-10 text-sm' } as const;

export function Avatar({ name, src, size = 'default', className }: { name: string; src?: string; size?: keyof typeof AVATAR_SIZE; className?: string }) {
    const [failed, setFailed] = useState(false);
    return (
        <span
            data-slot="avatar"
            role="img"
            aria-label={name}
            title={name}
            className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-semibold text-muted-foreground', AVATAR_SIZE[size], className)}
        >
            {src && !failed ? <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(true)} /> : <span aria-hidden="true">{initials(name)}</span>}
        </span>
    );
}

/** Mehrere Avatare überlappend, Rest als «+3». */
export function AvatarGroup({ names, max = 4, className }: { names: string[]; max?: number; className?: string }) {
    const shown = names.slice(0, max);
    const rest = names.length - shown.length;
    return (
        <span data-slot="avatar-group" className={cn('flex -space-x-2 [&>*]:ring-2 [&>*]:ring-background', className)}>
            {shown.map((n) => (
                <Avatar key={n} name={n} />
            ))}
            {rest > 0 && (
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground" aria-label={`und ${rest} weitere`}>
                    +{rest}
                </span>
            )}
        </span>
    );
}
