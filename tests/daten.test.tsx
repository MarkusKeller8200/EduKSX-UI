import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
    Accordion,
    Avatar,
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
    LineChart,
    matchesFilter,
    MeterBar,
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
    toggleOpen,
    type DataColumn,
    type DataRow,
    type TermEntry,
} from '../src';
import { lineSegments } from '../src/components/charts';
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

    it('Diagramme: immer auch als Tabelle, Anteile ergeben 100', async () => {
        expect(sharePercents([1, 1, 1])).toEqual([34, 33, 33]);
        expect(sharePercents([0, 0])).toEqual([0, 0]);
        const user = userEvent.setup();
        render(<BarChart title="Lizenzen" valueLabel="zugewiesen" secondaryLabel="gekauft" data={[{ label: 'Office', value: 412, secondary: 450 }]} />);
        await user.click(screen.getByRole('button', { name: 'Als Tabelle' }));
        expect(screen.getByRole('table')).toHaveTextContent('Office450412');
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
