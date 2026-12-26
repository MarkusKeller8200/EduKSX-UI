import { act, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applyConditions, DataTable, dateRange, matchesCondition, orderColumns, parseCell, parseTsv, toCsv, toTsv, type DataColumn, type DataRow, type DataTableProps, type DataView } from '../src';
import { expectAccessible } from './a11y';

/* Tabelle bearbeiten wie in Excel (#382, KONZEPT-BAUSTEINE 2.4a). Erfundene Daten. */

type G = DataRow & { name: string; art: string; preis: number | null; faellig: string | null; tags: string[] };
const ROWS: G[] = [
    { id: '1', name: 'Laptop 01', art: 'Laptop', preis: 900, faellig: '2027-03-15', tags: ['Schule'] },
    { id: '2', name: 'Beamer', art: 'Beamer', preis: 500, faellig: null, tags: [] },
    { id: '3', name: 'Tablet 07', art: 'Tablet', preis: 400, faellig: '2027-04-02', tags: ['Schule', 'Verleih'] },
];
const COLS: DataColumn<G>[] = [
    { key: 'name', label: 'Gerät' },
    { key: 'art', label: 'Art', type: 'select', options: ['Laptop', 'Beamer', 'Tablet'] },
    { key: 'preis', label: 'Preis', type: 'number' },
    { key: 'faellig', label: 'Fällig', type: 'date' },
    { key: 'tags', label: 'Merkmale', type: 'multi', options: ['Schule', 'Verleih', 'Defekt'] },
];

let stand: G[] = [];
function T(props: Partial<DataTableProps<G>>) {
    const [rows, setRows] = useState(ROWS);
    const [views, setViews] = useState<DataView[]>([]);
    stand = rows;
    return <DataTable caption="Geräte" columns={COLS} rows={rows} onRowsChange={setRows} {...(props.onViewsChange ? { views } : {})} {...props} {...(props.onViewsChange ? { onViewsChange: setViews } : {})} />;
}
const zelle = (r: number, c: number) => document.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`)!;
const status = () => screen.getAllByRole('status').at(-1)!.textContent;
function ablage(el: HTMLElement, art: 'copy' | 'paste', text = '') {
    let inhalt = text;
    const e = createEvent[art](el);
    Object.defineProperty(e, 'clipboardData', { value: { getData: () => inhalt, setData: (_: string, t: string) => (inhalt = t) } });
    fireEvent(el, e);
    return inhalt;
}

beforeEach(() => window.localStorage.clear());

describe('Tabelle wie in Excel: Rechenteil (#382)', () => {
    it('TSV von und nach Excel, mit Anführungszeichen und Zeilenumbruch', () => {
        expect(parseTsv('a\tb\r\nc\td\r\n')).toEqual([['a', 'b'], ['c', 'd']]);
        expect(parseTsv('"a\nb"\t"x ""y"""')).toEqual([['a\nb', 'x "y"']]);
        expect(parseTsv('a\t')).toEqual([['a', '']]);
        expect(parseTsv('')).toEqual([['']]);
        const z = [['a\tb', 'c"d'], ['', '1']];
        expect(parseTsv(toTsv(z))).toEqual(z);
    });

    it('Text in Werte, Unpassendes wird erkannt', () => {
        expect(parseCell("1'234,5", { type: 'number' })).toBe(1234.5);
        expect(parseCell('viel', { type: 'number' })).toBeUndefined();
        expect(parseCell('5.3.27', { type: 'date' })).toBe('2027-03-05');
        expect(parseCell('31.02.2027', { type: 'date' })).toBeUndefined();
        expect(parseCell('laptop', { type: 'select', options: ['Laptop'] })).toBe('Laptop');
        expect(parseCell('Velo', { type: 'select', options: ['Laptop'] })).toBeUndefined();
        expect(parseCell('verleih; Schule', { type: 'multi', options: ['Schule', 'Verleih'] })).toEqual(['Schule', 'Verleih']);
        expect(parseCell('', { type: 'multi', options: [] })).toEqual([]);
        expect(toCsv(ROWS.slice(2), COLS).split('\r\n')[1]).toBe('Tablet 07;Tablet;400;02.04.2027;"Schule; Verleih"');
    });

    it('Bedingungen: leer, zwischen, diese Woche, UND und ODER', () => {
        const jetzt = new Date(2027, 2, 17); // Mittwoch
        expect(dateRange('thisWeek', jetzt)).toEqual(['2027-03-15', '2027-03-21']);
        expect(dateRange('thisWeek', new Date(2027, 2, 21))).toEqual(['2027-03-15', '2027-03-21']);
        expect(dateRange('lastMonth', new Date(2027, 0, 5))).toEqual(['2026-12-01', '2026-12-31']);
        const ids = (c: Parameters<typeof applyConditions>[2], l?: 'and' | 'or') => applyConditions(ROWS, COLS, c, l, jetzt).map((r) => r.id);
        expect(ids([{ key: 'faellig', op: 'thisWeek' }])).toEqual(['1']);
        expect(ids([{ key: 'faellig', op: 'empty' }])).toEqual(['2']);
        expect(ids([{ key: 'tags', op: 'empty' }])).toEqual(['2']);
        expect(ids([{ key: 'tags', op: 'contains', value: 'Verleih' }])).toEqual(['3']);
        expect(ids([{ key: 'preis', op: 'between', value: '900', value2: '450' }])).toEqual(['1', '2']);
        expect(ids([{ key: 'faellig', op: 'empty' }, { key: 'preis', op: 'less', value: '450' }])).toEqual([]);
        expect(ids([{ key: 'faellig', op: 'empty' }, { key: 'preis', op: 'less', value: '450' }], 'or')).toEqual(['2', '3']);
        // unvollständig zählt nicht
        expect(ids([{ key: 'preis', op: 'between', value: '900' }])).toEqual(['1', '2', '3']);
        expect(matchesCondition(null, { key: 'x', op: 'not', value: 'a' })).toBe(true);
    });

    it('Reihenfolge: neue Spalten bleiben an ihrem Platz', () => {
        const c = ['a', 'b', 'neu', 'c'].map((key) => ({ key }));
        expect(orderColumns(c, ['c', 'b', 'a']).map((x) => x.key)).toEqual(['c', 'b', 'neu', 'a']);
        expect(orderColumns(c, []).map((x) => x.key)).toEqual(['a', 'b', 'neu', 'c']);
    });
});

describe('Tabelle wie in Excel: Bedienung (#382)', () => {
    it('Bereich mit Umschalt wählen, kopieren, leeren, rückgängig und wiederholen', async () => {
        const user = userEvent.setup();
        render(<T />);
        act(() => zelle(0, 0).focus());
        await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{ArrowRight}{/Shift}');
        expect(status()).toBe('2 × 3 Zellen gewählt');
        expect(zelle(1, 2)).toHaveAttribute('aria-selected', 'true');
        expect(zelle(2, 0)).toHaveAttribute('aria-selected', 'false');
        expect(ablage(zelle(0, 0), 'copy')).toBe('Laptop 01\tLaptop\t900\nBeamer\tBeamer\t500');
        await user.keyboard('{Delete}');
        expect(stand.map((r) => [r.name, r.preis])).toEqual([['', null], ['', null], ['Tablet 07', 400]]);
        await user.keyboard('{Control>}z{/Control}');
        expect(stand).toEqual(ROWS);
        await user.keyboard('{Control>}y{/Control}');
        expect(stand[1]!.name).toBe('');
        await user.keyboard('{Escape}');
        expect(zelle(1, 2)).not.toHaveAttribute('aria-selected');
    });

    it('Firefox: Kopieren und Einfügen kommen am body an und gelten der Zelle mit dem Fokus (#398)', () => {
        render(
            <>
                <T />
                <input aria-label="Notiz" />
            </>,
        );
        act(() => zelle(0, 0).focus());
        expect(ablage(document.body, 'copy')).toBe('Laptop 01');
        act(() => ablage(document.body, 'paste', 'Laptop 09'));
        expect(stand[0]!.name).toBe('Laptop 09');
        act(() => screen.getByLabelText('Notiz').focus());
        ablage(document.body, 'paste', 'falsch');
        expect(stand[0]!.name).toBe('Laptop 09');
    });

    it('fügt aus Excel ein, meldet Unpassendes und hängt mit createRow Zeilen an', () => {
        let n = 0;
        render(<T createRow={() => ({ id: `neu${++n}`, name: '', art: '', preis: null, faellig: null, tags: [] })} />);
        fireEvent.click(zelle(2, 0));
        ablage(zelle(2, 0), 'paste', 'Tablet 08\ttablet\t410\nVelo 1\tVelo\t120\r\n');
        expect(stand).toHaveLength(4);
        expect(stand[2]).toMatchObject({ name: 'Tablet 08', art: 'Tablet', preis: 410 });
        expect(stand[3]).toMatchObject({ id: 'neu1', name: 'Velo 1', art: '', preis: 120 });
        expect(status()).toBe('5 Werte eingefügt, 1 passt nicht zur Spalte');
        fireEvent.keyDown(zelle(2, 0), { key: 'z', ctrlKey: true });
        expect(stand).toEqual(ROWS);
    });

    it('ein Wert füllt den Bereich, Ctrl+D füllt nach unten, gesperrte Spalten bleiben', async () => {
        const user = userEvent.setup();
        render(<T columns={COLS.map((c) => (c.key === 'art' ? { ...c, editable: false } : c))} />);
        fireEvent.pointerDown(zelle(0, 2), { button: 0 });
        fireEvent.pointerEnter(zelle(2, 2));
        fireEvent.pointerUp(window);
        act(() => zelle(0, 2).focus());
        ablage(zelle(0, 2), 'paste', '100');
        expect(stand.map((r) => r.preis)).toEqual([100, 100, 100]);
        act(() => zelle(0, 0).focus());
        fireEvent.click(zelle(0, 0));
        await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}{Control>}d{/Control}');
        expect(stand[1]).toMatchObject({ name: 'Laptop 01', art: 'Beamer' });
    });

    it('bearbeitet Datum und Mehrfachauswahl in der Zelle', async () => {
        const user = userEvent.setup();
        render(<T />);
        await user.dblClick(zelle(1, 3));
        await user.type(screen.getByRole('textbox', { name: 'Fällig' }), '5.4.27{Enter}');
        expect(stand[1]!.faellig).toBe('2027-04-05');
        await user.dblClick(zelle(1, 3));
        await user.clear(screen.getByRole('textbox', { name: 'Fällig' }));
        await user.keyboard('bald{Enter}');
        expect(stand[1]!.faellig).toBe('2027-04-05');
        expect(status()).toContain('«bald» passt nicht in Fällig');
        await user.dblClick(zelle(1, 3));
        await user.click(screen.getByRole('button', { name: 'Kalender öffnen' }));
        await user.click(screen.getByRole('button', { name: /, 12\. April 2027/ }));
        expect(stand[1]!.faellig).toBe('2027-04-12');
        await waitFor(() => expect(zelle(1, 3)).toHaveFocus());

        await user.dblClick(zelle(1, 4));
        const liste = screen.getByRole('group', { name: 'Merkmale' });
        expect(within(liste).getByRole('checkbox', { name: 'Schule' })).toHaveFocus();
        await user.keyboard('{ArrowDown}{ArrowDown} {ArrowUp} {Enter}');
        expect(stand[1]!.tags).toEqual(['Verleih', 'Defekt']);
        await user.dblClick(zelle(1, 4));
        await user.keyboard(' {Escape}');
        expect(stand[1]!.tags).toEqual(['Verleih', 'Defekt']);
    });

    it('verschiebt und fixiert Spalten, merkt beides und setzt zurück', async () => {
        const user = userEvent.setup();
        const koepfe = () => Array.from(document.querySelectorAll('th[data-spalte]'), (x) => (x as HTMLElement).dataset.spalte);
        const { unmount } = render(<T reorderable storageKey="t" />);
        act(() => screen.getByRole('button', { name: 'Gerät' }).focus());
        await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
        expect(koepfe()).toEqual(['art', 'name', 'preis', 'faellig', 'tags']);
        expect(status()).toBe('Spalte Gerät an Stelle 2 von 5');
        fireEvent.contextMenu(screen.getByRole('columnheader', { name: /Preis/ }));
        await user.click(screen.getByRole('menuitem', { name: 'Links fixieren' }));
        expect(koepfe()[0]).toBe('preis');
        unmount();
        render(<T reorderable storageKey="t" />);
        expect(koepfe()).toEqual(['preis', 'art', 'name', 'faellig', 'tags']);
        await user.click(screen.getByRole('button', { name: 'Spalten' }));
        await user.click(screen.getByRole('button', { name: 'Fällig nach vorne' }));
        expect(koepfe()).toEqual(['preis', 'art', 'faellig', 'name', 'tags']);
        await user.click(screen.getByRole('button', { name: 'Reihenfolge zurücksetzen' }));
        expect(koepfe()).toEqual(['name', 'art', 'preis', 'faellig', 'tags']);
        expect(window.localStorage.getItem('eduksx:tabelle:t')).toBeNull();
    });

    it('Kontextmenü mit Zeileneinträgen und Filter nach Wert; Neue Zeile hebt den Filter auf', async () => {
        const user = userEvent.setup();
        const oeffnen = vi.fn();
        render(<T filterBuilder rowMenu={(r) => [{ id: 'o', label: 'Verlauf öffnen', onSelect: () => oeffnen(r.id) }]} createRow={() => ({ id: 'n', name: '', art: '', preis: null, faellig: null, tags: [] })} />);
        fireEvent.contextMenu(zelle(2, 1));
        await user.click(screen.getByRole('menuitem', { name: 'Nach «Tablet» filtern' }));
        expect(screen.getByText('1 von 3 Zeilen')).toBeInTheDocument();
        fireEvent.contextMenu(zelle(0, 0));
        await user.click(screen.getByRole('menuitem', { name: 'Verlauf öffnen' }));
        expect(oeffnen).toHaveBeenCalledWith('3');
        await user.click(screen.getByRole('button', { name: 'Neue Zeile' }));
        expect(screen.getByText('4 Zeilen')).toBeInTheDocument();
        await waitFor(() => expect(zelle(3, 0)).toHaveFocus());
        // Filterfelder behalten das Menü des Browsers
        expect(fireEvent.contextMenu(screen.getByRole('textbox', { name: 'Filter Gerät' }))).toBe(true);
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('Filter mit Bedingungen und eigene Ansicht speichern, wählen, löschen', async () => {
        const user = userEvent.setup();
        const { container } = render(<T filterBuilder reorderable onViewsChange={() => undefined} />);
        await user.click(screen.getByRole('button', { name: 'Filter' }));
        await user.click(screen.getByRole('button', { name: 'Bedingung' }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'Bedingung 1: Spalte' }), 'Fällig');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Bedingung 1: Vergleich' }), 'ist leer');
        await user.click(screen.getByRole('button', { name: 'Bedingung' }));
        await user.selectOptions(screen.getByRole('combobox', { name: 'Bedingung 2: Spalte' }), 'Preis');
        await user.selectOptions(screen.getByRole('combobox', { name: 'Bedingung 2: Vergleich' }), 'ist kleiner als');
        await user.type(screen.getByRole('textbox', { name: 'Bedingung 2: Wert' }), '450');
        expect(screen.getByText('0 von 3 Zeilen')).toBeInTheDocument();
        await user.selectOptions(screen.getByRole('combobox', { name: 'Verknüpfung' }), 'or');
        expect(screen.getByText('2 von 3 Zeilen')).toBeInTheDocument();
        await expectAccessible(container);
        await user.keyboard('{Escape}');

        await user.click(screen.getByRole('button', { name: 'Ansicht speichern' }));
        await user.type(screen.getByRole('textbox', { name: 'Name der Ansicht' }), 'Offen{Enter}');
        await user.keyboard('{Escape}');
        const wahl = screen.getByRole('combobox', { name: 'Ansicht' });
        expect(wahl).toHaveDisplayValue('Offen');
        await user.selectOptions(wahl, '');
        expect(screen.getByText('3 Zeilen')).toBeInTheDocument();
        await user.selectOptions(wahl, 'Offen');
        expect(screen.getByText('2 von 3 Zeilen')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Ansicht speichern' }));
        await user.click(screen.getByRole('button', { name: /Ansicht «Offen» löschen/ }));
        await user.click(await screen.findByRole('button', { name: 'Löschen' }));
        await waitFor(() => expect(screen.getByText('3 Zeilen')).toBeInTheDocument());
    });
});
