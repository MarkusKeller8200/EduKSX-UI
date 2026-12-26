import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CopyField, DataTable, type DataColumn, type DataRow, type DataTableGroup } from '../src';
import { expectAccessible } from './a11y';

/* Tabelle, die von der Seite gesteuert wird (#359, KONZEPT-BAUSTEINE 2.4a), und CopyField. Erfundene Daten. */

type B = DataRow & { begriff: string; text: string };
const COLS: DataColumn<B>[] = [
    { key: 'begriff', label: 'Begriff' },
    { key: 'text', label: 'Text', wrap: true },
];
const ROWS: B[] = [
    { id: '1', begriff: 'Zeugnis', text: 'lang' },
    { id: '2', begriff: 'Absenz', text: 'kurz' },
    { id: '3', begriff: 'Pensum', text: 'kurz' },
];
const GRUPPEN: DataTableGroup[] = [
    { key: 'h', label: 'Heute', rowIds: ['1', '2'] },
    { key: 'a', label: 'Älter', rowIds: ['2'] },
    { key: 'leer', label: 'Leer', rowIds: [] },
];

describe('Suche, Filter und Spalten von aussen', () => {
    it('blendet Suchfeld, Filterzeile und «Spalten» einzeln aus und filtert mit `search`', async () => {
        const props = { caption: 'Begriffe', columns: COLS, rows: ROWS };
        const { container, rerender } = render(<DataTable {...props} searchable={false} />);
        expect(screen.queryByRole('searchbox')).toBeNull();
        expect(screen.getByLabelText('Filter Begriff')).toBeInTheDocument();
        rerender(<DataTable {...props} searchable={false} filterable={false} columnPicker={false} search="zeug" />);
        expect(screen.queryByLabelText('Filter Begriff')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Spalten' })).toBeNull();
        expect(screen.getByText('Zeugnis')).toBeInTheDocument();
        expect(screen.queryByText('Absenz')).toBeNull();
        expect(screen.getByText('1 von 3 Zeilen')).toBeInTheDocument();
        await expectAccessible(container);
    });

    it('meldet Eingaben im eigenen Suchfeld, wenn der Text von aussen kommt', () => {
        const onSearchChange = vi.fn();
        render(<DataTable caption="Begriffe" columns={COLS} rows={ROWS} search="" onSearchChange={onSearchChange} />);
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ab' } });
        expect(onSearchChange).toHaveBeenCalledWith('ab');
        expect(screen.getByText('Zeugnis')).toBeInTheDocument();
    });
});

describe('Sichtbare Zeilen und Gruppen', () => {
    it('meldet gefilterte Zeilen in angezeigter Reihenfolge, auch wenn die Seite sie speichert', () => {
        const gemeldet = vi.fn();
        function Seite() {
            const [, setSichtbar] = useState<B[]>([]);
            return <DataTable caption="Begriffe" columns={[...COLS]} rows={[...ROWS]} onVisibleRowsChange={(r) => (gemeldet(r.map((x) => x.id)), setSichtbar(r))} />;
        }
        render(<Seite />);
        expect(gemeldet.mock.calls).toEqual([[['1', '2', '3']]]);
        fireEvent.click(screen.getByRole('button', { name: /^Begriff/ }));
        expect(gemeldet).toHaveBeenLastCalledWith(['2', '3', '1']);
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'kurz' } });
        expect(gemeldet).toHaveBeenLastCalledWith(['2', '3']);
    });

    it('zeigt eine Zeile in mehreren Gruppen, in eigener Reihenfolge; meldet und wählt sie einmal', async () => {
        const gemeldet = vi.fn();
        const gewaehlt = vi.fn();
        const { container } = render(<DataTable caption="Begriffe" columns={COLS} rows={ROWS} groups={GRUPPEN} groupKeys={['text']} selectable onSelectedChange={gewaehlt} onVisibleRowsChange={(r) => gemeldet(r.map((x) => x.id))} />);
        const koepfe = [...container.querySelectorAll('[data-slot="table-group"]')].map((g) => g.textContent);
        expect(koepfe).toEqual(['Heute 2 Zeilen', 'Älter 1 Zeile', 'Ohne Gruppe 1 Zeile']);
        expect(screen.getAllByText('Absenz')).toHaveLength(2);
        expect(screen.queryByLabelText('Gruppieren')).toBeNull();
        expect(gemeldet).toHaveBeenLastCalledWith(['1', '2', '3']);
        fireEvent.click(screen.getByLabelText('Alle sichtbaren Zeilen auswählen'));
        expect(gewaehlt).toHaveBeenLastCalledWith(['1', '2', '3']);
        fireEvent.click(within(container).getByRole('button', { name: /Heute/ }));
        expect(screen.getAllByText('Absenz')).toHaveLength(1);
        await expectAccessible(container);
    });

    it('bricht nur in Spalten mit `wrap` um', () => {
        render(<DataTable caption="Begriffe" columns={COLS} rows={ROWS} />);
        expect(screen.getByText('lang').closest('td')).toHaveClass('whitespace-normal');
        expect(screen.getByText('Zeugnis').closest('td')).toHaveClass('whitespace-nowrap');
    });
});

describe('CopyField', () => {
    it('meldet «Kopiert» nur bei Erfolg und markiert sonst den Text', async () => {
        const writeText = vi.fn().mockRejectedValueOnce(new Error('gesperrt')).mockResolvedValue(undefined);
        vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText } }));
        render(<CopyField aria-label="Schlüssel" value="abc-123" />);
        fireEvent.click(screen.getByRole('button', { name: 'Kopieren' }));
        expect(await screen.findByText(/Kopieren ist nicht möglich/)).toBeInTheDocument();
        const feld = screen.getByLabelText<HTMLInputElement>('Schlüssel');
        expect(feld).toHaveFocus();
        expect(feld.selectionEnd).toBe(7);
        fireEvent.click(screen.getByRole('button', { name: 'Kopieren' }));
        expect(await screen.findByText('In die Zwischenablage kopiert')).toBeInTheDocument();
        vi.unstubAllGlobals();
    });
});
