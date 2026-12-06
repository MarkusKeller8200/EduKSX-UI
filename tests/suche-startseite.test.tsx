import { fireEvent, render, screen } from '@testing-library/react';
import { CommandPaletteButton, Dock, ProgressRing, Tile, TileGrid, TrendLine, filterCommands, type CommandItem } from '../src';
import { checkA11y } from './a11y';

const blocking = async (el: Element) => (await checkA11y(el)).blocking.map((v) => v.id);

describe('Suche und Befehle (DS23, #108)', () => {
    const run = vi.fn();
    const items: CommandItem[] = [
        { id: 'a', group: 'Aktionen', label: 'Neue Absenz erfassen', suggested: true, onSelect: run },
        { id: 'p1', group: 'Personen', label: 'Muster Anna', hint: '2a', onSelect: run },
        { id: 'p2', group: 'Personen', label: 'Beispiel Ben', keywords: 'lehrperson', onSelect: run },
    ];

    it('filtert nach allen Wörtern, ohne Eingabe nur Vorschläge', () => {
        expect(filterCommands(items, '').map((i) => i.id)).toEqual(['a']);
        expect(filterCommands(items, 'muster 2a').map((i) => i.id)).toEqual(['p1']);
        expect(filterCommands(items, 'lehrperson').map((i) => i.id)).toEqual(['p2']);
        expect(filterCommands(items, 'xyz')).toEqual([]);
    });

    it('öffnet mit Ctrl+K und /, nicht beim Schreiben; Tastatur wählt und führt aus', async () => {
        render(
            <>
                <input aria-label="Feld" />
                <CommandPaletteButton items={items} />
            </>,
        );
        fireEvent.keyDown(screen.getByLabelText('Feld'), { key: '/' });
        expect(screen.queryByRole('combobox')).toBeNull();
        fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
        const box = screen.getByRole('combobox', { name: 'Suchen oder Befehl eingeben' });
        expect(await blocking(document.body)).toEqual([]);
        fireEvent.change(box, { target: { value: 'personen' } });
        expect(screen.getAllByRole('option')).toHaveLength(2);
        fireEvent.keyDown(box, { key: 'ArrowDown' });
        expect(screen.getByRole('option', { name: /Beispiel Ben/ })).toHaveAttribute('aria-selected', 'true');
        fireEvent.keyDown(box, { key: 'Enter' });
        await new Promise((r) => setTimeout(r, 1));
        expect(run).toHaveBeenCalledTimes(1);
    });
});

describe('Startseite (DS24, #109)', () => {
    it('Kacheln, Dock und Cockpit ohne blockierende Befunde, Werte als Text', async () => {
        const { container } = render(
            <main>
                <TileGrid label="Heute">
                    <Tile title="Termin" href="#t">
                        Konvent
                    </Tile>
                    <Tile title="Stempeluhr" action={<button type="button">Ausstempeln</button>}>
                        06:42
                    </Tile>
                </TileGrid>
                <Dock preview actions={[{ label: 'Start', icon: <span />, href: '#', current: true }]} />
                <ProgressRing value={82} label="Stellenplan" />
                <TrendLine label="Arbeitszeit" values={[8, 9]} target={8.4} unit="h" />
            </main>,
        );
        expect(screen.getByRole('link', { name: 'Termin' })).toBeInTheDocument();
        expect(screen.getByRole('navigation', { name: 'Hauptaktionen' })).toBeInTheDocument();
        expect(screen.getByText('82 %')).toBeInTheDocument();
        expect(screen.getByText(/Soll 8.4 h/)).toBeInTheDocument();
        expect(await blocking(container)).toEqual([]);
    });
});
