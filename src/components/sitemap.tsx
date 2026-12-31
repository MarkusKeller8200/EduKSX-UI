import { useId, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { countSitemap, filterSitemap, type SitemapFilter, type SitemapNode, type SitemapReach, type SitemapSection } from '../lib/sitemap';
import { Badge } from './badge';
import { Field } from './field';
import { SearchField } from './input-group';
import { StatCount } from './stat-count';
import { ToggleGroup } from './toggle';
import { texts, tr, useUiLanguage } from '../lib/i18n';

/*
 * Baustein «Sitemap» (#206, KONZEPT-BAUSTEINE §2.72, Kennung EDX-UI:sitemap). Seite `/sitemap` jedes Moduls für Menschen:
 * Menübaum der Person nach Rechten, Seiten ohne Menüpunkt mit Kennzeichen und Weg dorthin, Suche, Filter, Kennzahlen.
 * Daten aus `buildSitemap` (src/lib/sitemap.ts). `sitemap.xml` und `robots.txt` macht der Server, nicht dieses Paket.
 */

export type SitemapLabels = {
    pages: string;
    withoutMenu: string;
    search: string;
    searchPlaceholder: string;
    filter: string;
    all: string;
    onlyWithoutMenu: string;
    jumpTo: string;
    noResults: string;
    results: (n: number) => string;
    planned: string;
    reach: Record<Exclude<SitemapReach, 'menu'>, string>;
    via: string;
    /** steht neben dem Link einer Seite ohne feste Adresse (#465) */
    opens: (label: string) => string;
};

export const SITEMAP_LABELS: SitemapLabels = texts({
    pages: 'Seiten',
    withoutMenu: 'ohne Menüpunkt',
    search: 'Seiten suchen',
    searchPlaceholder: 'Name, Adresse oder Weg',
    filter: 'Anzeige',
    all: 'Alle Seiten',
    onlyWithoutMenu: 'Nur ohne Menüpunkt',
    jumpTo: 'Abschnitte',
    noResults: 'Keine Treffer.',
    results: (n) => (n === 1 ? tr('1 Seite gefunden') : tr('{0} Seiten gefunden', n)),
    planned: 'geplant',
    reach: { link: 'über Seite', flow: 'Ablauf', mail: 'Mail/Brief' },
    via: 'Weg',
    opens: (label) => tr('(öffnet «{0}»)', label),
});

/** Link-Baustein des Moduls (z. B. Inertia `Link`), damit Seitenwechsel ohne Neuladen gehen. */
export type SitemapLinkComponent = ComponentType<{ href: string; className?: string; children: ReactNode; 'aria-describedby'?: string }>;

export type SitemapProps = {
    /** aus `buildSitemap` plus eigene Abschnitte (z. B. «Öffentliche Seiten») */
    sections: SitemapSection[];
    /** Adressen anzeigen (Vorgabe true) */
    showPaths?: boolean;
    /** alle Texte übersteuerbar */
    labels?: Partial<SitemapLabels>;
    linkComponent?: SitemapLinkComponent;
    /** Anfangszustand von Suche und Filter, z. B. aus der Adresse (`?nur=ohne-menue`) */
    defaultFilter?: SitemapFilter;
    className?: string;
};

const LINK = 'rounded-sm font-medium text-link underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function Knoten({ node, showPaths, l, Link }: { node: SitemapNode; showPaths: boolean; l: SitemapLabels; Link?: SitemapLinkComponent }) {
    const ohneMenue = node.reach !== 'menu';
    const adresse = node.path ?? node.href;
    const id = useId();
    const ziel = node.href ?? node.entry?.href;
    const oeffnet = !node.href && node.entry ? l.opens(node.entry.label) : null;
    // Weg und Ziel gehören zum Link (WCAG 2.4.4)
    const beschreibung = ziel ? [oeffnet && `${id}-ziel`, node.via && `${id}-weg`].filter(Boolean).join(' ') || undefined : undefined;
    const name = ziel ? (
        Link ? (
            <Link href={ziel} className={LINK} aria-describedby={beschreibung}>
                {node.label}
            </Link>
        ) : (
            <a href={ziel} className={LINK} aria-describedby={beschreibung}>
                {node.label}
            </a>
        )
    ) : (
        <span className={cn('font-medium', (node.planned || node.context) && 'text-muted-foreground')}>{node.label}</span>
    );
    return (
        <li data-edx="sitemap" data-slot="sitemap-node" data-reach={node.reach} data-planned={node.planned ? '' : undefined} data-context={node.context ? '' : undefined}>
            <div className={cn('grid gap-x-4 gap-y-0.5 py-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)]', ohneMenue && 'border-l-2 border-destructive ps-2')}>
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    {name}
                    {oeffnet && (
                        <span id={`${id}-ziel`} className="text-xs text-muted-foreground">
                            {oeffnet}
                        </span>
                    )}
                    {ohneMenue && <Badge variant="destructive">{l.reach[node.reach as Exclude<SitemapReach, 'menu'>]}</Badge>}
                    {node.planned && <Badge variant="outline">{l.planned}</Badge>}
                </div>
                {showPaths && adresse && (
                    <code translate="no" className="min-w-0 break-all font-mono text-xs text-muted-foreground sm:text-right">
                        {adresse}
                    </code>
                )}
                {node.via && (
                    <p id={`${id}-weg`} className="text-xs text-muted-foreground sm:col-span-2">
                        <span className="sr-only">{l.via}: </span>
                        {node.via}
                    </p>
                )}
            </div>
            {node.children.length > 0 && (
                <ul className="ms-3 border-l border-border ps-3">
                    {node.children.map((c) => (
                        <Knoten key={c.id} node={c} showPaths={showPaths} l={l} Link={Link} />
                    ))}
                </ul>
            )}
        </li>
    );
}

/** Sitemap-Seite: Kennzahlen, Suche, Filter, Sprungleiste und je Menügruppe ein Abschnitt mit verschachtelter Liste. */
export function Sitemap({ sections, showPaths = true, labels, linkComponent, defaultFilter, className }: SitemapProps) {
    useUiLanguage();
    const l = { ...SITEMAP_LABELS, ...labels, reach: { ...SITEMAP_LABELS.reach, ...labels?.reach } };
    const [query, setQuery] = useState(defaultFilter?.query ?? '');
    const [art, setArt] = useState<'all' | 'without'>(defaultFilter?.withoutMenuOnly ? 'without' : 'all');
    const id = useId();
    const zahlen = useMemo(() => countSitemap(sections), [sections]);
    const gezeigt = useMemo(() => filterSitemap(sections, { query, withoutMenuOnly: art === 'without' }), [sections, query, art]);
    const treffer = useMemo(() => countSitemap(gezeigt).total, [gezeigt]);
    const gefiltert = query.trim() !== '' || art === 'without';
    const anker = (s: SitemapSection) => `${id}-${s.id}`.replace(/:/g, '');
    return (
        <div data-edx="sitemap" data-slot="sitemap" className={cn('grid gap-6', className)}>
            <div className="grid gap-4">
                <dl className="flex flex-wrap gap-x-8 gap-y-2">
                    <div className="grid">
                        <dt className="text-sm text-muted-foreground">{l.pages}</dt>
                        <dd className="text-2xl font-semibold">
                            <StatCount value={zahlen.total} />
                        </dd>
                    </div>
                    <div className="grid">
                        <dt className="text-sm text-muted-foreground">{l.withoutMenu}</dt>
                        <dd className="text-2xl font-semibold">
                            <StatCount value={zahlen.withoutMenu} />
                        </dd>
                    </div>
                </dl>
                <div className="flex flex-wrap items-end gap-3">
                    <Field label={l.search} className="min-w-0 flex-1 basis-64">
                        <SearchField value={query} onValueChange={setQuery} placeholder={l.searchPlaceholder} />
                    </Field>
                    <ToggleGroup
                        label={l.filter}
                        value={art}
                        onChange={setArt}
                        options={[
                            { value: 'all', label: l.all },
                            { value: 'without', label: l.onlyWithoutMenu },
                        ]}
                    />
                </div>
                <p aria-live="polite" className="text-sm text-muted-foreground">
                    {gefiltert ? (treffer === 0 ? l.noResults : l.results(treffer)) : ''}
                </p>
                {gezeigt.length > 1 && (
                    <nav aria-label={l.jumpTo}>
                        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            {gezeigt.map((s) => (
                                <li key={s.id}>
                                    <a href={`#${anker(s)}`} className={LINK}>
                                        {s.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
            </div>
            {gezeigt.map((s) => (
                <section key={s.id} aria-labelledby={anker(s)} data-edx="sitemap" data-slot="sitemap-section" className="grid gap-2 border-l-4 ps-4" style={{ borderLeftColor: s.color ?? 'var(--border)' }}>
                    <h2 id={anker(s)} className="scroll-mt-16 text-lg font-semibold">
                        {s.label}
                    </h2>
                    {s.description && <p className="text-sm text-muted-foreground">{s.description}</p>}
                    <ul>
                        {s.nodes.map((n) => (
                            <Knoten key={n.id} node={n} showPaths={showPaths} l={l} Link={linkComponent} />
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}
