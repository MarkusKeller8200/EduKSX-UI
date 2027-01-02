import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { CheckSymbol, ChevronLeftSymbol } from './symbols';
import { useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Karten & Seitenkopf» (Daten anzeigen, KONZEPT-BAUSTEINE 2.38). Seitenkopf: ein H1 je Seite, Beschreibung
 * in einem Satz, Hauptaktion rechts (auf dem Handy darunter). Karte: Kopf (Titel, Beschreibung, Aktion), Inhalt, Fuss;
 * Überschriftenebene passt sich der Seite an (`level`). Kennzahl: Wert gross, Bezeichnung darüber, Veränderung mit
 * Vorzeichen und Text (nicht nur Farbe), auf Wunsch getönt (`tone`) und als Link zum Ziel (`href`). Leerer Zustand: sagt, warum nichts da ist, und bietet den nächsten Schritt.
 * Kacheln der Startseite bleiben `Tile` (K2), Karten sind für Inhalte innerhalb einer Seite.
 */

export type PageHeaderProps = {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    /** Aktionen auf der Titelzeile, auch auf dem Handy; die Beschreibung läuft darunter über die ganze Breite */
    inline?: boolean;
    /** Rücksprung zur übergeordneten Seite als Link, z. B. `<a href="/klassen">Klassen</a>` (#502) */
    back?: ReactNode;
    /** Kennzeichen unter dem Titel (`Badge`), z. B. Status oder Anzahl (#502) */
    badges?: ReactNode;
    /**
     * `band`: Kopfband mit ruhiger Fläche für Seiten mit mehreren `PageSection` (#502). Soll es bis an den Rand reichen, hebt
     * `className` den Innenabstand der Seite auf, z. B. `-mx-4 -mt-4 sm:-mx-6 sm:-mt-6`.
     */
    variant?: 'line' | 'band';
    className?: string;
};

export function PageHeader({ title, description, actions, inline = false, back, badges, variant = 'line', className }: PageHeaderProps) {
    useUiLanguage();
    const titel = <h1 className="min-w-0 text-2xl font-bold tracking-tight text-foreground text-balance">{title}</h1>;
    const text = description && <p className="text-sm text-muted-foreground text-pretty">{description}</p>;
    if (variant === 'band' || back || badges)
        return (
            <header
                data-edx="karten"
                data-slot="page-header"
                data-variant={variant}
                data-inline={inline ? '' : undefined}
                className={cn('flex flex-col gap-2 border-b border-border', variant === 'band' ? 'bg-muted/60 px-4 py-5 sm:px-6' : 'pb-4', className)}
            >
                {back && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground [&_a]:underline-offset-4 [&_a]:hover:text-foreground [&_a]:hover:underline">
                        <ChevronLeftSymbol className="size-4 shrink-0" />
                        {back}
                    </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                    {titel}
                    {actions && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{actions}</div>}
                </div>
                {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
                {description && <div className="max-w-3xl text-sm text-muted-foreground text-pretty">{description}</div>}
            </header>
        );
    if (inline)
        return (
            <header data-edx="karten" data-slot="page-header" data-inline="" className={cn('grid gap-1 border-b border-border pb-4', className)}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    {titel}
                    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                </div>
                {text}
            </header>
        );
    return (
        <header data-edx="karten" data-slot="page-header" className={cn('flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between', className)}>
            <div className="grid min-w-0 gap-1">
                {titel}
                {text}
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
    );
}

export function Card({ className, ...rest }: HTMLAttributes<HTMLElement>) {
    return <section data-edx="karten" data-slot="card" className={cn('flex flex-col gap-4 rounded-xl border border-border bg-card py-5 text-card-foreground shadow-card', className)} {...rest} />;
}

export function CardHeader({ title, description, action, level = 2, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; level?: 2 | 3 | 4; className?: string }) {
    const H = `h${level}` as 'h2';
    return (
        <div data-edx="karten" data-slot="card-header" className={cn('flex items-start justify-between gap-3 px-5', className)}>
            <div className="grid min-w-0 gap-1">
                <H className="text-base font-semibold leading-tight">{title}</H>
                {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

export function CardContent({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return <div data-edx="karten" data-slot="card-content" className={cn('px-5 text-sm', className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return <div data-edx="karten" data-slot="card-footer" className={cn('flex flex-wrap items-center gap-2 border-t border-border px-5 pt-4', className)} {...rest} />;
}

/** Veränderung als Text mit Vorzeichen, z. B. «+12 % seit Vormonat». */
export function formatChange(change: number, unit = '%'): string {
    const sign = change > 0 ? '+' : change < 0 ? '−' : '±';
    return `${sign}${Math.abs(change).toLocaleString('de-CH')}${unit ? ` ${unit}` : ''}`;
}

export type MetricProps = {
    label: ReactNode;
    value: ReactNode;
    /** Veränderung in Einheiten von `changeUnit` */
    change?: number;
    changeUnit?: string;
    /** Text nach der Veränderung, z. B. «seit Vormonat» */
    changeText?: string;
    /** ob ein Anstieg gut ist (grün) oder schlecht (rot), Vorgabe gut */
    higherIsBetter?: boolean;
    /** kleines Symbol neben der Bezeichnung (16 px); ein `ModuleSymbol` behält seine Grösse */
    icon?: ReactNode;
    /** grosses Symbol rechts über beide Zeilen, z. B. `ModuleSymbol` mit 40 bis 64 px (#414) */
    symbol?: ReactNode;
    /** getönte Fläche, nur zur Gliederung; ein Status braucht zusätzlich Text */
    tone?: MetricTone;
    /** Ziel, z. B. die gefilterte Liste; die ganze Fläche ist dann der Link */
    href?: string;
    /** Kennzahl als Filter der Liste darunter (#456): gewählt oder nicht; nicht zusammen mit `href` */
    pressed?: boolean;
    /** Klick auf die Kennzahl; ein zweiter Klick hebt den Filter auf (`false`) */
    onPressedChange?: (pressed: boolean) => void;
    className?: string;
};

export type MetricTone = 'default' | 'orange' | 'violet' | 'blue' | 'teal';

const TON: Record<MetricTone, string> = {
    default: 'border-border bg-card',
    orange: 'border-value-orange-border bg-value-orange-soft',
    violet: 'border-value-ci-violet-border bg-value-ci-violet-soft',
    blue: 'border-value-ci-blue-border bg-value-ci-blue-soft',
    teal: 'border-value-teal-border bg-value-teal-soft',
};

export function Metric({ label, value, change, changeUnit = '%', changeText, higherIsBetter = true, icon, symbol, tone = 'default', href, pressed = false, onPressedChange, className }: MetricProps) {
    const id = useId();
    const schalter = !href && onPressedChange !== undefined;
    const good = change === undefined || change === 0 ? undefined : change > 0 === higherIsBetter;
    return (
        <div
            data-edx="karten"
            data-slot="metric"
            data-tone={tone === 'default' ? undefined : tone}
            data-pressed={(schalter && pressed) || undefined}
            className={cn(
                'relative grid gap-1 rounded-xl border p-4 shadow-flat',
                Boolean(symbol) && 'grid-cols-[minmax(0,1fr)_auto] gap-x-3',
                schalter && pressed ? TON[tone].replace(/\bborder-\S+/, '') : TON[tone],
                schalter && 'cursor-pointer transition-colors has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-ring',
                schalter && (pressed ? 'border-primary-mark ring-1 ring-primary-mark' : 'hover:border-muted-foreground'),
                href && 'transition-colors hover:border-muted-foreground has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring',
                className,
            )}
        >
            <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                {href ? (
                    <a href={href} className="outline-none after:absolute after:inset-0 after:content-['']">
                        {label}
                    </a>
                ) : schalter ? (
                    <button type="button" aria-pressed={pressed} aria-labelledby={`${id}-name ${id}-wert`} onClick={() => onPressedChange?.(!pressed)} className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:content-['']">
                        <span id={`${id}-name`}>{label}</span>
                    </button>
                ) : (
                    <span>{label}</span>
                )}
                {schalter && pressed && (
                    <span data-edx="karten" data-slot="metric-check" className="ml-auto grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground [&_svg]:size-3.5" aria-hidden="true">
                        <CheckSymbol />
                    </span>
                )}
                {icon && <span className="[&_svg:not([data-edx=stil])]:size-4" aria-hidden="true">{icon}</span>}
            </div>
            {symbol && (
                <span data-edx="karten" data-slot="metric-symbol" className={cn('col-start-2 row-start-1 self-center', change === undefined ? 'row-span-2' : 'row-span-3')} aria-hidden="true">
                    {symbol}
                </span>
            )}
            <div id={schalter ? `${id}-wert` : undefined} className="text-3xl leading-tight font-semibold tabular-nums text-foreground">{value}</div>
            {change !== undefined && (
                <div className={cn('text-xs tabular-nums', good === undefined ? 'text-muted-foreground' : good ? 'text-success' : 'text-destructive-foreground')}>
                    {formatChange(change, changeUnit)}
                    {changeText && <span className="text-muted-foreground"> {changeText}</span>}
                </div>
            )}
        </div>
    );
}

/** Mehrere Kennzahlen als benannte Gruppe, alle gleich gross (#456), z. B. als Filter über einer Liste. */
export function MetricGroup({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
    return (
        <div data-edx="karten" data-slot="metric-group" role="group" aria-label={label} className={cn('grid auto-rows-fr grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3', className)}>
            {children}
        </div>
    );
}

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
    return (
        <div data-edx="karten" data-slot="empty-state" className={cn('grid justify-items-center gap-2 rounded-xl border border-dashed border-border px-6 py-10 text-center', className)}>
            {icon && <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-6" aria-hidden="true">{icon}</div>}
            <p className="text-base font-semibold text-foreground">{title}</p>
            {description && <p className="max-w-prose text-sm text-muted-foreground text-pretty">{description}</p>}
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}
