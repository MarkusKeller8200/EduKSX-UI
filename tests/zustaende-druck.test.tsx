import { render, screen } from '@testing-library/react';
import { TOKENS_CSS as tokensCss } from '../src/generated/css';
import { Alert, Badge, Banner, Button, Checkbox, Field, Input, PendingBadge, PrintHeader, printDate, Switch, Table, TableBody, TableEmpty, Tabs } from '../src';
import { expectAccessible } from './a11y';

describe('Zustände mit Merkmal im Code (#141, KONZEPT-MARKE 5.4)', () => {
    it('Angehakt, teilweise und Schalter', () => {
        render(
            <>
                <Checkbox label="Alle" indeterminate checked={false} onChange={() => undefined} />
                <Checkbox label="Eine" checked onChange={() => undefined} />
                <Switch label="Ton" checked onCheckedChange={() => undefined} />
            </>,
        );
        expect(screen.getByLabelText('Alle')).toHaveAttribute('data-state', 'indeterminate');
        expect(screen.getByLabelText('Eine')).toHaveAttribute('data-state', 'checked');
        expect(screen.getByRole('switch')).toHaveAttribute('data-state', 'checked');
    });

    it('Ausgewählt, Nur lesen, Lädt, Leer, Wartet, Offline, Erfolg', async () => {
        const { container } = render(
            <>
                <Tabs label="Ansicht" defaultValue="a" tabs={[{ id: 'a', title: 'A', content: 'Inhalt A' }, { id: 'b', title: 'B', content: 'Inhalt B' }]} />
                <Field label="Kürzel">
                    <Input readOnly defaultValue="MUS" />
                </Field>
                <Button loading>Speichern</Button>
                <Table>
                    <TableBody>
                        <TableEmpty colSpan={1}>Keine Personen.</TableEmpty>
                    </TableBody>
                </Table>
                <PendingBadge />
                <Banner variant="offline">Keine Verbindung.</Banner>
                <Alert variant="success">Gespeichert.</Alert>
                <Badge variant="warning">läuft ab</Badge>
            </>,
        );
        expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('data-state', 'selected');
        expect(screen.getByLabelText('Kürzel')).toHaveAttribute('data-readonly', 'true');
        expect(screen.getByRole('button', { name: /Speichern/ })).toHaveAttribute('data-loading', 'true');
        expect(container.querySelector('[data-empty]')).toHaveTextContent('Keine Personen.');
        expect(screen.getByText('wird geprüft').closest('[data-state="pending"]')).not.toBeNull();
        expect(container.querySelector('[data-offline]')).toHaveAccessibleName('Offline');
        expect(container.querySelector('[data-slot="alert"]')).toHaveAttribute('data-status', 'success');
        expect(screen.getByText('läuft ab')).toHaveAttribute('data-status', 'warning');
        await expectAccessible(container);
    });
});

describe('Druck (#143, KONZEPT-TOKENS §5b)', () => {
    it('Druckdatum TT.MM.JJJJ', () => {
        expect(printDate(new Date(2026, 11, 7))).toBe('07.12.2026');
        expect(printDate(new Date(2027, 0, 3))).toBe('03.01.2027');
    });

    it('PrintHeader nur im Druck, mit Titel und Datum', () => {
        const { container } = render(<PrintHeader title="Klassenliste" date={new Date(2026, 11, 7)} />);
        const kopf = container.querySelector('[data-slot="print-header"]');
        expect(kopf).toHaveAttribute('data-print', 'only');
        expect(kopf).toHaveTextContent('Klassenliste');
        expect(kopf?.querySelector('style')?.textContent).toContain('Gedruckt am 07.12.2026');
    });

    it('tokens.css enthält die Druckregeln', () => {
        const druck = tokensCss.slice(tokensCss.indexOf('@media print'));
        expect(druck).toContain('--background: #ffffff !important;');
        expect(druck).toContain('display: table-header-group;');
        expect(druck).toContain('break-inside: avoid;');
        expect(druck).toContain('[data-print="hide"]');
        expect(druck).toContain('counter(page)');
        expect(tokensCss).toMatch(/@media screen \{\s*\[data-print="only"\]/);
    });
});

describe('Ebenen-Tokens (#142)', () => {
    it('tokens.css hat alle Ebenen in fester Reihenfolge', () => {
        const werte = ['base', 'raised', 'header', 'dropdown', 'overlay', 'dialog', 'toast', 'tooltip'].map((n) => {
            const m = tokensCss.match(new RegExp(`--layer-${n}: (\\d+);`));
            expect(m, n).not.toBeNull();
            return Number(m![1]);
        });
        expect([...werte].sort((a, b) => a - b)).toEqual(werte);
        expect(new Set(werte).size).toBe(werte.length);
    });
});
