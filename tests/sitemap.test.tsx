import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { buildSitemap, countSitemap, filterSitemap, Sitemap, type NavGroup, type SitemapPage } from '../src';
import { expectAccessible } from './a11y';

/* Sitemap (#206): erfundene Menüdaten. */

const MENUE: NavGroup[] = [
    { id: 'start', label: 'Start', href: '/' },
    {
        id: 'personen',
        label: 'Personen',
        color: 'var(--chart-2)',
        items: [
            { id: 'klassen', label: 'Klassen und Kinder', href: '/klassen' },
            {
                id: 'lp',
                label: 'Lehrpersonen',
                items: [
                    { id: 'lp-liste', label: 'Alle Lehrpersonen', href: '/lehrpersonen' },
                    { id: 'lp-pensen', label: 'Pensen', href: '/pensen', planned: true },
                ],
            },
        ],
    },
    { id: 'verwaltung', label: 'Verwaltung', items: [{ id: 'admin', label: 'Administration', href: '/admin' }] },
];

const SEITEN: Record<string, SitemapPage[]> = {
    klassen: [{ path: '/kinder/{kind}', label: 'Kind', reach: 'link', via: 'Klassen und Kinder › Klasse › Kind' }],
    admin: [
        { path: '/admin/uebersicht', label: 'Administration', reach: 'menu' },
        { path: '/zugang/{token}', label: 'Zugang ohne Konto', reach: 'mail', via: 'Einladung per Mail' },
        { path: '/admin/neu', label: 'Neues Konto', reach: 'flow' },
        { path: '/admin/protokoll', label: 'Protokoll', reach: 'link', hidden: true },
    ],
    // Menüpunkt ist für diese Person nicht sichtbar (nicht in MENUE): Seite fällt weg (S3)
    geheim: [{ path: '/geheim/detail', label: 'Geheim', reach: 'link' }],
};

describe('buildSitemap (#206)', () => {
    const sections = buildSitemap(MENUE, SEITEN);

    it('Reihenfolge wie das Menü, Untermenüs rekursiv, Farbe der Gruppe', () => {
        expect(sections.map((s) => s.id)).toEqual(['start', 'personen', 'verwaltung']);
        expect(sections[0].nodes[0]).toMatchObject({ id: 'start', href: '/', reach: 'menu' });
        expect(sections[1].color).toBe('var(--chart-2)');
        const lp = sections[1].nodes[1];
        expect(lp.href).toBeUndefined();
        expect(lp.children.map((c) => c.id)).toEqual(['lp-liste', 'lp-pensen']);
    });

    it('Seiten ohne Menüpunkt werden Kinder; Platzhalter nie Link; echte Adresse eines Menüpunkts', () => {
        const kind = sections[1].nodes[0].children[0];
        expect(kind).toMatchObject({ label: 'Kind', reach: 'link', path: '/kinder/{kind}' });
        expect(kind.href).toBeUndefined();
        const admin = sections[2].nodes[0];
        expect(admin).toMatchObject({ href: '/admin', path: '/admin/uebersicht' });
        expect(admin.children.map((c) => c.label)).toEqual(['Zugang ohne Konto', 'Neues Konto']);
        expect(admin.children[1].href).toBe('/admin/neu');
    });

    it('geplant ohne Link; versteckte Seiten und Seiten unter unsichtbaren Menüpunkten fallen weg', () => {
        const pensen = sections[1].nodes[1].children[1];
        expect(pensen.planned).toBe(true);
        expect(pensen.href).toBeUndefined();
        const alle = JSON.stringify(sections);
        expect(alle).not.toContain('Protokoll');
        expect(alle).not.toContain('Geheim');
    });

    it('countSitemap zählt Seiten (ohne geplante und reine Untermenüs) und Seiten ohne Menüpunkt', () => {
        // Start, Klassen, Kind, Alle Lehrpersonen, Administration, Zugang, Neues Konto
        expect(countSitemap(sections)).toEqual({ total: 7, withoutMenu: 3 });
    });

    it('filterSitemap: Suche in Name, Adresse und Weg, ohne Akzente; nur ohne Menüpunkt', () => {
        expect(countSitemap(filterSitemap(sections, { query: 'ZUGANG' })).total).toBe(1);
        expect(countSitemap(filterSitemap(sections, { query: '/kinder' })).total).toBe(1);
        expect(countSitemap(filterSitemap(sections, { query: 'einladung' })).total).toBe(1);
        expect(countSitemap(filterSitemap(sections, { query: 'lehrpersonen' })).total).toBe(1);
        const ohne = filterSitemap(sections, { withoutMenuOnly: true });
        expect(countSitemap(ohne)).toEqual({ total: 3, withoutMenu: 3 });
        expect(ohne.map((s) => s.id)).toEqual(['personen', 'verwaltung']);
        expect(filterSitemap(sections, { query: 'xyz' })).toEqual([]);
    });
});

describe('Sitemap (#206)', () => {
    afterEach(() => document.documentElement.classList.remove('dark'));

    it('zeigt Kennzahlen, Abschnitte, Kennzeichen mit Text und Links', () => {
        render(<Sitemap sections={buildSitemap(MENUE, SEITEN)} />);
        expect(screen.getByRole('heading', { level: 2, name: 'Personen' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Klassen und Kinder' })).toHaveAttribute('href', '/klassen');
        // Adresse mit Platzhalter: der Link führt auf den Menüpunkt davor und sagt es (#465)
        const kind = screen.getByRole('link', { name: 'Kind' });
        expect(kind).toHaveAttribute('href', '/klassen');
        expect(kind).toHaveAccessibleDescription(expect.stringContaining('öffnet «Klassen und Kinder»'));
        expect(screen.getByText('über Seite')).toBeInTheDocument();
        expect(screen.getByText('Mail/Brief')).toBeInTheDocument();
        expect(screen.getByText('Ablauf')).toBeInTheDocument();
        expect(screen.getByText('geplant')).toBeInTheDocument();
        expect(screen.getByText('/kinder/{kind}')).toHaveAttribute('translate', 'no');
        const zahlen = screen.getByText('Seiten').closest('dl') as HTMLElement;
        expect(within(zahlen).getByText('7')).toBeInTheDocument();
        expect(within(zahlen).getByText('3')).toBeInTheDocument();
    });

    it('Suche und Filter; «Keine Treffer.»', async () => {
        const user = userEvent.setup();
        render(<Sitemap sections={buildSitemap(MENUE, SEITEN)} />);
        await user.click(screen.getByRole('button', { name: 'Nur ohne Menüpunkt' }));
        expect(screen.queryByRole('link', { name: 'Alle Lehrpersonen' })).not.toBeInTheDocument();
        expect(screen.getByText('3 Seiten gefunden')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Alle Seiten' }));
        await user.type(screen.getByRole('searchbox', { name: 'Seiten suchen' }), 'xyz');
        expect(screen.getByText('Keine Treffer.')).toBeInTheDocument();
    });

    it('linkComponent des Moduls wird für Links genutzt', () => {
        const Link = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) => (
            <a href={href} className={className} data-modul-link="">
                {children}
            </a>
        );
        render(<Sitemap sections={buildSitemap(MENUE, SEITEN)} linkComponent={Link} />);
        const abschnitt = screen.getByRole('region', { name: 'Start' });
        expect(within(abschnitt).getByRole('link', { name: 'Start' })).toHaveAttribute('data-modul-link');
    });

    it('axe ohne Befund, hell und dunkel', async () => {
        const { container } = render(<Sitemap sections={buildSitemap(MENUE, SEITEN)} />);
        await expectAccessible(container, 'Sitemap hell');
        document.documentElement.classList.add('dark');
        await expectAccessible(container, 'Sitemap dunkel');
    });
});
