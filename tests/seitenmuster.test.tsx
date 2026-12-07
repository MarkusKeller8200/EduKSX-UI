import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ColumnMapping, ErrorSummary, Field, FormActions, Input, Wizard, guessMapping, missingTargets, parseCsv, type ColumnMap, type ImportTarget } from '../src';
import { expectAccessible } from './a11y';

const ZIELE: ImportTarget[] = [
    { key: 'name', label: 'Name', required: true, aliases: ['Bezeichnung'] },
    { key: 'inventar', label: 'Inventarnummer', required: true, aliases: ['Inv-Nr'] },
    { key: 'ort', label: 'Standort', aliases: ['Raum'] },
];

describe('Seitenmuster Import: parseCsv, guessMapping, ColumnMapping (#149)', () => {
    it('liest CSV mit Semikolon, Anführungszeichen, BOM und leeren Zeilen', () => {
        expect(parseCsv('﻿Name;Notiz\r\nLaptop 1;"mit ""Hülle""; neu"\r\n\r\nTablet;\n')).toEqual([
            ['Name', 'Notiz'],
            ['Laptop 1', 'mit "Hülle"; neu'],
            ['Tablet', ''],
        ]);
    });

    it('erkennt Komma und Tabulator als Trennzeichen', () => {
        expect(parseCsv('a,b\n1,2')).toEqual([
            ['a', 'b'],
            ['1', '2'],
        ]);
        expect(parseCsv('a\tb\n1\t2')[1]).toEqual(['1', '2']);
    });

    it('schlägt die Zuordnung nach Name und Alternativnamen vor, ohne Gross/Klein und Satzzeichen', () => {
        const map = guessMapping(['BEZEICHNUNG', 'inv-nr', 'Bemerkung'], ZIELE);
        expect(map).toEqual({ name: 0, inventar: 1, ort: null });
        expect(missingTargets(ZIELE, map)).toEqual([]);
        expect(missingTargets(ZIELE, { ...map, inventar: null }).map((t) => t.key)).toEqual(['inventar']);
    });

    it('zeigt je Feld eine Auswahl mit Beispielwert und markiert fehlende Pflichtfelder', async () => {
        function Test() {
            const [map, setMap] = useState<ColumnMap>({ name: 0, inventar: null, ort: null });
            return <ColumnMapping headers={['Bezeichnung', 'Inv-Nr']} targets={ZIELE} mapping={map} onMappingChange={setMap} sample={['Laptop 7', 'INV-2025-007']} />;
        }
        const { container } = render(<Test />);
        expect(screen.getByText('Laptop 7')).toBeInTheDocument();
        expect(screen.getByText('Pflichtfeld: Spalte wählen')).toBeInTheDocument();
        await userEvent.selectOptions(screen.getByRole('combobox', { name: /Inventarnummer/ }), 'Inv-Nr');
        expect(screen.queryByText('Pflichtfeld: Spalte wählen')).not.toBeInTheDocument();
        expect(screen.getByText('INV-2025-007')).toBeInTheDocument();
        await expectAccessible(container, 'ColumnMapping');
    });
});

describe('Seitenmuster Formular: ErrorSummary, FormActions (#148)', () => {
    it('Fehlerübersicht bekommt den Fokus, nennt die Anzahl und springt ins Feld', async () => {
        const { container } = render(
            <>
                <ErrorSummary errors={[{ field: 'f-name', message: 'Name angeben.' }, { field: 'f-ort', message: 'Ort angeben.' }]} />
                <Field id="f-name" label="Name" error="Name angeben.">
                    <Input />
                </Field>
                <Field id="f-ort" label="Ort" error="Ort angeben.">
                    <Input />
                </Field>
            </>,
        );
        const box = screen.getByRole('alert');
        expect(box).toHaveFocus();
        expect(box).toHaveTextContent('Bitte 2 Angaben korrigieren');
        await userEvent.click(screen.getByRole('link', { name: 'Ort angeben.' }));
        expect(screen.getByRole('textbox', { name: 'Ort' })).toHaveFocus();
        await expectAccessible(container, 'ErrorSummary');
    });

    it('ohne Fehler erscheint nichts', () => {
        const { container } = render(<ErrorSummary errors={[]} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('Speichern-Leiste zeigt ungespeicherte Änderungen als Text', async () => {
        const save = vi.fn();
        const { rerender } = render(<FormActions onSave={save} onCancel={() => {}} />);
        expect(screen.queryByText('Ungespeicherte Änderungen')).not.toBeInTheDocument();
        rerender(<FormActions dirty onSave={save} onCancel={() => {}} />);
        expect(screen.getByText('Ungespeicherte Änderungen')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Speichern' }));
        expect(save).toHaveBeenCalled();
    });
});

describe('Seitenmuster Assistent: Wizard (#148)', () => {
    it('prüft den Schritt, zeigt die Übersicht mit «Ändern» und schliesst ab', async () => {
        const fertig = vi.fn();
        function Test() {
            const [name, setName] = useState('');
            return (
                <Wizard
                    finishLabel="Erfassen"
                    onFinish={fertig}
                    steps={[
                        {
                            id: 'a',
                            title: 'Name',
                            validate: () => (name ? null : 'Name angeben.'),
                            content: (
                                <Field label="Name">
                                    <Input value={name} onChange={(e) => setName(e.target.value)} />
                                </Field>
                            ),
                        },
                        { id: 'b', title: 'Zweiter Schritt', content: <p>Nichts zu tun.</p> },
                    ]}
                    summary={(goTo) => (
                        <button type="button" onClick={() => goTo(0)}>
                            Name ändern: {name}
                        </button>
                    )}
                />
            );
        }
        const { container } = render(<Test />);
        expect(screen.getByText('Schritt 1 von 3')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
        expect(screen.getByText('Name angeben.')).toBeInTheDocument();
        await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Laptop 7');
        await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
        expect(screen.getByRole('heading', { name: 'Zweiter Schritt' })).toHaveFocus();
        await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
        expect(screen.getByRole('heading', { name: 'Übersicht' })).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Name ändern: Laptop 7' }));
        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Laptop 7');
        await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
        await userEvent.click(screen.getByRole('button', { name: 'Weiter' }));
        await expectAccessible(container, 'Wizard');
        await userEvent.click(screen.getByRole('button', { name: 'Erfassen' }));
        expect(fertig).toHaveBeenCalledTimes(1);
    });

    it('zeigt einen Fehler beim Abschluss im Assistenten', async () => {
        render(<Wizard steps={[{ id: 'a', title: 'Eins', content: null }]} onFinish={() => Promise.reject(new Error('Server nicht erreichbar.'))} />);
        await userEvent.click(screen.getByRole('button', { name: 'Abschliessen' }));
        expect(await screen.findByText('Server nicht erreichbar.')).toBeInTheDocument();
    });
});
