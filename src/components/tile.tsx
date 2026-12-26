import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { tr, useUiLanguage } from '../lib/i18n';

/**
 * Startseite mit Kacheln (DS24, KONZEPT-OBERFLAECHE §3.2): grosse Kacheln mit Symbol, Titel, lebendem Inhalt und einer
 * Hauptaktion; Raster je nach Breite, auf dem Handy einspaltig; Dock unten mit drei bis fünf Hauptaktionen.
 */
export type TileProps = {
    title: string;
    /** Symbol (Lucide oder EduksxIcon), dekorativ */
    icon?: ReactNode;
    /** Lebender Inhalt, z. B. Stempeluhr, nächster Termin; Werte immer auch als Text */
    children?: ReactNode;
    /** Ganze Kachel als Link */
    href?: string;
    /** Hauptaktion unten (Knopf oder Link); nicht zusammen mit `href` */
    action?: ReactNode;
    /** Breite im Raster: 1 oder 2 Spalten */
    span?: 1 | 2;
    className?: string;
};

export function Tile({ title, icon, children, href, action, span = 1, className }: TileProps) {
    return (
        <article
            data-edx="startseite"
            data-slot="tile"
            className={cn(
                'relative flex min-h-36 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-card',
                href && 'transition-colors hover:bg-accent/40 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring',
                span === 2 && 'sm:col-span-2',
                className,
            )}
        >
            <h3 className="flex min-h-8 items-center gap-2 text-sm font-semibold">
                {icon && (
                    <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground [&_svg]:size-4">
                        {icon}
                    </span>
                )}
                {href ? (
                    // -my-1.5: 44 px Ziel, ohne den Titel gegenüber Kacheln ohne Link zu verschieben (#335)
                    <a href={href} className="-my-1.5 inline-flex min-h-11 items-center outline-none after:absolute after:inset-0 after:content-['']">
                        {title}
                    </a>
                ) : (
                    title
                )}
            </h3>
            {children && <div className="flex-1 text-sm">{children}</div>}
            {action && !href && <div className="relative flex flex-wrap gap-2">{action}</div>}
        </article>
    );
}

/** Raster der Kacheln: auf dem Handy einspaltig, sonst so viele Spalten wie Platz (mind. 16 rem breit). */
export function TileGrid({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
    return (
        <section data-edx="startseite" aria-label={label} className={cn('grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]', className)}>
            {children}
        </section>
    );
}

export type DockAction = { label: string; icon: ReactNode; href?: string; onClick?: () => void; current?: boolean };

/**
 * Dock mit den drei bis fünf Hauptaktionen, nur auf dem Handy (fest unten, Daumenbereich); ab `desk` ausgeblendet,
 * dort stehen die Aktionen in der Kopfzeile bzw. auf den Kacheln. Ziele mind. 44 px.
 */
export function Dock({ actions, label = tr('Hauptaktionen'), preview = false, className }: { actions: DockAction[]; label?: string; /** Nur Vorschau (Testseite): im Fluss statt fest unten, immer sichtbar */ preview?: boolean; className?: string }) {
    useUiLanguage();
    return (
        <nav
            data-edx="startseite"
            data-slot="dock"
            aria-label={label}
            className={cn(
                preview ? 'rounded-md border border-border bg-background' : 'fixed inset-x-0 bottom-0 z-(--layer-header) border-t border-border bg-background pb-[env(safe-area-inset-bottom)] desk:hidden',
                className,
            )}
        >
            <ul className="mx-auto flex max-w-md">
                {actions.slice(0, 5).map((a) => {
                    const inner = (
                        <>
                            <span aria-hidden="true" className="[&_svg]:size-5">
                                {a.icon}
                            </span>
                            <span className="text-xs">{a.label}</span>
                        </>
                    );
                    const cls = cn(
                        'relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-md px-1 text-foreground focus-visible:outline-2 focus-visible:outline-ring',
                        // aktuelle Seite: fett und Balken oben (nicht nur Farbe); Orange nie als kleine Schrift
                        a.current && 'font-semibold before:absolute before:inset-x-3 before:top-0 before:h-1 before:rounded-b before:bg-primary-mark',
                    );
                    return (
                        <li key={a.label} className="min-w-0 flex-1">
                            {a.href ? (
                                <a href={a.href} aria-current={a.current ? 'page' : undefined} className={cls}>
                                    {inner}
                                </a>
                            ) : (
                                <button type="button" onClick={a.onClick} className={cls}>
                                    {inner}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
