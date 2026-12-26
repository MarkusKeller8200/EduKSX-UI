import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/*
 * Baustein «Eintrag» (Daten anzeigen, KONZEPT-BAUSTEINE 2.37): Zeile mit Symbol oder Bild, Titel, Beschreibung,
 * Zusatzangabe und Aktionen – für Listen von Personen, Dokumenten, Plugins. Beschreibung einzeilig (gekürzt, ganzer
 * Text im title), Zusatzangabe ab Tablet sichtbar, Status (`status`) immer, Aktionen immer erreichbar (bei mehr als zwei Menü «…»).
 * Als Liste (`ItemList`) mit Trennlinien; Variante «gedämpft» für Nebeninformation.
 */

export type ItemProps = {
    media?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    /** Zusatzangabe, erst ab Tablet sichtbar */
    meta?: ReactNode;
    /** Status als `Badge`, auf jedem Gerät sichtbar (#414) */
    status?: ReactNode;
    actions?: ReactNode;
    /** Rand (Vorgabe), ohne Rahmen (in ItemList) oder gedämpft */
    variant?: 'outline' | 'plain' | 'muted';
    /** Titel als Link: der ganze Eintrag ist das Klickziel, Aktionen bleiben eigene Ziele */
    href?: string;
    className?: string;
};

export function Item({ media, title, description, meta, status, actions, variant = 'outline', href, className }: ItemProps) {
    const Root = 'li' as const;
    return (
        <Root
            data-edx="eintrag"
            data-slot="item"
            data-variant={variant}
            className={cn(
                'relative flex items-center gap-3 rounded-lg p-3 text-sm',
                variant === 'outline' && 'border border-border',
                variant === 'muted' && 'bg-muted/50',
                href && 'hover:bg-accent/50 focus-within:bg-accent/50',
                className,
            )}
        >
            {media && <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground has-data-[slot=avatar]:rounded-full has-data-[slot=avatar]:bg-transparent [&_svg]:size-5">{media}</div>}
            <div className="grid min-w-0 flex-1 gap-0.5">
                <div className="flex flex-wrap items-center gap-2 font-medium text-foreground">
                    {href ? (
                        <a href={href} className="rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                            {title}
                        </a>
                    ) : (
                        title
                    )}
                </div>
                {description && <div className="truncate text-muted-foreground">{description}</div>}
            </div>
            {meta && <div className="hidden shrink-0 text-xs text-muted-foreground tabular-nums sm:block">{meta}</div>}
            {status && <div data-edx="eintrag" data-slot="item-status" className="shrink-0">{status}</div>}
            {actions && <div className="relative z-(--layer-raised) flex shrink-0 items-center gap-1">{actions}</div>}
        </Root>
    );
}

/** Liste von Einträgen mit Trennlinien; die Einträge darin ohne eigenen Rahmen. */
export function ItemList({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
    return (
        <ul data-edx="eintrag" data-slot="item-list" aria-label={label} className={cn('rounded-lg border border-border [&>li]:rounded-none [&>li]:border-0 [&>li+li]:border-t [&>li+li]:border-border', className)}>
            {children}
        </ul>
    );
}

/** Einzelne Einträge ohne Trennlinien (Abstand zwischen den Karten). */
export function ItemGroup({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
    return (
        <ul data-edx="eintrag" data-slot="item-group" aria-label={label} className={cn('grid gap-2', className)}>
            {children}
        </ul>
    );
}
