import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Breadcrumbs, Button, clampSize, Collapsible, ContextMenu, DropdownMenu, MoreMenu, NavMenu, orderMenuItems, pageRange, Pagination, Sheet, SideNav, SplitView, Stepper, stepState, Tabs, Toggle, ToggleGroup, type MenuItem } from '../src';
import { navMenuFit } from '../src/components/menu';
import { expectAccessible } from './a11y';

const items = (fn = vi.fn()): MenuItem[] => [
    { id: 'loeschen', label: 'Löschen', destructive: true, onSelect: () => fn('loeschen') },
    { id: 'oeffnen', label: 'Öffnen', onSelect: () => fn('oeffnen') },
    { id: 'kopieren', label: 'Kopieren', onSelect: () => fn('kopieren') },
];

describe('Navigation & Aufbau aus dem INTRANET (#136)', () => {
    it('Menü: Gefährliches zuletzt mit Trennlinie', () => {
        const o = orderMenuItems(items());
        expect(o.map((i) => i.id)).toEqual(['oeffnen', 'kopieren', 'loeschen']);
        expect(o[2].separatorBefore).toBe(true);
    });

    it('Aktionsmenü: Pfeil runter öffnet, Pfeiltasten, Anfangsbuchstabe, Enter wählt, Fokus zurück', async () => {
        const user = userEvent.setup();
        const fn = vi.fn();
        render(<DropdownMenu trigger="Aktionen" label="Aktionen" items={items(fn)} />);
        const knopf = screen.getByRole('button', { name: 'Aktionen' });
        expect(knopf).toHaveAttribute('aria-haspopup', 'menu');
        knopf.focus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menu', { name: 'Aktionen' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Öffnen' })).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitem', { name: 'Kopieren' })).toHaveFocus();
        await user.keyboard('{End}');
        expect(screen.getByRole('menuitem', { name: 'Löschen' })).toHaveFocus();
        await user.keyboard('ö');
        expect(screen.getByRole('menuitem', { name: 'Öffnen' })).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(fn).toHaveBeenCalledWith('oeffnen');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(knopf).toHaveFocus();
        await user.click(knopf);
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(knopf).toHaveFocus();
    });

    it('Knopf «…» und Kontextmenü (Rechtsklick, Shift+F10) zeigen dieselben Aktionen', async () => {
        const user = userEvent.setup();
        render(
            <ContextMenu items={items()} label="Aktionen zu Zeile">
                <button type="button">Zeile</button>
                <MoreMenu items={items()} />
            </ContextMenu>,
        );
        await user.click(screen.getByRole('button', { name: 'Weitere Aktionen' }));
        expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Öffnen', 'Kopieren', 'Löschen']);
        await user.keyboard('{Escape}');
        fireEvent.contextMenu(screen.getByRole('button', { name: 'Zeile' }), { clientX: 10, clientY: 10 });
        expect(screen.getByRole('menu', { name: 'Aktionen zu Zeile' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        screen.getByRole('button', { name: 'Zeile' }).focus();
        await user.keyboard('{Shift>}{F10}{/Shift}');
        expect(screen.getByRole('menuitem', { name: 'Öffnen' })).toHaveFocus();
    });

    it('Breadcrumbs: aktuelle Seite markiert, erster Eintrag öffnet das Menü', async () => {
        const menue = vi.fn();
        render(<Breadcrumbs items={[{ label: 'Begriffe' }, { label: 'Planung', href: '#a' }, { label: 'Neu' }]} onMenu={menue} />);
        expect(screen.getByRole('navigation', { name: 'Pfad' })).toBeInTheDocument();
        expect(screen.getByText('Neu')).toHaveAttribute('aria-current', 'page');
        await userEvent.click(screen.getByRole('button', { name: 'Begriffe' }));
        expect(menue).toHaveBeenCalled();
    });

    it('Breadcrumbs (#216): mittlere Einträge ohne widersprüchliche Grundklasse, «…» nur auf dem Handy', () => {
        const { container } = render(<Breadcrumbs items={[{ label: 'A', href: '#a' }, { label: 'B', href: '#b' }, { label: 'C', href: '#c' }, { label: 'D' }]} />);
        const eintraege = Array.from(container.querySelectorAll('[data-slot="breadcrumb-item"]'));
        expect(eintraege).toHaveLength(4);
        for (const li of eintraege.slice(1, 3)) {
            const klassen = li.className.split(' ');
            expect(klassen).toContain('hidden');
            expect(klassen).toContain('sm:inline-flex');
            expect(klassen).not.toContain('inline-flex');
        }
        for (const li of [eintraege[0], eintraege[3]]) {
            expect(li.className.split(' ')).not.toContain('hidden');
        }
        const auslassung = container.querySelector('[data-slot="breadcrumb-ellipsis"]');
        expect(auslassung?.className.split(' ')).toContain('sm:hidden');
    });

    it('Seitenleiste: aktiver Eintrag, Untermenü aufklappbar', async () => {
        render(<SideNav current="b1" groups={[{ id: 's', label: 'Start', href: '#s' }, { id: 'b', label: 'Begriffe', items: [{ id: 'b1', label: 'Alle', href: '#b1' }] }]} />);
        expect(screen.getByRole('link', { name: 'Alle' })).toHaveAttribute('aria-current', 'page');
        const gruppe = screen.getByRole('button', { name: 'Begriffe' });
        expect(gruppe).toHaveAttribute('aria-expanded', 'true');
        await userEvent.click(gruppe);
        expect(screen.queryByRole('link', { name: 'Alle' })).not.toBeInTheDocument();
    });

    it('Seitenpanel: Titel, Schliessen-Knopf, Esc', async () => {
        function T() {
            const [o, setO] = useState(false);
            return (
                <>
                    <Button onClick={() => setO(true)}>Details</Button>
                    <Sheet open={o} onOpenChange={setO} title="Begriff">Inhalt</Sheet>
                </>
            );
        }
        render(<T />);
        await userEvent.click(screen.getByRole('button', { name: 'Details' }));
        expect(screen.getByRole('dialog', { name: 'Begriff' })).toHaveAttribute('data-side', 'right');
        await userEvent.click(screen.getByRole('button', { name: 'Schliessen' }));
        expect(screen.queryByText('Inhalt')).not.toBeInTheDocument();
    });

    it('Reiter: Pfeiltasten überspringen gesperrte, Pos1/Ende', async () => {
        const user = userEvent.setup();
        render(<Tabs label="Bereiche" tabs={[{ id: 'a', title: 'A', content: 'Inhalt A' }, { id: 'b', title: 'B', disabled: true, content: 'B' }, { id: 'c', title: 'C', content: 'Inhalt C' }]} />);
        const [a, b, c] = screen.getAllByRole('tab');
        expect(b).toHaveAttribute('aria-disabled', 'true');
        a.focus();
        await user.keyboard('{ArrowRight}');
        expect(c).toHaveFocus();
        expect(c).toHaveAttribute('aria-selected', 'true');
        await user.keyboard('{Home}');
        expect(a).toHaveFocus();
        await user.keyboard('{End}');
        expect(c).toHaveFocus();
        await user.click(b);
        expect(c).toHaveAttribute('aria-selected', 'true');
    });

    it('Seitenweise: Lücken mit «…», aktuelle Seite markiert', async () => {
        expect(pageRange(1, 3)).toEqual([1, 2, 3]);
        expect(pageRange(5, 12)).toEqual([1, '…', 4, 5, 6, '…', 12]);
        expect(pageRange(2, 12)).toEqual([1, 2, 3, '…', 12]);
        expect(pageRange(4, 12)).toEqual([1, 2, 3, 4, 5, '…', 12]);
        const fn = vi.fn();
        render(<Pagination page={1} pageCount={12} onPageChange={fn} />);
        expect(screen.getByRole('button', { name: 'Seite 1' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('button', { name: /Zurück/ })).toBeDisabled();
        await userEvent.click(screen.getByRole('button', { name: /Weiter/ }));
        expect(fn).toHaveBeenCalledWith(2);
    });

    it('Schrittanzeige: Zustände auch als Text', () => {
        expect([0, 1, 2].map((i) => stepState(i, 1))).toEqual(['erledigt', 'aktuell', 'offen']);
        render(<Stepper current={1} steps={[{ id: 'a', title: 'Wählen' }, { id: 'b', title: 'Prüfen' }, { id: 'c', title: 'Fertig' }]} />);
        const li = screen.getAllByRole('listitem');
        expect(li[1]).toHaveAttribute('aria-current', 'step');
        expect(li[0]).toHaveTextContent('Schritt 1 von 3, erledigt');
        expect(li[2]).toHaveTextContent('offen');
    });

    it('Umschaltgruppe, Toggle und Collapsible melden ihren Zustand', async () => {
        const wahl = vi.fn();
        const an = vi.fn();
        render(
            <>
                <ToggleGroup label="Ansicht" value="a" onChange={wahl} options={[{ value: 'a', label: 'Liste' }, { value: 'b', label: 'Karten' }]} />
                <Toggle pressed={false} onPressedChange={an}>Nur meine</Toggle>
                <Collapsible title="Mehr">Inhalt</Collapsible>
            </>,
        );
        expect(screen.getByRole('button', { name: 'Liste' })).toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(screen.getByRole('button', { name: 'Karten' }));
        expect(wahl).toHaveBeenCalledWith('b');
        await userEvent.click(screen.getByRole('button', { name: 'Nur meine' }));
        expect(an).toHaveBeenCalledWith(true);
        const mehr = screen.getByRole('button', { name: 'Mehr' });
        expect(mehr).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(mehr);
        expect(mehr).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('Inhalt')).toBeVisible();
    });

    it('Geteilte Ansicht: Trennlinie mit Tastatur, Grenzen, zurück auf Vorgabe', async () => {
        expect(clampSize(95, 20, 80)).toBe(80);
        const user = userEvent.setup();
        render(<SplitView start="Liste" end="Details" defaultSize={40} min={20} max={70} step={2} />);
        const s = screen.getByRole('separator');
        expect(s).toHaveAttribute('aria-valuenow', '40');
        s.focus();
        await user.keyboard('{ArrowRight}');
        expect(s).toHaveAttribute('aria-valuenow', '42');
        await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
        expect(s).toHaveAttribute('aria-valuenow', '32');
        await user.keyboard('{End}');
        expect(s).toHaveAttribute('aria-valuenow', '70');
        await user.keyboard('{Home}');
        expect(s).toHaveAttribute('aria-valuenow', '20');
        await user.dblClick(s);
        expect(s).toHaveAttribute('aria-valuenow', '40');
    });
});

describe('Befunde aus der Abnahme, Gruppe 2', () => {
    it('Gefährliches im Menü trägt die Fehlertext-Farbe, nicht die Flächenfarbe (#307)', async () => {
        const user = userEvent.setup();
        render(<DropdownMenu trigger="Aktionen" label="Aktionen" items={[{ id: 'weg', label: 'Löschen', destructive: true, onSelect: () => {} }]} />);
        await user.click(screen.getByRole('button', { name: 'Aktionen' }));
        const eintrag = screen.getByRole('menuitem', { name: 'Löschen' });
        expect(eintrag).toHaveClass('text-destructive-foreground');
        expect(eintrag).not.toHaveClass('text-destructive');
    });

    it('Navigationsmenü rückt die Liste ins Fenster, wenn sie rechts hinausragt (#308)', async () => {
        const user = userEvent.setup();
        const breite = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(360);
        const lage = vi.spyOn(HTMLUListElement.prototype, 'getBoundingClientRect');
        const gruppen = [{ id: 'v', label: 'Verwaltung', items: [{ id: 'k', label: 'Konten', href: '#k' }] }];
        const liste = () => screen.getByRole('link', { name: 'Konten' }).closest('ul')!;
        try {
            lage.mockReturnValue({ right: 420 } as DOMRect);
            render(<NavMenu groups={gruppen} />);
            const knopf = screen.getByRole('button', { name: 'Verwaltung' });
            await user.click(knopf);
            expect(liste().style.left).toBe('-68px');
            await user.click(knopf);
            lage.mockReturnValue({ right: 300 } as DOMRect);
            await user.click(knopf);
            expect(liste().style.left).toBe('');
        } finally {
            breite.mockRestore();
            lage.mockRestore();
        }
    });

    it('Menü oben: wie viele Einträge neben «Mehr» passen (#416)', () => {
        expect(navMenuFit([100, 100, 100], 80, 308)).toBe(3);
        expect(navMenuFit([100, 100, 100], 80, 307)).toBe(2);
        expect(navMenuFit([100, 100, 100], 80, 200)).toBe(1);
        expect(navMenuFit([100, 100, 100], 80, 60)).toBe(0);
    });

    it('Menü oben: «Mehr» zeigt den Rest mit Untereinträgen und schliesst mit Esc (#416)', async () => {
        const user = userEvent.setup();
        const breite = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(250);
        const lage = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 100, right: 100 } as DOMRect);
        const gruppen = [
            { id: 'a', label: 'Start', href: '#a' },
            { id: 'b', label: 'Klassen', href: '#b' },
            { id: 'c', label: 'Verwaltung', items: [{ id: 'k', label: 'Konten', href: '#k' }] },
        ];
        try {
            const { container } = render(<NavMenu groups={gruppen} current="k" variant="flaeche" overflow="more" />);
            const mehr = screen.getByRole('button', { name: 'Mehr · 2' });
            expect(mehr).toHaveClass('bg-primary');
            expect(screen.queryByRole('link', { name: 'Klassen' })).toBeNull();
            await user.click(mehr);
            expect(screen.getByRole('link', { name: 'Klassen' })).toBeInTheDocument();
            expect(within(screen.getByRole('list', { name: 'Verwaltung' })).getByRole('link', { name: 'Konten' })).toHaveAttribute('aria-current', 'page');
            await expectAccessible(container);
            await user.keyboard('{Escape}');
            expect(mehr).toHaveAttribute('aria-expanded', 'false');
            expect(mehr).toHaveFocus();
        } finally {
            breite.mockRestore();
            lage.mockRestore();
        }
    });
});
