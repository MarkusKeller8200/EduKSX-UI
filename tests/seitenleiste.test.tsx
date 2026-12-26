import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
    clampNavWidth,
    NAV_COLLAPSED_KEY,
    NAV_WIDTH,
    NAV_WIDTH_KEY,
    setSidebarOverlay,
    sidebarOverlaySetting,
    SideNav,
    SideNavUser,
    SideNavVersion,
    SidebarLayout,
    swipeDirection,
    type NavGroup,
} from '../src';

/* Seitenleiste aus dem Menü des INTRANET (KONZEPT-BAUSTEINE 2.17a, DS31, #174). Erfundene Bereiche. */

const GRUPPEN: NavGroup[] = [
    { id: 'a', label: 'Personen', color: 'var(--chart-2)', items: [{ id: 'a1', label: 'Liste', href: '#a1' }] },
    {
        id: 'b',
        label: 'Unterricht',
        color: 'var(--chart-3)',
        items: [
            { id: 'b1', label: 'Stundenplan', href: '#b1' },
            {
                id: 'b2',
                label: 'Fachanwendungen',
                items: [
                    { id: 'b2a', label: 'Lernplattform', href: '#b2a', collapse: true },
                    { id: 'b2b', label: 'Bibliothek', href: 'https://example.org', external: 'tab' },
                ],
            },
            { id: 'b3', label: 'Geräte', href: '#b3', planned: true },
        ],
    },
    { id: 'c', label: 'Einstellungen', href: '#c' },
];

beforeEach(() => window.localStorage.clear());
afterEach(() => window.localStorage.clear());

describe('Seitenleiste (#174)', () => {
    it('Druck (#362): Seitenleiste und Pfad-Leiste erscheinen nicht auf dem Papier', () => {
        const { container } = render(
            <SidebarLayout forceMode="desk" nav={<SideNav groups={GRUPPEN} />}>
                Inhalt
            </SidebarLayout>,
        );
        for (const teil of ['sidebar', 'sidebar-topbar']) expect(container.querySelector(`[data-slot="${teil}"]`)).toHaveAttribute('data-print', 'hide');
    });

    it('Variante Schlicht (#362): Untergruppen als Zwischentitel, Hauptmenüs klappen, keine Farbe je Gruppe', async () => {
        const user = userEvent.setup();
        const { container } = render(<SideNav groups={GRUPPEN} current="b2a" variant="schlicht" />);
        expect(container.querySelector('[data-slot="side-nav"]')).toHaveAttribute('data-variant', 'schlicht');
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'false');
        const kopf = screen.getByRole('button', { name: 'Unterricht' });
        expect(kopf).toHaveAttribute('aria-expanded', 'true');
        expect(screen.queryByRole('button', { name: 'Fachanwendungen' })).not.toBeInTheDocument();
        const unter = screen.getByRole('list', { name: 'Fachanwendungen' });
        const aktiv = within(unter).getByRole('link', { name: 'Lernplattform' });
        expect(aktiv).toHaveAttribute('aria-current', 'page');
        expect(aktiv.getAttribute('style')).not.toContain('--chart');
        await user.click(kopf);
        expect(screen.queryByRole('link', { name: 'Lernplattform' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /enthält die aktuelle Seite/ })).toBeInTheDocument();
    });

    it('Varianten: Balken als Vorgabe, Fläche auf Wunsch; Farbe aus dem Token', () => {
        const { container, rerender } = render(<SideNav groups={GRUPPEN} />);
        expect(container.querySelector('[data-slot="side-nav"]')).toHaveAttribute('data-variant', 'balken');
        rerender(<SideNav groups={GRUPPEN} variant="flaeche" />);
        expect(container.querySelector('[data-slot="side-nav"]')).toHaveAttribute('data-variant', 'flaeche');
        expect(container.querySelector<HTMLElement>('[data-gruppe="a"]')?.style.getPropertyValue('--nav-farbe')).toBe('var(--chart-2)');
    });

    it('Gruppe mit der aktuellen Seite offen; zugeklappt zeigt sie einen Punkt mit Text', async () => {
        render(<SideNav groups={GRUPPEN} current="b1" />);
        const gruppe = screen.getByRole('button', { name: 'Unterricht' });
        expect(gruppe).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(gruppe);
        expect(screen.getByRole('button', { name: /Unterricht.*enthält die aktuelle Seite/ })).toHaveAttribute('aria-expanded', 'false');
    });

    it('Steuerung: alle auf- und zuklappen', async () => {
        render(<SideNav groups={GRUPPEN} />);
        await userEvent.click(screen.getByRole('button', { name: 'Alle Menüs aufklappen' }));
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: 'Unterricht' })).toHaveAttribute('aria-expanded', 'true');
        await userEvent.click(screen.getByRole('button', { name: 'Alle Menüs zuklappen' }));
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('«Nur ein Menü offen»: Aufklappen klappt die anderen zu', async () => {
        render(<SideNav groups={GRUPPEN} current="b1" />);
        const schalter = screen.getByRole('button', { name: 'Nur ein Menü offen' });
        await userEvent.click(schalter);
        expect(schalter).toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(screen.getByRole('button', { name: 'Personen' }));
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('button', { name: /^Unterricht/ })).toHaveAttribute('aria-expanded', 'false');
    });

    it('Zustand bleibt am Bildschirm gemerkt, auf dem Handy nicht', async () => {
        const { unmount } = render(<SideNav groups={GRUPPEN} storageKey="test" />);
        await userEvent.click(screen.getByRole('button', { name: 'Personen' }));
        unmount();
        expect(JSON.parse(window.localStorage.getItem('eduksx:nav:test') ?? '{}').offen).toEqual({ a: true });
        const zweit = render(<SideNav groups={GRUPPEN} storageKey="test" />);
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'true');
        zweit.unmount();
        render(<SideNav groups={GRUPPEN} storageKey="test" mobile />);
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('Dritte Ebene, «geplant» und externe Links', async () => {
        render(<SideNav groups={GRUPPEN} current="b1" />);
        expect(screen.getByRole('link', { name: /Geräte.*geplant/ })).toHaveAttribute('data-planned');
        const unter = screen.getByRole('button', { name: 'Fachanwendungen' });
        expect(unter).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(unter);
        const extern = screen.getByRole('link', { name: /Bibliothek.*öffnet in neuem Tab/ });
        expect(extern).toHaveAttribute('target', '_blank');
        expect(extern).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('Eingeklappt (#362): ein Eintrag je Hauptmenü, Seiten öffnen sich daneben', async () => {
        const user = userEvent.setup();
        const gewaehlt: string[] = [];
        const gruppen = GRUPPEN.map((g) => (g.id === 'b' ? { ...g, short: 'Schule' } : g));
        render(<SideNav groups={gruppen} iconOnly current="b1" onNavigate={(l) => gewaehlt.push(l.id)} />);
        const nav = screen.getByRole('navigation', { name: 'Hauptmenü' });
        expect(within(nav).getAllByRole('listitem')).toHaveLength(3);
        expect(screen.queryByRole('link', { name: 'Stundenplan' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Einstellungen' })).toHaveAttribute('href', '#c');
        // Sichtbares Kurzwort und voller Name stehen beide im Namen
        const knopf = screen.getByRole('button', { name: /Schule.*Unterricht.*enthält die aktuelle Seite/ });
        expect(screen.getByText('Schule')).toBeVisible();
        await user.click(knopf);
        expect(knopf).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('link', { name: 'Stundenplan' })).toHaveFocus();
        expect(within(screen.getByRole('list', { name: 'Fachanwendungen' })).getByRole('link', { name: 'Lernplattform' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(knopf).toHaveFocus();
        expect(knopf).toHaveAttribute('aria-expanded', 'false');
        await user.click(knopf);
        await user.click(screen.getByRole('link', { name: 'Lernplattform' }));
        expect(gewaehlt).toEqual(['b2a']);
        expect(screen.queryByRole('link', { name: 'Lernplattform' })).not.toBeInTheDocument();
        await user.click(knopf);
        await user.click(document.body);
        expect(knopf).toHaveAttribute('aria-expanded', 'false');
    });

    it('Eingeklappt (#362): mit Kurzwort als Vorgabe, nur Symbole mit collapsedText={false}', () => {
        const rahmen = (text?: boolean) => (
            <SidebarLayout forceMode="desk" collapsed collapsedText={text} nav={<SideNav groups={GRUPPEN} />}>
                Inhalt
            </SidebarLayout>
        );
        const { container, rerender } = render(rahmen());
        const leiste = () => container.querySelector<HTMLElement>('[data-slot="sidebar"]')!;
        expect(leiste().style.width).toBe('96px');
        expect(container.querySelector('[data-slot="side-nav"]')).toHaveAttribute('data-icon-text');
        rerender(rahmen(false));
        expect(leiste().style.width).toBe('56px');
        expect(container.querySelector('[data-slot="side-nav"]')).not.toHaveAttribute('data-icon-text');
        expect(screen.getByRole('button', { name: 'Personen' })).toHaveAttribute('title', 'Personen');
    });

    it('Version-Box: Version, Commit, Stufe, Link', () => {
        render(<SideNavVersion version="0.9.0" build="abc1234" stage="Developer Release" note="Prototyp" href="/versionen" />);
        const box = screen.getByRole('link', { name: /Version 0\.9\.0.*abc1234.*Developer Release.*Prototyp/ });
        expect(box).toHaveAttribute('href', '/versionen');
    });

    it('Person: Menü mit Profil und Abmelden', async () => {
        render(<SideNavUser name="Alex Muster" items={[{ id: 'ab', label: 'Abmelden', onSelect: () => undefined }]} />);
        expect(screen.getByText('AM')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: /Alex Muster/ }));
        expect(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Abmelden' })).toBeInTheDocument();
    });

    it('Person: Profilbild mit Rückfall auf Initialen, Kopf des Menüs mit E-Mail und Rolle (#379)', async () => {
        const { container } = render(<SideNavUser name="Alex Muster" image="/bild.png" email="alex@schule.example" role="Lehrperson" items={[{ id: 'ab', label: 'Abmelden', onSelect: () => undefined }]} />);
        const bild = container.querySelector('img')!;
        expect(bild).toHaveAttribute('src', '/bild.png');
        fireEvent.error(bild);
        expect(screen.getByText('AM')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: /Alex Muster/ }));
        const menue = screen.getByRole('menu', { name: 'Menü für Alex Muster' });
        expect(menue).toHaveAccessibleDescription(/Alex Muster.*alex@schule\.example.*Rolle: Lehrperson/);
        // Der Kopf ist kein Menüeintrag
        expect(within(menue).queryByText('alex@schule.example')).toBeNull();
        expect(within(menue).getAllByRole('menuitem')).toHaveLength(1);
    });

    it('Rahmen Desktop: Ctrl+B klappt ein, Breite mit Pfeiltasten und Doppelklick', async () => {
        render(
            <SidebarLayout forceMode="desk" nav={<SideNav groups={GRUPPEN} current="b1" />}>
                Inhalt
            </SidebarLayout>,
        );
        const trenn = screen.getByRole('separator', { name: 'Breite der Seitenleiste' });
        expect(trenn).toHaveAttribute('aria-valuenow', String(NAV_WIDTH.default));
        fireEvent.keyDown(trenn, { key: 'ArrowRight' });
        expect(trenn).toHaveAttribute('aria-valuenow', String(NAV_WIDTH.default + 16));
        expect(window.localStorage.getItem(NAV_WIDTH_KEY)).toBe(String(NAV_WIDTH.default + 16));
        fireEvent.doubleClick(trenn);
        expect(trenn).toHaveAttribute('aria-valuenow', String(NAV_WIDTH.default));
        act(() => {
            fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
        });
        expect(window.localStorage.getItem(NAV_COLLAPSED_KEY)).toBe('ja');
        expect(screen.queryByRole('separator')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Menü ausklappen' })).toBeInTheDocument();
    });

    it('Rahmen Handy: Seitenpanel, Wahl schliesst es', async () => {
        render(
            <SidebarLayout forceMode="mobile" nav={<SideNav groups={GRUPPEN} current="b1" />}>
                Inhalt
            </SidebarLayout>,
        );
        await userEvent.click(screen.getByRole('button', { name: 'Menü öffnen' }));
        const panel = screen.getByRole('dialog', { name: 'Menü' });
        await userEvent.click(within(panel).getByRole('link', { name: 'Stundenplan' }));
        expect(screen.queryByRole('dialog', { name: 'Menü' })).not.toBeInTheDocument();
    });

    it('Breadcrumbs bleiben stehen (#181): Leiste klebt mit dem Abstand der Seitenleiste', () => {
        const { container } = render(
            <SidebarLayout forceMode="desk" top="4rem" nav={<SideNav groups={GRUPPEN} current="b1" />} topbar={<span>Pfad</span>}>
                Inhalt
            </SidebarLayout>,
        );
        const leiste = container.querySelector<HTMLElement>('[data-slot="sidebar-topbar"]')!;
        expect(leiste).toHaveClass('sticky');
        expect(leiste.style.top).toBe('4rem');
        expect(leiste.className).toContain('z-(--layer-raised)');
    });

    it('Hilfen: Breite begrenzen, Wischrichtung, Einstellung überlagernd', () => {
        expect(clampNavWidth(100)).toBe(200);
        expect(clampNavWidth(999)).toBe(480);
        expect(swipeDirection(80, 10, 300)).toBe('open');
        expect(swipeDirection(-80, 10, 300)).toBe('close');
        expect(swipeDirection(80, 60, 300)).toBeNull();
        expect(swipeDirection(80, 0, 900)).toBeNull();
        expect(sidebarOverlaySetting()).toBe('aus');
        setSidebarOverlay('schmal');
        expect(sidebarOverlaySetting()).toBe('schmal');
    });
});
