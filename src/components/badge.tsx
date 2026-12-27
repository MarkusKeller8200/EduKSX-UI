import { cloneElement, useState, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ClockSymbol } from './symbols';
import { Tooltip } from './tooltip';
import { tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Badges, Status & Avatar» (Daten anzeigen, KONZEPT-BAUSTEINE 2.39).
 * - Badge: kurzes Kennzeichen (ein bis zwei Wörter). Status immer mit Text, Farbe nur zusätzlich (WCAG 1.4.1).
 * - ValueBadge: Auswahlwert (Kategorie, Rolle, Standort) in der Farbe aus dem Farbkonzept. Welcher Wert welche Farbe
 *   hat, steht in den Daten des Moduls (Einstellung), nie fest im Code. Variante `dot` für ruhige Listen.
 * - CountBadge: Zähler; ab 100 «99+», Name für Bildschirmleser mit der Zahl («3 ungelesen»).
 * - Avatar: Bild oder Initialen, auf Wunsch farbig (`colored`, Farbe je Name, ohne Bedeutung); nie Fotos von Schülerinnen und Schülern, Initialen als Ersatz.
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

/** Status in Farbe (`colored`, #314): Rand, Fläche und Schrift; ohne Status bleibt die Form der Variante. */
const FARBIG: Partial<Record<BadgeVariant, string>> = {
    destructive: 'border-destructive-foreground/30 bg-destructive-soft text-destructive-foreground',
    success: 'border-success/30 bg-success-soft text-success',
    warning: 'border-warning/30 bg-warning-soft text-warning',
    info: 'border-info/30 bg-info-soft text-info',
};

/** Erklärung zu einem Kennzeichen als Tooltip, mit Maus, Tastatur und Antippen erreichbar (statt `title`). */
function mitErklaerung(hint: ReactNode, label: ReactElement<HTMLAttributes<HTMLElement>>) {
    if (!hint) return label;
    return <Tooltip content={hint}>{cloneElement(label, { tabIndex: 0, className: cn(label.props.className, 'relative cursor-help before:absolute before:-inset-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring') })}</Tooltip>;
}

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
    variant?: BadgeVariant;
    /** Status auch in Rand und Schrift farbig (Erfolg, Warnung, Hinweis, Fehler) */
    colored?: boolean;
    /** Kurze Erklärung als Tooltip; das Kennzeichen ist dann mit der Tastatur erreichbar */
    hint?: ReactNode;
};

export function Badge({ variant = 'default', colored = false, hint, className, ...rest }: BadgeProps) {
    return mitErklaerung(
        hint,
        <span
            data-edx="badges"
            data-slot="badge"
            data-variant={variant}
            data-status={variant === 'success' || variant === 'warning' ? variant : undefined}
            className={cn('inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium [&_svg]:size-3', (colored && FARBIG[variant]) || BADGE[variant], className)}
            {...rest}
        />,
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
    useUiLanguage();
    if (!stage || stage === 'stabil') return null;
    const label = STAGE_LABEL[stage as keyof typeof STAGE_LABEL] ?? stage;
    return (
        <span
            data-edx="badges"
            data-slot="stage-badge"
            data-stage={stage}
            title={build ? tr('{0}, Build {1}', label, build) : label}
            className={cn('inline-flex h-5 shrink-0 items-center rounded-md border border-warning bg-warning-soft px-1.5 text-2xs font-semibold uppercase tracking-wide text-foreground', className)}
        >
            {label}
            {build && <span className="sr-only">{tr(', Build')} {build}</span>}
        </span>
    );
}

/** Farben des Farbkonzepts für Auswahlwerte (hell/dunkel mit Kontrast AA). */
export const VALUE_COLORS = ['brand', 'slate', 'sky', 'cyan', 'teal', 'emerald', 'amber', 'orange', 'rose', 'violet', 'indigo', 'ci-violet', 'ci-orange', 'ci-blue'] as const;
export type ValueColor = (typeof VALUE_COLORS)[number];

/* Klassen ausgeschrieben, damit Tailwind sie findet. Farben nur über Tokens value-* (#193): hell, dunkel, Themes und
   Kontrastmodus greifen zentral aus tokens.css. */
export const VALUE_COLOR_CLASSES: Record<ValueColor, { badge: string; dot: string }> = {
    brand: { badge: 'border-primary-mark/30 bg-info-soft text-foreground', dot: 'bg-primary-mark' },
    slate: { badge: 'border-value-slate-border bg-value-slate-soft text-value-slate-foreground', dot: 'bg-value-slate' },
    sky: { badge: 'border-value-sky-border bg-value-sky-soft text-value-sky-foreground', dot: 'bg-value-sky' },
    cyan: { badge: 'border-value-cyan-border bg-value-cyan-soft text-value-cyan-foreground', dot: 'bg-value-cyan' },
    teal: { badge: 'border-value-teal-border bg-value-teal-soft text-value-teal-foreground', dot: 'bg-value-teal' },
    emerald: { badge: 'border-value-emerald-border bg-value-emerald-soft text-value-emerald-foreground', dot: 'bg-value-emerald' },
    amber: { badge: 'border-value-amber-border bg-value-amber-soft text-value-amber-foreground', dot: 'bg-value-amber' },
    orange: { badge: 'border-value-orange-border bg-value-orange-soft text-value-orange-foreground', dot: 'bg-value-orange' },
    rose: { badge: 'border-value-rose-border bg-value-rose-soft text-value-rose-foreground', dot: 'bg-value-rose' },
    violet: { badge: 'border-value-violet-border bg-value-violet-soft text-value-violet-foreground', dot: 'bg-value-violet' },
    indigo: { badge: 'border-value-indigo-border bg-value-indigo-soft text-value-indigo-foreground', dot: 'bg-value-indigo' },
    'ci-violet': { badge: 'border-value-ci-violet-border bg-value-ci-violet-soft text-value-ci-violet-foreground', dot: 'bg-value-ci-violet' },
    'ci-orange': { badge: 'border-value-ci-orange-border bg-value-ci-orange-soft text-value-ci-orange-foreground', dot: 'bg-value-ci-orange' },
    'ci-blue': { badge: 'border-value-ci-blue-border bg-value-ci-blue-soft text-value-ci-blue-foreground', dot: 'bg-value-ci-blue' },
};

export type ValueBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, 'color'> & {
    color?: ValueColor;
    dot?: boolean;
    /** Symbol vor dem Text (12 px), nur Zierde; der Text sagt dasselbe (#453) */
    icon?: ReactNode;
    /** Kurze Erklärung als Tooltip; das Kennzeichen ist dann mit der Tastatur erreichbar */
    hint?: ReactNode;
};

export function ValueBadge({ color = 'slate', dot = false, icon, hint, children, className, ...rest }: ValueBadgeProps) {
    const c = VALUE_COLOR_CLASSES[color] ?? VALUE_COLOR_CLASSES.slate;
    return mitErklaerung(
        hint,
        <span
            data-edx="badges"
            data-slot="value-badge"
            data-color={color}
            className={cn(
                'inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium [&_svg]:size-3 [&_svg]:shrink-0',
                dot ? 'border-border bg-transparent text-foreground' : c.badge,
                className,
            )}
            {...rest}
        >
            {dot && <span className={cn('size-2 rounded-full', c.dot)} aria-hidden="true" />}
            {icon && <span className="contents" aria-hidden="true">{icon}</span>}
            {children}
        </span>,
    );
}

/** Zustand «Wartet» (DS26, #141): Uhr-Symbol und Text, `data-state="pending"`, z. B. Freigabe oder Abgleich. */
export function PendingBadge({ children = tr('wird geprüft'), className }: { children?: ReactNode; className?: string }) {
    useUiLanguage();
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
            data-edx="badges"
            data-slot="count-badge"
            aria-label={`${count} ${label}`}
            className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-2xs font-semibold tabular-nums text-primary-foreground', count <= 0 && 'bg-muted text-muted-foreground', className)}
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

/** Farben für `colored`: nur zur Unterscheidung, ohne Bedeutung; kein Rot, das wirkt wie ein Fehler. Dieselbe Person hat überall dieselbe Farbe (#414). */
const AVATAR_FARBEN = [
    'bg-value-ci-violet-soft text-value-ci-violet-foreground',
    'bg-value-ci-blue-soft text-value-ci-blue-foreground',
    'bg-value-teal-soft text-value-teal-foreground',
    'bg-value-orange-soft text-value-orange-foreground',
] as const;

const avatarFarbe = (name: string) => AVATAR_FARBEN[([...name].reduce((h, z) => Math.imul(h ^ z.codePointAt(0)!, 16777619), 2166136261) >>> 15) % AVATAR_FARBEN.length];

const AVATAR_SIZE = { sm: 'size-6 text-2xs', default: 'size-8 text-xs', lg: 'size-10 text-sm' } as const;

export function Avatar({ name, src, initials: eigene, size = 'default', colored = false, className }: { name: string; src?: string; /** Vorgabe: aus dem Namen */ initials?: string; size?: keyof typeof AVATAR_SIZE; /** Fläche in einer Farbe je Name, ohne Bedeutung; Vorgabe grau */ colored?: boolean; className?: string }) {
    // je Adresse gemerkt, damit ein neues Bild wieder versucht wird
    const [failed, setFailed] = useState<string | null>(null);
    return (
        <span
            data-edx="badges"
            data-slot="avatar"
            role="img"
            aria-label={name}
            title={name}
            className={cn('relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold', colored ? avatarFarbe(name) : 'bg-muted text-muted-foreground', AVATAR_SIZE[size], className)}
        >
            {src && failed !== src ? <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(src)} /> : <span aria-hidden="true">{eigene ?? initials(name)}</span>}
        </span>
    );
}

/** Mehrere Avatare überlappend, Rest als «+3». Nur so weit, dass alle Initialen lesbar bleiben (#329). */
export function AvatarGroup({ names, max = 4, className }: { names: string[]; max?: number; className?: string }) {
    useUiLanguage();
    const shown = names.slice(0, max);
    const rest = names.length - shown.length;
    return (
        <span data-edx="badges" data-slot="avatar-group" className={cn('flex -space-x-1 [&>*]:ring-2 [&>*]:ring-background', className)}>
            {shown.map((n) => (
                <Avatar key={n} name={n} />
            ))}
            {rest > 0 && (
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground" aria-label={tr('und {0} weitere', rest)}>
                    +{rest}
                </span>
            )}
        </span>
    );
}
