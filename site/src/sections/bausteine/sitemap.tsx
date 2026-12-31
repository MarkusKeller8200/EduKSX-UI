import { Sitemap } from '../../../../src/components/sitemap';
import type { NavGroup } from '../../../../src/components/side-nav';
import { buildSitemap, type SitemapPage, type SitemapSection } from '../../../../src/lib/sitemap';
import { Example } from '../../ui';
import { BausteinSeite } from './vorlage';

/* Sitemap (#206): erfundene Menüdaten mit zwei Gruppen, einem Untermenü, einem geplanten Eintrag und Seiten ohne Menüpunkt. */

const MENUE: NavGroup[] = [
    { id: 'start', label: 'Start', href: '/', color: 'var(--chart-1)' },
    {
        id: 'personen',
        label: 'Personen & Organisation',
        color: 'var(--chart-2)',
        items: [
            { id: 'p-klassen', label: 'Klassen und Kinder', href: '/verwaltung/klassen' },
            {
                id: 'p-lehrpersonen',
                label: 'Lehrpersonen',
                items: [
                    { id: 'p-lp-liste', label: 'Alle Lehrpersonen', href: '/verwaltung/lehrpersonen' },
                    { id: 'p-lp-pensen', label: 'Pensen', href: '/verwaltung/pensen', planned: true },
                ],
            },
        ],
    },
    {
        id: 'verwaltung',
        label: 'Verwaltung',
        color: 'var(--chart-4)',
        items: [
            { id: 'v-einschulung', label: 'Einschulungen', href: '/verwaltung/einschulungen' },
            { id: 'v-admin', label: 'Administration', href: '/admin' },
        ],
    },
];

const SEITEN: Record<string, SitemapPage[]> = {
    'p-klassen': [
        { path: '/verwaltung/klassen/{klasse}', label: 'Klasse', reach: 'link', via: 'Klassen und Kinder › Klasse wählen' },
        { path: '/verwaltung/kinder/{kind}', label: 'Kind', reach: 'link', via: 'Klassen und Kinder › Klasse › Kind' },
    ],
    'v-einschulung': [{ path: '/verwaltung/einschulungen/neu', label: 'Einschulung erfassen', reach: 'flow', via: 'Einschulungen › «Neue Einschulung»' }],
    'v-admin': [
        { path: '/admin/uebersicht', label: 'Administration', reach: 'menu' },
        { path: '/zugang/{token}', label: 'Zugang für Lehrpersonen ohne Konto', reach: 'mail', via: 'Link in der Einladung per Mail' },
        { path: '/admin/protokoll', label: 'Protokoll', reach: 'link', via: 'Administration › Protokoll', hidden: true },
    ],
};

const OEFFENTLICH: SitemapSection = {
    id: 'oeffentlich',
    label: 'Öffentliche Seiten',
    description: 'Ohne Anmeldung erreichbar.',
    nodes: [
        { id: 'o-impressum', label: 'Impressum', href: '/impressum', reach: 'menu', children: [] },
        { id: 'o-datenschutz', label: 'Datenschutz', href: '/datenschutz', reach: 'menu', children: [] },
    ],
};

const SECTIONS = [...buildSitemap(MENUE, SEITEN), OEFFENTLICH];

export function SitemapSeite() {
    return (
        <BausteinSeite
            beispiele={
                <div className="space-y-4">
                    <Example label="Standard">
                        <Sitemap sections={SECTIONS} />
                    </Example>
                    <Example label="Filter">
                        <p className="mb-3 text-sm text-muted-foreground">Startet mit «Nur ohne Menüpunkt», Adressen ausgeblendet.</p>
                        <Sitemap sections={SECTIONS} showPaths={false} defaultFilter={{ withoutMenuOnly: true }} />
                    </Example>
                </div>
            }
            code={`
import { buildSitemap, Sitemap, type SitemapPage } from '@eduksx/ui';

// Seiten ohne eigenen Menüpunkt je Menü-ID; Adressen mit {…} führen zur letzten Seite davor, die sich öffnen lässt
const SITEMAP_PAGES: Record<string, SitemapPage[]> = {
  'p-klassen': [{ path: '/verwaltung/kinder/{kind}', label: 'Kind', reach: 'link', via: 'Klassen und Kinder › Klasse › Kind' }],
  'v-admin':   [{ path: '/admin/uebersicht', label: 'Administration', reach: 'menu' },   // echte Adresse hinter Weiterleitung
                { path: '/admin/protokoll', label: 'Protokoll', reach: 'link', hidden: !auth.can('protokoll') }],
};

// EDX-UI:sitemap
const sections = buildSitemap(sekNav(auth.can), SITEMAP_PAGES);   // Menü schon nach Rechten gefiltert
<Sitemap sections={[...sections, publicSection]} linkComponent={InertiaLink} />
// ohne Einstieg: buildSitemap(menue, SITEMAP_PAGES, { entryLinks: false }) oder je Seite entry: false bzw. entry: '/adresse'
<Sitemap sections={sections} defaultFilter={{ withoutMenuOnly: true }} showPaths={false} />
`}
            pruefen={[
                'Kopf: «Seiten» und «ohne Menüpunkt» mit Zahl, Suchfeld, Umschalter «Alle Seiten» / «Nur ohne Menüpunkt», Sprungleiste',
                'Je Menügruppe ein Abschnitt mit Überschrift und Farbbalken links; verschachtelte Liste',
                'Seiten ohne Menüpunkt: rote Randmarkierung und Kennzeichen mit Text («über Seite», «Ablauf», «Mail/Brief») und Weg',
                '«Klasse» und «Kind» (Adressen mit {…}) öffnen «Klassen und Kinder»; der Hinweis «(öffnet «Klassen und Kinder»)» steht dabei',
                '«Pensen» steht gedämpft mit «geplant», ohne Link',
                '«Protokoll» (hidden) erscheint nicht',
                'Suche nach «kind» oder «/zugang» findet Name bzw. Adresse; «xyz» zeigt «Keine Treffer.»',
                'Handy 390 px: Adressen brechen um, kein waagrechtes Scrollen; hell, dunkel und hoher Kontrast lesbar',
            ]}
        />
    );
}
