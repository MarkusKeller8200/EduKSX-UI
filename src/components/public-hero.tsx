import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { resolveModuleSymbols, useStil, type ModuleSymbolSet, type Stil } from '../lib/stil';
import type { EduksxIconName } from './eduksx-icons.data';
import { ModuleSymbol } from './module-symbol';

export type PublicHeroModule = {
    icon: EduksxIconName;
    name: string;
    /** ein Satz, erscheint im Stil Klassisch */
    description?: string;
};

export type PublicHeroProps = {
    /** kleine Zeile über dem Titel */
    eyebrow?: ReactNode;
    title: ReactNode;
    /** letzter Teil des Titels, im Stil Campus als Verlauf */
    highlight?: ReactNode;
    description?: ReactNode;
    /** ein oder zwei Knöpfe bzw. Links */
    actions?: ReactNode;
    /** Module im Startbild; Campus zeigt die ersten vier, Clay und Glas dieselben vier gerade, Bühne ein Bild ohne Module */
    modules?: PublicHeroModule[];
    /** Ebene des Titels, Vorgabe 1 (ein H1 je Seite) */
    level?: 1 | 2 | 3;
    /** Fester Stil; ohne Angabe gilt der Stil der Seite */
    stil?: Stil;
    className?: string;
};

/** Klassisch: sachliche Liste der Module. */
function Liste({ modules, set }: { modules: PublicHeroModule[]; set?: ModuleSymbolSet }) {
    return (
        <ul data-edx="stil" data-slot="hero-list" className="divide-y divide-border rounded-xl border border-border bg-card px-4 text-card-foreground">
            {modules.map((m) => (
                <li key={m.name} className="flex items-center gap-3 py-3 text-sm">
                    <ModuleSymbol name={m.icon} size={24} set={set} />
                    <span className="min-w-0">
                        <span className="font-semibold">{m.name}</span>
                        {m.description && <span className="ml-2 text-muted-foreground">{m.description}</span>}
                    </span>
                </li>
            ))}
        </ul>
    );
}

const KACHEL = [
    'bg-[color-mix(in_srgb,var(--brand-violet)_22%,var(--card))]',
    'bg-[color-mix(in_srgb,var(--brand-blue)_16%,var(--card))]',
    'bg-[color-mix(in_srgb,var(--brand-orange)_26%,var(--card))]',
    'bg-[color-mix(in_srgb,var(--brand-blue)_30%,var(--card))]',
];

/** Campus: vier schräge Kacheln mit Modul-Symbolen; Clay und Glas: vier gerade Karten in der Machart des Stils. Nur Schmuck, die Module stehen als Text auf der Seite. */
function Kacheln({ modules, set, gerade }: { modules: PublicHeroModule[]; set?: ModuleSymbolSet; gerade?: boolean }) {
    return (
        <div data-edx="stil" data-slot="hero-tiles" aria-hidden="true" className={cn('mx-auto grid w-fit grid-cols-2 p-6', gerade ? 'gap-6' : '-rotate-12 gap-4')}>
            {modules.slice(0, 4).map((m, i) => (
                <div key={m.name} className={cn('grid size-28 place-items-center rounded-xl shadow-card sm:size-32', gerade ? 'bg-card' : KACHEL[i])}>
                    <ModuleSymbol name={m.icon} size={72} set={set} />
                </div>
            ))}
        </div>
    );
}

/** Ein Würfel: Deckfläche, linke und rechte Seite in einer Farbe, abgestuft gemischt. */
function Wuerfel({ x, y, farbe }: { x: number; y: number; farbe: string }) {
    const ton = (anteil: number, mit: string) => `color-mix(in srgb, ${farbe} ${anteil}%, ${mit})`;
    return (
        <g transform={`translate(${x} ${y})`}>
            <path d="M0 -40 L35 -20 L0 0 L-35 -20 Z" style={{ fill: ton(65, 'white') }} />
            <path d="M-35 -20 L0 0 L0 40 L-35 20 Z" style={{ fill: farbe }} />
            <path d="M35 -20 L0 0 L0 40 L35 20 Z" style={{ fill: ton(78, 'black') }} />
        </g>
    );
}

/** Bühne: vier Bausteine in den Farben der Wortmarke. Nur Schmuck. */
function Bausteine() {
    return (
        <svg data-edx="stil" data-slot="hero-blocks" viewBox="0 0 160 190" aria-hidden="true" focusable="false" className="mx-auto h-auto w-full max-w-72">
            <Wuerfel x={80} y={48} farbe="var(--brand-violet)" />
            <Wuerfel x={43} y={112} farbe="var(--brand-orange)" />
            <Wuerfel x={117} y={112} farbe="var(--brand-blue)" />
            <Wuerfel x={80} y={134} farbe="color-mix(in srgb, var(--muted-foreground) 25%, var(--background))" />
        </svg>
    );
}

/**
 * Startbild für öffentliche Seiten (#287, KONZEPT-OBERFLAECHE §2.1a): Kopfbereich mit Titel, Einleitung, Knöpfen und
 * einem Bild, das zum Stil passt. Texte und Reihenfolge bleiben in jedem Stil gleich, nur die Darstellung wechselt.
 */
export function PublicHero({ eyebrow, title, highlight, description, actions, modules = [], level = 1, stil, className }: PublicHeroProps) {
    const seite = useStil();
    const s = stil ?? seite;
    // Fester Stil: Symbole dieses Stils; sonst gilt die Wahl der Person.
    const set = stil && resolveModuleSymbols('stil', stil);
    const H = `h${level}` as 'h1';
    return (
        <section data-edx="stil" data-slot="public-hero" data-darstellung={s} className={cn('@container bg-(--stil-hero) [background-image:var(--stil-hero-bild)] text-foreground', className)}>
            <div className="mx-auto grid max-w-page-optimized items-center gap-10 px-6 py-12 @3xl:grid-cols-[1.1fr_1fr] @3xl:py-20">
                <div className="grid min-w-0 justify-items-start gap-4">
                    {eyebrow && <p className={cn('text-sm font-medium text-muted-foreground', s === 'buehne' && 'font-mono')}>{eyebrow}</p>}
                    <H
                        className={cn(
                            'font-title font-bold tracking-tight text-balance',
                            s === 'buehne' ? 'text-[2.5rem]/[1.05] @3xl:text-[4rem]/[1.05]' : 'text-[2.25rem]/[1.1] @3xl:text-[3rem]/[1.1]',
                        )}
                    >
                        {title}
                        {highlight && (
                            <>
                                {' '}
                                <span data-edx="stil" data-slot="hero-highlight" className={cn(s === 'campus' && 'text-brand-violet')}>
                                    {highlight}
                                </span>
                            </>
                        )}
                    </H>
                    {description && <p className="max-w-prose text-lg text-muted-foreground text-pretty">{description}</p>}
                    {actions && <div className="mt-2 flex flex-wrap gap-3">{actions}</div>}
                </div>
                {s === 'buehne' ? <Bausteine /> : modules.length > 0 && (s === 'campus' || s === 'clay' || s === 'glas' ? <Kacheln modules={modules} set={set} gerade={s !== 'campus'} /> : <Liste modules={modules} set={set} />)}
            </div>
        </section>
    );
}
