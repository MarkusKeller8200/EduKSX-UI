import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataTable, type DataColumn, type DataRow } from '../src';
import { expectAccessible } from './a11y';

/* Tabelle: Laden, Fehler, Seite für Seite vom Server (#389, KONZEPT-BAUSTEINE 2.4a). Erfundene Daten. */

type P = DataRow & { name: string; alter: number };
const COLS: DataColumn<P>[] = [
    { key: 'name', label: 'Name' },
    { key: 'alter', label: 'Alter', type: 'number' },
];
const ROWS: P[] = [
    { id: '1', name: 'Zoe', alter: 9 },
    { id: '2', name: 'Anna', alter: 12 },
];

describe('Laden und Fehler', () => {
    it('zeigt beim ersten Laden Platzhalter statt «Keine Zeilen», beim Nachladen bleiben die Zeilen', async () => {
        const { container, rerender } = render(<DataTable caption="Personen" columns={COLS} rows={[]} loading />);
        expect(container.querySelectorAll('[data-slot="table-loading"]')).toHaveLength(5);
        expect(container.querySelector('[data-slot="table-empty"]')).toBeNull();
        expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByText('Wird geladen …')).toBeInTheDocument();
        await expectAccessible(container);
        rerender(<DataTable caption="Personen" columns={COLS} rows={ROWS} loading />);
        expect(container.querySelector('[data-slot="table-loading"]')).toBeNull();
        expect(screen.getByText('Zoe')).toBeInTheDocument();
    });

    it('meldet den Fehler mit «Nochmals versuchen» und behält geladene Zeilen', async () => {
        const onRetry = vi.fn();
        const { container, rerender } = render(<DataTable caption="Personen" columns={COLS} rows={[]} error="Keine Verbindung." onRetry={onRetry} />);
        expect(screen.getByRole('alert')).toHaveTextContent('Keine Verbindung.');
        expect(screen.queryByRole('table')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Nochmals versuchen' }));
        expect(onRetry).toHaveBeenCalledOnce();
        await expectAccessible(container);
        rerender(<DataTable caption="Personen" columns={COLS} rows={ROWS} error="Keine Verbindung." />);
        expect(screen.getByText('Zoe')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Nochmals versuchen' })).toBeNull();
    });
});

describe('Seite für Seite vom Server', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('fragt beim Start, wartet beim Tippen, beginnt neu auf Seite 1 und rechnet nicht selbst', () => {
        const onQuery = vi.fn();
        render(<DataTable caption="Personen" columns={COLS} rows={ROWS} groupKeys={['name']} server={{ total: 120, pageSize: 25, onQuery }} />);
        expect(onQuery).toHaveBeenCalledTimes(1);
        expect(onQuery).toHaveBeenLastCalledWith({ page: 1, pageSize: 25, search: '', filters: {}, sort: [], conditions: [], logic: 'and' });
        expect(screen.getByText('120 Zeilen')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Export/ })).toBeNull();
        expect(screen.queryByLabelText('Gruppieren')).toBeNull();

        const seiten = screen.getByRole('navigation', { name: 'Seiten: Personen' });
        fireEvent.click(within(seiten).getByRole('button', { name: 'Seite 3' }));
        expect(onQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 3 }));

        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'an' } });
        fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'ann' } });
        expect(onQuery).toHaveBeenCalledTimes(2);
        act(() => void vi.advanceTimersByTime(300));
        expect(onQuery).toHaveBeenCalledTimes(3);
        expect(onQuery).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, search: 'ann' }));

        fireEvent.click(screen.getByRole('button', { name: /^Name/ }));
        expect(onQuery).toHaveBeenLastCalledWith(expect.objectContaining({ sort: [{ key: 'name', dir: 'asc' }] }));
        // Reihenfolge und Treffer bestimmt der Server
        const zellen = screen.getAllByRole('row').map((z) => z.textContent);
        expect(zellen.findIndex((t) => t?.includes('Zoe'))).toBeLessThan(zellen.findIndex((t) => t?.includes('Anna')));
    });

    it('wiederholt nach einem Fehler die letzte Anfrage', () => {
        const onQuery = vi.fn();
        render(<DataTable caption="Personen" columns={COLS} rows={[]} error="Zeit abgelaufen." server={{ total: 0, onQuery }} />);
        fireEvent.click(screen.getByRole('button', { name: 'Nochmals versuchen' }));
        expect(onQuery).toHaveBeenCalledTimes(2);
        expect(onQuery.mock.calls[1]).toEqual(onQuery.mock.calls[0]);
    });
});
