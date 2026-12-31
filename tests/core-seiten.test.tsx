import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CoreRechteSeite } from '../site/src/sections/core/rechte';
import { SystemStatus, systemStatusOf, type SystemStatusData } from '../src/experimental';
import { expectAccessible } from './a11y';

/* Systemzustand (#479) und Core-Seiten der Testseite (#484): erfundene Daten. */

const DATEN: SystemStatusData = {
    module: 'Beispielmodul',
    version: '1.4.0',
    core_version: null,
    stage: 'prod',
    checks: [
        { area: 'Daten', name: 'Datenbank', status: 'ok', hint: 'db.intern.example' },
        { area: 'Betrieb', name: 'E-Mail', status: 'warning', hint: 'Testmail senden.' },
    ],
};

describe('SystemStatus (#479)', () => {
    it('zeigt Version, Umgebung und Zustand als Text; unbekannte Core-Version', async () => {
        const { container } = render(<SystemStatus data={DATEN} checkedAt="16.03.2027, 10:20" />);
        const box = screen.getByRole('region', { name: 'Systemzustand' });
        for (const text of ['1.4.0', 'Produktion', 'unbekannt', '16.03.2027, 10:20', 'Testmail senden.']) expect(box).toHaveTextContent(text);
        expect(within(screen.getByRole('list', { name: 'Daten' })).getByText('In Ordnung')).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('einzelne Punkte brauchen Aufmerksamkeit');
        expect(box).not.toHaveTextContent('PHP');
        await expectAccessible(container);
    });

    it('Werte der Umgebung und Hinweise bestandener Prüfungen erscheinen nicht (ADS8)', () => {
        const mehr = { ...DATEN, environment: [{ name: 'DB_HOST', value: 'geheim.intern.example' }] };
        const { container } = render(<SystemStatus data={mehr} />);
        expect(container.innerHTML).not.toContain('intern.example');
        expect(container.innerHTML).not.toContain('DB_HOST');
    });

    it('schlechtester Zustand zählt; ein unbekannter gilt als Warnung', () => {
        const [ok, warnung] = DATEN.checks;
        expect(systemStatusOf([])).toBe('ok');
        expect(systemStatusOf([ok, warnung, { ...ok, status: 'error' }])).toBe('error');
        expect(systemStatusOf([ok, { ...ok, status: 'constructor' as 'ok' }])).toBe('warning');
    });

    it('neue Version: Link nur mit https', () => {
        const update = { enabled: true, latest: '1.5.0', newer: true, url: 'https://example.ch/neu' };
        const { rerender } = render(<SystemStatus data={{ ...DATEN, update }} />);
        expect(screen.getByRole('link', { name: 'Was ist neu' })).toHaveAttribute('href', 'https://example.ch/neu');
        rerender(<SystemStatus data={{ ...DATEN, update: { ...update, url: 'javascript:alert(1)' } }} />);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByText(/1\.5\.0/)).toBeInTheDocument();
    });

    it('Erneut prüfen: läuft nur einmal, Fehlschlag und Ladefehler zeigen keine alten Angaben', async () => {
        const user = userEvent.setup();
        let scheitern = () => {};
        const onRecheck = vi.fn(() => new Promise<void>((_, reject) => (scheitern = () => reject(new Error('intern')))));
        const { rerender } = render(<SystemStatus data={DATEN} onRecheck={onRecheck} />);
        const knopf = screen.getByRole('button', { name: /Erneut prüfen/ });
        await user.click(knopf);
        await user.click(knopf);
        expect(onRecheck).toHaveBeenCalledTimes(1);
        scheitern();
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Systemzustand nicht verfügbar'));
        expect(screen.queryByText('1.4.0')).toBeNull();
        expect(document.body).not.toHaveTextContent('intern');
        rerender(<SystemStatus key="neu" data={DATEN} loadProblem />);
        expect(screen.queryByText('1.4.0')).toBeNull();
    });
});

describe('Seite «Rechte und Rollen» (#484)', () => {
    const zelle = (recht: string, spalte: number) => within(screen.getByRole('rowheader', { name: new RegExp(recht) }).closest('tr')!).getAllByRole('cell')[spalte];
    const LEHRPERSON = 0;
    const KLASSE = 1;
    const LEITUNG = 3;
    const waehlen = async (user: ReturnType<typeof userEvent.setup>, funktion: RegExp, wahl: RegExp) => {
        await user.click(within(screen.getByRole('radiogroup', { name: funktion })).getByRole('radio', { name: wahl }));
        await user.click(screen.getByRole('button', { name: /^Freigeben/ }));
        const dialog = await screen.findByRole('dialog');
        for (const feld of within(dialog).queryAllByRole('checkbox')) await user.click(feld);
        await user.click(within(dialog).getByRole('button', { name: /Freigeben/ }));
    };

    it('Weglassen wirkt auch auf die geerbten Rechte; Zurücksetzen stellt alles her', async () => {
        const user = userEvent.setup();
        render(<CoreRechteSeite />);
        expect(zelle('Absenzen erfassen', LEHRPERSON)).toHaveTextContent('direkt');
        expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('geerbt');
        await waehlen(user, /: Lehrperson ergibt/, /Weglassen/);
        await waitFor(() => expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('kein Recht'), { timeout: 3000 });
        await user.click(screen.getByRole('button', { name: 'Beispiel zurücksetzen' }));
        expect(zelle('Absenzen erfassen', KLASSE)).toHaveTextContent('geerbt');
    });

    it('Weitreichendes Recht gilt erst nach der zweiten Person', async () => {
        const user = userEvent.setup();
        render(<CoreRechteSeite />);
        await waehlen(user, /Schulleitung ergibt/, /Zuordnen/);
        const zweite = await screen.findByRole('button', { name: /Als zweite Person/ }, { timeout: 3000 });
        expect(zelle('Arztzeugnisse', LEITUNG)).toHaveTextContent('kein Recht');
        await user.click(zweite);
        expect(zelle('Arztzeugnisse', LEITUNG)).toHaveTextContent('direkt');
    });

    it('speichert nichts im Browser und fragt nichts ab', async () => {
        const user = userEvent.setup();
        const setItem = vi.spyOn(Storage.prototype, 'setItem');
        const holen = vi.spyOn(globalThis, 'fetch');
        render(<CoreRechteSeite />);
        await user.selectOptions(screen.getByRole('combobox', { name: /Funktion für/ }), 'Schulleitung');
        expect(setItem).not.toHaveBeenCalled();
        expect(holen).not.toHaveBeenCalled();
        vi.restoreAllMocks();
    });
});
