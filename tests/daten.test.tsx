import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
    Accordion,
    Avatar,
    Badge,
    BarChart,
    CodeBlock,
    copyText,
    countText,
    DataTable,
    DonutChart,
    filterRows,
    formatChange,
    formatTimelineDate,
    GlossaryProvider,
    initials,
    Item,
    ItemList,
    LineChart,
    matchesFilter,
    MeterBar,
    Metric,
    nextSort,
    percentOf,
    Progress,
    ScrollArea,
    sharePercents,
    sortRows,
    sortTimeline,
    splitTerms,
    Term,
    TermText,
    Timeline,
    toCsv,
    ValueBadge,
    toggleOpen,
    type DataColumn,
    type DataRow,
    type TermEntry,
} from '../src';
import { contrastRatio, defaultColors } from '../src/contrast';
import { lineSegments } from '../src/components/charts';
import { ModuleSymbol } from '../src/components/module-symbol';
import { expectAccessible } from './a11y';

type P = DataRow & { name: string; rolle: string; pensum: number };
const ROWS: P[] = [
    { id: '1', name: 'Zürcher', rolle: 'Lehrperson', pensum: 30 },
    { id: '2', name: 'Muster', rolle: 'ICT', pensum: 80 },
    { id: '3', name: 'Ämmer', rolle: 'Lehrperson', pensum: 100 },
];
const COLS: DataColumn<P>[] = [
    { key: 'name', label: 'Name' },
    { key: 'rolle', label: 'Rolle', type: 'select', options: ['Lehrperson', 'ICT'] },
    { key: 'pensum', label: 'Pensum', type: 'number' },
];

describe('Daten anzeigen aus dem INTRANET (#138)', () => {
    it('Tabelle: Filter, Zahlenvergleich, Suche ohne Akzente', () => {
        expect(matchesFilter(80, '>50', 'number')).toBe(true);
        expect(matchesFilter(30, '>=50', 'number')).toBe(false);
        expect(matchesFilter(1000, "1'000", 'number')).toBe(true);
        expect(matchesFilter('Lehrperson', 'Lehr', 'select')).toBe(false);
        expect(filterRows(ROWS, COLS, 'zurcher', {}).map((r) => r.id)).toEqual(['1']);
        expect(filterRows(ROWS, COLS, '', { rolle: 'Lehrperson', pensum: '>50' }).map((r) => r.id)).toEqual(['3']);
    });

    it('Tabelle: Sortierung in Stufen und CSV', () => {
        expect(sortRows(ROWS, [{ key: 'name', dir: 'asc' }]).map((r) => r.name)).toEqual(['Ämmer', 'Muster', 'Zürcher']);
        expect(sortRows(ROWS, [{ key: 'rolle', dir: 'asc' }, { key: 'pensum', dir: 'desc' }]).map((r) => r.id)).toEqual(['2', '3', '1']);
        let s = nextSort([], 'name', false);
        expect(s).toEqual([{ key: 'name', dir: 'asc' }]);
        s = nextSort(s, 'pensum', true);
        expect(s).toEqual([{ key: 'name', dir: 'asc' }, { key: 'pensum', dir: 'asc' }]);
        s = nextSort(s, 'name', true);
        expect(s[0]).toEqual({ key: 'name', dir: 'desc' });
        expect(nextSort([{ key: 'name', dir: 'desc' }], 'name', false)).toEqual([]);
        expect(toCsv([{ id: 'x', name: 'A;B "C"', rolle: 'ICT', pensum: 5 }], COLS)).toBe('Name;Rolle;Pensum\r\n"A;B ""C""";ICT;5');
    });

    it('Tabelle: Zelle mit Tastatur bearbeiten, Esc bricht ab, Ctrl+Z', async () => {
        function T() {
            const [rows, setRows] = useState(ROWS);
            return <DataTable caption="Personen" columns={COLS} rows={rows} onRowsChange={setRows} />;
        }
        const user = userEvent.setup();
        render(<T />);
        const grid = screen.getByRole('grid');
        const first = within(grid).getAllByRole('gridcell')[0]!;
        first.focus();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        await user.keyboard('9');
        const input = screen.getByRole('textbox', { name: 'Pensum' });
        await user.type(input, '5{Enter}');
        expect(within(grid).getAllByRole('row')[2]).toHaveTextContent('95');
        await user.keyboard('{Control>}z{/Control}');
        expect(within(grid).getAllByRole('row')[2]).toHaveTextContent('30');
        await user.keyboard('{ArrowUp}{Enter}');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('textbox', { name: 'Pensum' })).not.toBeInTheDocument();
    });

    it('Tabelle: Suche zählt, Auswahl aller sichtbaren, Sortierknopf mit aria-sort', async () => {
        const user = userEvent.setup();
        render(<DataTable caption="Personen" columns={COLS} rows={ROWS} selectable />);
        await user.type(screen.getByRole('searchbox', { name: 'In der Tabelle suchen' }), 'lehr');
        expect(screen.getByText('2 von 3 Zeilen')).toBeInTheDocument();
        await user.click(screen.getByRole('checkbox', { name: 'Alle sichtbaren Zeilen auswählen' }));
        expect(screen.getByText(/2 ausgewählt/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /^Name/ }));
        expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
    });

    it('gruppiert, klappt zu und sortiert innerhalb der Gruppe (#274)', async () => {
        const user = userEvent.setup();
        const rows = [
            { id: '1', name: 'B', art: 'Tablet' },
            { id: '2', name: 'C', art: 'Laptop' },
            { id: '3', name: 'A', art: 'Tablet' },
            { id: '4', name: 'D', art: '' },
        ];
        render(<DataTable caption="Geräte" columns={[{ key: 'name', label: 'Name' }, { key: 'art', label: 'Art' }]} rows={rows} groupKeys={['art']} />);
        await user.selectOptions(screen.getByRole('combobox', { name: 'Gruppieren' }), 'art');
        const namen = () => Array.from(document.querySelectorAll('td[data-cell$="-0"]'), (td) => td.textContent);
        expect(screen.getAllByRole('button', { expanded: true }).map((b) => b.textContent)).toEqual(['Laptop 1 Zeile', 'Tablet 2 Zeilen', 'Ohne Art 1 Zeile']);
        expect(namen()).toEqual(['C', 'B', 'A', 'D']);
        await user.click(screen.getByRole('button', { name: 'Name' }));
        expect(namen()).toEqual(['C', 'A', 'B', 'D']);
        await user.click(screen.getByRole('button', { name: /^Tablet/ }));
        expect(namen()).toEqual(['C', 'D']);
        expect(screen.getByText('4 Zeilen')).toBeInTheDocument();
    });

    it('Spaltenbreite per Tastatur, Breite und Sortierung bleiben gemerkt (#274)', async () => {
        const user = userEvent.setup();
        window.localStorage.setItem('eduksx:tabelle:kaputt', '{nicht json');
        render(<DataTable caption="Kaputt" columns={COLS} rows={ROWS} storageKey="kaputt" />).unmount();
        const tabelle = <DataTable caption="Personen" columns={COLS} rows={ROWS} resizable storageKey="test" />;
        const { unmount } = render(tabelle);
        const splitter = () => screen.getByRole('separator', { name: 'Breite der Spalte Name' });
        const vorher = Number(splitter().getAttribute('aria-valuenow'));
        splitter().focus();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(splitter()).toHaveAttribute('aria-valuenow', String(vorher + 32));
        await user.click(screen.getByRole('button', { name: /^Name/ }));
        unmount();
        render(tabelle);
        expect(splitter()).toHaveAttribute('aria-valuenow', String(vorher + 32));
        expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
        window.localStorage.clear();
    });

    it('freier Zellinhalt, eigener Sortierwert, stehende Spalten und Knopfspalte (#274)', async () => {
        const user = userEvent.setup();
        const klick = vi.fn();
        render(
            <DataTable
                caption="Geräte"
                rows={[{ id: 'a', nr: 'G1', stufe: 'hoch' }, { id: 'b', nr: 'G2', stufe: 'tief' }]}
                onRowsChange={() => undefined}
                columns={[
                    { key: 'aktion', label: 'Aktion', action: true, pin: 'right', cell: (r) => <button type="button" onClick={() => klick(r.id)}>Öffnen {String(r.nr)}</button> },
                    { key: 'nr', label: 'Nummer', pin: 'left' },
                    { key: 'stufe', label: 'Stufe', sortValue: (r) => (r.stufe === 'tief' ? 1 : 2) },
                ]}
            />,
        );
        expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Nummer', 'Stufe', 'Aktion']);
        expect(screen.queryByRole('textbox', { name: 'Filter Aktion' })).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Stufe' }));
        expect(document.querySelector('td[data-cell="0-0"]')).toHaveTextContent('G2');
        screen.getByRole('button', { name: 'Öffnen G2' }).focus();
        await user.keyboard('{Enter}');
        expect(klick).toHaveBeenCalledWith('b');
        expect(toCsv([{ id: 'a', nr: 'G1' }], [{ key: 'nr', label: 'Nummer' }, { key: 'aktion', label: 'Aktion', action: true }])).toBe('Nummer\r\nG1');
    });

    it('viele Zeilen erscheinen in Schritten (#274)', async () => {
        render(<DataTable caption="Lang" columns={[{ key: 'name', label: 'Name' }]} rows={Array.from({ length: 300 }, (_, i) => ({ id: String(i), name: `Z${i}` }))} />);
        expect(document.querySelectorAll('tbody tr')).toHaveLength(80);
        expect(screen.getByText('300 Zeilen')).toBeInTheDocument();
        await waitFor(() => expect(document.querySelectorAll('tbody tr')).toHaveLength(300));
    });

    describe('Wünsche aus dem Glossary (#304, #305, #311, #312)', () => {
        const GERAETE = [
            { id: '1', name: 'B', art: 'Tablet' },
            { id: '2', name: 'C', art: 'Laptop' },
            { id: '3', name: 'A', art: 'Tablet' },
        ];
        const SPALTEN = [
            { key: 'name', label: 'Name' },
            { key: 'art', label: 'Art' },
            { key: 'aktion', label: 'Aktion', action: true, cell: (r: { name: string }) => <button type="button">Bearbeiten {r.name}</button> },
        ];
        const alsHandy = () => vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
        afterEach(() => {
            vi.unstubAllGlobals();
            window.localStorage.clear();
        });

        it('ohne Export, eigene Filter nach der Suche', () => {
            render(<DataTable caption="Konten" columns={SPALTEN} rows={GERAETE} exportable={false} toolbarStart={<button type="button">Aktive</button>} />);
            expect(screen.queryByRole('button', { name: /Export/ })).toBeNull();
            const suche = screen.getByRole('searchbox');
            const filter = screen.getByRole('button', { name: 'Aktive' });
            expect(suche.compareDocumentPosition(filter) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
            expect(filter.compareDocumentPosition(screen.getByRole('button', { name: 'Spalten' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        });

        it('Gruppen anfangs zu; gemerkt wird nur die Spalte, nie die Namen der Gruppen', async () => {
            const user = userEvent.setup();
            const tabelle = <DataTable caption="Geräte" columns={SPALTEN} rows={GERAETE} groupKeys={['art']} groupsCollapsed storageKey="gruppen" />;
            const { unmount } = render(tabelle);
            await user.selectOptions(screen.getByRole('combobox', { name: 'Gruppieren' }), 'art');
            expect(document.querySelectorAll('td[data-cell]')).toHaveLength(0);
            await user.click(screen.getByRole('button', { name: /^Tablet/ }));
            expect(document.querySelectorAll('td[data-cell$="-0"]')).toHaveLength(2);
            expect(window.localStorage.getItem('eduksx:tabelle:gruppen')).toBe('{"widths":{},"sort":[],"group":"art"}');
            unmount();
            render(tabelle);
            expect(screen.getByRole('combobox', { name: 'Gruppieren' })).toHaveValue('art');
            expect(screen.getByRole('button', { name: /^Tablet/ })).toHaveAttribute('aria-expanded', 'false');
        });

        it('Handy: lange Listen in Schritten von 25, Fokus auf dem ersten neuen Eintrag', async () => {
            alsHandy();
            const user = userEvent.setup();
            const viele = Array.from({ length: 60 }, (_, i) => ({ id: String(i), name: `N${i}`, art: i < 30 ? 'Laptop' : 'Tablet' }));
            render(<DataTable caption="Geräte" columns={SPALTEN} rows={viele} groupKeys={['art']} defaultGroupBy="art" />);
            const karten = () => document.querySelectorAll('[data-slot="data-card"]');
            expect(karten()).toHaveLength(25);
            expect(screen.queryByRole('button', { name: /^Tablet/ })).toBeNull();
            await user.click(screen.getByRole('button', { name: 'Weitere 25 von 35 anzeigen' }));
            expect(karten()).toHaveLength(50);
            await waitFor(() => expect(karten()[25]).toHaveFocus());
            await user.click(screen.getByRole('button', { name: 'Weitere 10 von 10 anzeigen' }));
            expect(karten()).toHaveLength(60);
            expect(screen.queryByRole('button', { name: /^Weitere/ })).toBeNull();
        });

        it('Sortierung von aussen, gleiche Reihenfolge als Tabelle, Liste und Karten', async () => {
            const user = userEvent.setup();
            const melden = vi.fn();
            const { rerender } = render(<DataTable caption="Geräte" columns={SPALTEN} rows={GERAETE} sort={[{ key: 'name', dir: 'desc' }]} onSortChange={melden} />);
            const namen = () => screen.getAllByRole('button', { name: /^Bearbeiten/ }).map((b) => b.textContent!.slice(-1));
            expect(namen()).toEqual(['C', 'B', 'A']);
            await user.click(screen.getByRole('button', { name: 'Art' }));
            expect(melden).toHaveBeenCalledWith([{ key: 'art', dir: 'asc' }]);
            expect(namen()).toEqual(['C', 'B', 'A']);
            for (const layout of ['list', 'cards'] as const) {
                rerender(<DataTable caption="Geräte" columns={SPALTEN} rows={GERAETE} sort={[{ key: 'name', dir: 'desc' }]} layout={layout} />);
                expect(screen.queryByRole('table')).toBeNull();
                expect(within(screen.getByRole('list', { name: 'Geräte' })).getAllByRole('listitem')).toHaveLength(3);
                expect(namen()).toEqual(['C', 'B', 'A']);
            }
            rerender(<DataTable caption="Geräte" columns={SPALTEN} rows={GERAETE} layout="cards" renderCard={(r) => <b>Karte {r.name}</b>} />);
            expect(screen.getByText('Karte A')).toBeInTheDocument();
        });

        it('Handy: Karten mit Titel, Feldern und Knöpfen; Werkzeuge hinter «Anzeige»', async () => {
            alsHandy();
            const user = userEvent.setup();
            const { container } = render(<DataTable caption="Geräte" columns={SPALTEN} rows={GERAETE} groupKeys={['art']} selectable />);
            expect(screen.queryByRole('table')).toBeNull();
            expect(screen.queryByRole('button', { name: /Export/ })).toBeNull();
            expect(screen.getAllByRole('button', { name: /^Bearbeiten/ })).toHaveLength(3);
            await expectAccessible(container);
            await user.click(screen.getByRole('checkbox', { name: 'Zeile B auswählen' }));
            await user.click(screen.getByRole('button', { name: 'Anzeige' }));
            const panel = within(screen.getByRole('dialog', { name: 'Anzeige' }));
            await user.selectOptions(panel.getByRole('combobox', { name: 'Sortieren nach' }), 'name');
            await user.selectOptions(panel.getByRole('combobox', { name: 'Gruppieren' }), 'art');
            await user.type(panel.getByRole('textbox', { name: 'Filter Art' }), 'tab');
            await user.click(panel.getByRole('button', { name: 'Schliessen' }));
            expect(screen.getAllByRole('button', { name: /^Bearbeiten/ }).map((b) => b.textContent)).toEqual(['Bearbeiten A', 'Bearbeiten B']);
            expect(screen.getByText(/2 von 3 Zeilen, 1 ausgewählt/)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Anzeige.*1.*Filter aktiv/ })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: /^Tablet/ }));
            expect(screen.queryByRole('button', { name: /^Bearbeiten/ })).toBeNull();
            await user.type(screen.getByRole('searchbox'), 'gibt es nicht');
            expect(screen.getByText('Keine Zeilen für diese Suche oder Filter.')).toBeInTheDocument();
        });

        it('Handy: bearbeitbare Tabellen bleiben Tabelle', () => {
            alsHandy();
            render(<DataTable caption="Personen" columns={COLS} rows={ROWS} onRowsChange={() => undefined} />);
            expect(screen.getByRole('grid')).toBeInTheDocument();
            expect(screen.queryByRole('textbox', { name: 'Filter Name' })).toBeNull();
        });
    });

    it('Kennzeichen: CI-Farben, Status in Farbe, Erklärung mit der Tastatur (#314)', async () => {
        const user = userEvent.setup();
        render(
            <>
                <ValueBadge color="ci-blue" hint="Datenschutzbeauftragte Person">DSB</ValueBadge>
                <ValueBadge title="Titel">Wert</ValueBadge>
                <Badge variant="success" colored>aktuell</Badge>
                <Badge colored>Neu</Badge>
            </>,
        );
        expect(screen.getByText('aktuell')).toHaveClass('text-success');
        expect(screen.getByText('Neu')).toHaveClass('bg-primary');
        expect(screen.getByText('Wert')).toHaveAttribute('title', 'Titel');
        await user.tab();
        expect(screen.getByText('DSB')).toHaveFocus();
        expect(screen.getByRole('tooltip')).toHaveTextContent('Datenschutzbeauftragte Person');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('tooltip')).toBeNull();
    });

    it('Akkordeon: einer oder mehrere offen, Pfeiltasten', async () => {
        expect(toggleOpen(['a'], 'b', false)).toEqual(['b']);
        expect(toggleOpen(['a'], 'b', true)).toEqual(['a', 'b']);
        const user = userEvent.setup();
        render(<Accordion items={[{ id: 'a', title: 'Frage A', content: 'Antwort A' }, { id: 'b', title: 'Frage B', content: 'Antwort B' }]} />);
        const a = screen.getByRole('button', { name: 'Frage A' });
        expect(screen.getByRole('heading', { name: 'Frage A', level: 3 })).toBeInTheDocument();
        await user.click(a);
        expect(a).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('region', { name: 'Frage A' })).toHaveTextContent('Antwort A');
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('button', { name: 'Frage B' })).toHaveFocus();
    });

    it('Badges, Avatar, Kennzahl, Fortschritt', () => {
        expect(initials('Anna Muster')).toBe('AM');
        expect(initials('Gian-Luca Bernasconi')).toBe('GB');
        expect(countText(140)).toBe('99+');
        expect(formatChange(-3, '')).toBe('−3');
        expect(formatChange(12)).toBe('+12 %');
        expect(percentOf(38, 50)).toBe(76);
        render(
            <>
                <Avatar name="Anna Muster" />
                <Progress label="Import" value={45} />
                <Progress label="Versand" />
                <MeterBar label="Lizenzen" value={50} max={50} />
            </>,
        );
        expect(screen.getByRole('img', { name: 'Anna Muster' })).toHaveTextContent('AM');
        expect(screen.getByRole('progressbar', { name: 'Import' })).toHaveAttribute('aria-valuenow', '45');
        expect(screen.getByRole('progressbar', { name: 'Versand' })).not.toHaveAttribute('aria-valuenow');
        expect(screen.getByText('(voll)')).toBeInTheDocument();
    });

    it('Überbelegung wird benannt, nicht als «voll» gezeigt (#386)', () => {
        render(<MeterBar label="Plätze" value={11} max={10} />);
        expect(screen.getByText('(1 zu viel)')).toBeInTheDocument();
        expect(screen.queryByText('(voll)')).toBeNull();
        const balken = screen.getByRole('meter', { name: 'Plätze' });
        expect(balken).toHaveAttribute('aria-valuenow', '10');
        expect(balken).toHaveAttribute('aria-valuetext', '11 von 10, 1 zu viel');
    });

    it('Kennzahl mit Ton und Ziel: ganze Fläche als Link, Schrift lesbar (#387)', async () => {
        const { container } = render(<Metric label="Zuteilung offen" value="4" tone="orange" href="#offen" />);
        expect(screen.getByRole('link', { name: 'Zuteilung offen' })).toHaveAttribute('href', '#offen');
        expect(container.querySelector('[data-slot="metric"]')).toHaveAttribute('data-tone', 'orange');
        const schriften = ['foreground', 'muted-foreground', 'success', 'destructive-foreground'];
        for (const flaeche of ['value-orange-soft', 'value-ci-violet-soft', 'value-ci-blue-soft', 'value-teal-soft'])
            for (const mode of ['light', 'dark'] as const)
                for (const s of schriften) expect(contrastRatio(defaultColors(mode)[s], defaultColors(mode)[flaeche]), `${s} auf ${flaeche} (${mode})`).toBeGreaterThanOrEqual(4.5);
        await expectAccessible(container);
    });

    it('Eintrag: Trennlinien, runder Avatar, Status auf jedem Gerät (#413, #414)', async () => {
        const { container } = render(
            <ItemList label="Aufgaben">
                <Item title="Prüfen" media={<Avatar name="Anna Muster" colored />} meta="80 %" status={<Badge>offen</Badge>} />
                <Item title="Bestätigen" />
            </ItemList>,
        );
        expect(screen.getByRole('list', { name: 'Aufgaben' })).toHaveClass('[&>li+li]:border-t');
        expect(container.querySelector('[data-slot="item-status"]')).not.toHaveClass('hidden');
        expect(container.querySelector('[data-slot="avatar"]')!.parentElement).toHaveClass('has-data-[slot=avatar]:rounded-full');
        await expectAccessible(container);
    });

    it('Avatar farbig: gleiche Farbe je Name, Vorgabe grau, Schrift lesbar (#414)', () => {
        render(
            <>
                <Avatar name="Anna Muster" colored />
                <Avatar name="Anna Muster" colored />
                <Avatar name="Ben Beispiel" />
            </>,
        );
        const [a, b] = screen.getAllByRole('img', { name: 'Anna Muster' });
        expect(a!.className).toBe(b!.className);
        expect(a!.className).toMatch(/bg-value-/);
        expect(screen.getByRole('img', { name: 'Ben Beispiel' })).toHaveClass('bg-muted');
        for (const mode of ['light', 'dark'] as const)
            for (const f of ['ci-violet', 'ci-blue', 'teal', 'orange']) expect(contrastRatio(defaultColors(mode)[`value-${f}-foreground`], defaultColors(mode)[`value-${f}-soft`]), `${f} (${mode})`).toBeGreaterThanOrEqual(4.5);
    });

    it('Kennzahl: grosses Symbol ist Schmuck, Modul-Symbol behält seine Grösse (#413, #414)', () => {
        const { container } = render(<Metric label="Lernende" value="36" icon={<ModuleSymbol name="registry" size={48} />} symbol={<i>S</i>} />);
        expect(container.querySelector('[data-slot="metric-symbol"]')).toHaveAttribute('aria-hidden', 'true');
        const svg = container.querySelector('svg')!;
        expect(svg.matches('svg:not([data-edx=stil])')).toBe(false);
    });

    it('Diagramme: Farben direkt aus den Tokens, damit ein Theme am Bereich gilt (#413)', () => {
        const { container } = render(
            <>
                <BarChart title="A" data={[{ label: 'x', value: 1 }]} />
                <LineChart title="B" labels={['1', '2']} series={[{ label: 's', values: [1, 2] }]} />
                <DonutChart title="C" data={[{ label: 'x', value: 1 }]} />
            </>,
        );
        expect(container.innerHTML).toContain('var(--chart-1)');
        expect(container.innerHTML).not.toContain('var(--color-');
    });

    it('Säulen: Plätze, Überbelegung als Text, Links mit Werten (#415)', async () => {
        const daten = [{ label: '1a', value: 18, secondary: 20, href: '#1a' }, { label: '2a', value: 22, secondary: 20, href: '#2a' }];
        const { container } = render(<BarChart title="Belegung" orientation="vertical" capacity valueLabel="belegt" secondaryLabel="Plätze" data={daten} />);
        expect(container.querySelector('[data-slot="chart-columns"]')).toBeInTheDocument();
        expect(screen.getByText('2 zu viel')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '2a, belegt 22, Plätze 20' })).toHaveAttribute('href', '#2a');
        expect(container.querySelectorAll('[data-slot="chart-limit"]')).toHaveLength(1);
        await expectAccessible(container);
    });

    it('Säulen, die nicht in die Breite passen, werden Balken (#415)', () => {
        const daten = Array.from({ length: 9 }, (_, i) => ({ label: `Schulhaus Nummer ${i + 1}`, value: i }));
        const { container } = render(<BarChart title="Lernende" orientation="vertical" data={daten} />);
        expect(container.querySelector('[data-slot="chart-columns"]')).toBeNull();
        expect(container.querySelectorAll('li')).toHaveLength(9);
    });

    it('Balken nach Gruppen: Legende und Spalte in der Tabelle (#415)', async () => {
        const user = userEvent.setup();
        render(<BarChart title="Lernende" valueLabel="Anzahl" groups={['1. Klassen', '2. Klassen']} data={[{ label: '1a', value: 18, group: 0 }, { label: '2a', value: 12, group: 1 }]} />);
        expect(screen.getByText('2. Klassen')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Als Tabelle' }));
        expect(screen.getByRole('row', { name: '2a 2. Klassen 12' })).toBeInTheDocument();
    });

    it('Ring: Anteil in der Mitte, Link in der Legende, ohne Werte das Total (#415)', () => {
        const { container, rerender } = render(<DonutChart title="Zuteilung" centerIndex={0} data={[{ label: 'bestätigt', value: 32, href: '#ok' }, { label: 'offen', value: 4 }]} />);
        expect(container.querySelector('svg')!.textContent).toBe('89 %bestätigt');
        expect(screen.getByRole('link', { name: 'bestätigt' })).toHaveAttribute('href', '#ok');
        rerender(<DonutChart title="Zuteilung" centerIndex={0} data={[{ label: 'bestätigt', value: 0 }]} />);
        expect(container.querySelector('svg')!.textContent).toBe('0');
    });

    it('Diagramme: immer auch als Tabelle, Anteile ergeben 100', async () => {
        expect(sharePercents([1, 1, 1])).toEqual([34, 33, 33]);
        expect(sharePercents([0, 0])).toEqual([0, 0]);
        const user = userEvent.setup();
        render(<BarChart title="Lizenzen" valueLabel="zugewiesen" secondaryLabel="gekauft" data={[{ label: 'Office', value: 412, secondary: 450 }]} />);
        await user.click(screen.getByRole('button', { name: 'Als Tabelle' }));
        expect(screen.getByRole('table')).toHaveTextContent('Office450412');
        expect(screen.getByRole('columnheader', { name: 'Bezeichnung' })).toBeInTheDocument();
        render(<DonutChart title="Zustand" data={[{ label: 'in Betrieb', value: 3 }, { label: 'defekt', value: 1 }]} />);
        expect(screen.getByRole('table', { name: 'Zustand' })).toHaveTextContent('75 %');
    });

    it('Diagramme (#278): fehlende Werte als «–», breite Achse, ein Raster für alle Balken', async () => {
        const user = userEvent.setup();
        expect(lineSegments([1, 2, null, 4, undefined, 6, 7])).toEqual([[0, 1], [3], [5, 6]]);
        const { container, unmount } = render(<LineChart title="Kosten" labels={['Jan', 'Feb', 'Mär', 'Apr']} series={[{ label: 'Ist', values: [120000, 1250000, null] }]} />);
        const achse = container.querySelector('svg text')!;
        expect(Number(achse.getAttribute('x'))).toBeGreaterThan(50);
        expect(container.querySelectorAll('circle')).toHaveLength(2);
        await user.click(screen.getByRole('button', { name: 'Als Tabelle' }));
        expect(screen.getAllByRole('cell').map((c) => c.textContent).slice(2)).toEqual(['–', '–']);
        unmount();
        const bar = render(<BarChart title="Budget" labelPosition="top" data={[{ label: 'Lehrmittel und Verbrauchsmaterial', value: 5 }, { label: 'IT', value: 120000 }]} />);
        for (const li of bar.container.querySelectorAll('li')) expect(li).toHaveClass('grid-cols-subgrid');
        expect(screen.getByText('Lehrmittel und Verbrauchsmaterial')).not.toHaveClass('truncate');
    });

    it('Zeitleiste: neueste oben, Datum TT.MM.JJJJ', () => {
        expect(formatTimelineDate('2026-12-04T08:40')).toBe('04.12.2026 08:40');
        const e = [{ id: 'a', date: '2026-01-01', title: 'alt' }, { id: 'b', date: '2026-02-01', title: 'neu', tone: 'success' as const }];
        expect(sortTimeline(e).map((x) => x.id)).toEqual(['b', 'a']);
        render(<Timeline entries={e} label="Verlauf" />);
        expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Erfolg: neu');
    });

    it('Codeblock: Kopieren ohne entfernte Zeilen', () => {
        expect(copyText('  a\n- b\n+ c\n', 'diff')).toBe(' a\n c');
        render(<CodeBlock variant="diff" code={'- alt\n+ neu'} />);
        expect(screen.getByText('entfernt:', { exact: false })).toBeInTheDocument();
    });

    it('Begriff: Tooltip bei Fokus, mehrdeutig mit Liste, Freitext, abschaltbar', async () => {
        const G: TermEntry[] = [
            { id: 'lp21', abk: 'LP21', bez: 'Lehrplan 21', kurz: 'Gemeinsamer Lehrplan.' },
            { id: 'sl', abk: 'SL', bez: 'Schulleitung' },
            { id: 'sl2', abk: 'SL', bez: 'Schullager' },
        ];
        expect(splitTerms('Die SL und LP21, nicht SLX.', G)).toEqual(['Die ', { term: 'SL' }, ' und ', { term: 'LP21' }, ', nicht SLX.']);
        const user = userEvent.setup();
        const { unmount } = render(
            <GlossaryProvider entries={G} enabled href={(id) => `/g/${id}`}>
                <Term id="lp21" /> <Term match="SL" /> <TermText text="Info der SL" />
            </GlossaryProvider>,
        );
        await user.tab();
        expect(await screen.findByRole('tooltip')).toHaveTextContent('LP21 – Lehrplan 21');
        expect(screen.getByRole('link', { name: 'LP21' })).toHaveAttribute('href', '/g/lp21');
        await user.keyboard('{Escape}');
        await user.tab();
        await user.keyboard('{Enter}');
        expect(screen.getByRole('group', { name: 'Mehrere Bedeutungen' })).toHaveTextContent('Schullager');
        expect(screen.getAllByRole('button', { name: 'SL' })).toHaveLength(2);
        unmount();
        render(
            <GlossaryProvider entries={G} enabled={false}>
                <TermText text="Info der SL" />
            </GlossaryProvider>,
        );
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('Barrierefreiheit (axe)', async () => {
        const { container } = render(
            <>
                <DataTable caption="Personen" columns={COLS} rows={ROWS} onRowsChange={() => undefined} selectable />
                <Accordion items={[{ id: 'a', title: 'Frage', content: 'Antwort' }]} defaultOpen={['a']} />
                <ScrollArea label="Liste">
                    <p>Inhalt</p>
                </ScrollArea>
                <CodeBlock code="echo 1" lineNumbers />
                <BarChart title="Geräte" data={[{ label: 'Laptops', value: 3 }]} />
                <DonutChart title="Anteile" data={[{ label: 'A', value: 1 }]} />
            </>,
        );
        await expectAccessible(container);
    });
});

describe('Beta-Stempel hinter der Version', () => {
    it('zeigt die Stufe, stabil ohne Stempel', async () => {
        const { versionWithStage, StageBadge, AppFooter } = await import('../src');
        expect(versionWithStage('0.7.0', 'beta')).toBe('0.7.0-beta');
        expect(versionWithStage('0.7.0', 'stabil')).toBe('0.7.0');
        const { container, rerender } = render(<StageBadge stage="beta" build="289aebf" />);
        expect(container).toHaveTextContent('Beta, Build 289aebf');
        rerender(<StageBadge stage="stabil" />);
        expect(container).toBeEmptyDOMElement();
        render(<AppFooter version="0.7.0" stage="beta" />);
        expect(screen.getAllByText('Beta').length).toBeGreaterThan(0);
    });
});

describe('Ebenen als Tokens (#142)', () => {
    it('kein fester z-index in den Bausteinen', () => {
        const dateien = import.meta.glob('../src/components/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
        const treffer = Object.entries(dateien).flatMap(([f, text]) => (text.match(/(?<![\w-])z-(\d+|\[[^\]]+\])/g) ?? []).map((m) => `${f}: ${m}`));
        expect(Object.keys(dateien).length).toBeGreaterThan(40);
        expect(treffer).toEqual([]);
    });
});
