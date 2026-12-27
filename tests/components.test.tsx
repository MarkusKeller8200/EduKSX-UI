import type { ReactElement } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppHeader, BrandWordmark, EduksxIcon, HistoryList, ModuleSwitcher, SideNavHeader, formatDateTime, moduleLinks, type EduksxIconName } from '../src';

describe('BrandWordmark', () => {
    it('schreibt EduKSX-Glossary exakt mit den Segmentfarben', () => {
        render(<BrandWordmark suffix="Glossary" />);
        const mark = screen.getByRole('img', { name: 'EduKSX-Glossary' });
        const tones = [...mark.querySelectorAll('[data-tone]')].map((s) => `${s.getAttribute('data-text')}:${s.getAttribute('data-tone')}`);
        expect(tones).toEqual(['E:violet', 'du:neutral', 'K:orange', 'SX:blue', '-Glossary:neutral']);
        expect(mark).toHaveAttribute('data-wortmarke'); // Logo, WCAG 1.4.3 (#86)
    });
});

describe('Modulwechsel nach S7 (#231)', () => {
    it('übernimmt die Antwort und lässt Adressen ohne https weg', () => {
        const m = moduleLinks({ organization: 'x', modules: [{ module: 'codex', name: 'Codex', url: 'https://codex.example', icon: 'http://unsicher.example/i.svg' }, { module: 'boese', name: 'X', url: 'javascript:alert(1)' }] });
        expect(m).toEqual([{ key: 'codex', name: 'Codex', url: 'https://codex.example' }]);
    });

    it('zeigt laden, leer und nur ein Modul; ohne Angabe bleibt der Knopf bei leerer Liste weg', async () => {
        const user = userEvent.setup();
        const { rerender, container } = render(<ModuleSwitcher modules={[]} />);
        expect(container).toBeEmptyDOMElement();
        rerender(<ModuleSwitcher modules={[]} loading />);
        await user.click(screen.getByRole('button', { name: 'Module' }));
        expect(screen.getByRole('status')).toHaveTextContent('Module werden geladen');
        rerender(<ModuleSwitcher modules={[]} showEmpty />);
        expect(screen.getByRole('status')).toHaveTextContent('Keine Module verfügbar.');
        rerender(<ModuleSwitcher modules={[{ key: 'codex', name: 'Codex', url: 'https://codex.example' }]} current="codex" />);
        expect(screen.getByRole('status')).toHaveTextContent('Keine weiteren Module');
        expect(screen.getByRole('link', { name: 'Codex' })).toHaveAttribute('aria-current', 'page');
    });
});

describe('Symbole im Modulwechsel (#299)', () => {
    it('zeigt bekannte Module mit dem eigenen Symbol, unbekannte mit dem Bild aus S7', async () => {
        const user = userEvent.setup();
        const icon = 'https://x.example/i.svg';
        render(<ModuleSwitcher modules={[{ key: 'codex', name: 'Codex', url: 'https://codex.example', icon }, { key: 'fremd', name: 'Fremd', url: 'https://fremd.example', icon }]} />);
        await user.click(screen.getByRole('button', { name: 'Module' }));
        expect(screen.getByRole('link', { name: 'Codex' }).querySelector('svg')).not.toBeNull();
        expect(screen.getByRole('link', { name: 'Codex' }).querySelector('img')).toBeNull();
        expect(screen.getByRole('link', { name: 'Fremd' }).querySelector('img')).toHaveAttribute('src', icon);
    });
});

describe('AppHeader: stehend, Handy, zweite Zeile (#275)', () => {
    it('setzt --kopf-hoehe nur, wenn sie stehen bleibt', () => {
        const { rerender, unmount } = render(<AppHeader product="X" />);
        expect(document.documentElement.style.getPropertyValue('--kopf-hoehe')).toBe('');
        rerender(<AppHeader product="X" sticky />);
        expect(screen.getByRole('banner')).toHaveClass('sticky');
        expect(document.documentElement.style.getPropertyValue('--kopf-hoehe')).toMatch(/px$/);
        unmount();
        expect(document.documentElement.style.getPropertyValue('--kopf-hoehe')).toBe('');
    });

    it('Menü auf dem Handy: öffnen, Link schliesst, Esc schliesst und gibt den Fokus zurück', async () => {
        const user = userEvent.setup();
        render(<AppHeader product="X" secondRow={<p>Bereich</p>} mobileActions={<button type="button">Konto</button>} mobileMenu={<a href="#begriffe">Begriffe</a>} linkComponent={({ children, ...p }) => <a data-framework="" {...p}>{children}</a>} />);
        expect(screen.getByRole('link', { name: 'EduKSX-X' })).toHaveAttribute('data-framework');
        expect(screen.getByText('Bereich')).toBeInTheDocument();
        const knopf = screen.getByRole('button', { name: 'Menü öffnen' });
        await user.click(knopf);
        await user.click(within(screen.getByRole('dialog', { name: 'Menü' })).getByRole('link', { name: 'Begriffe' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        await user.click(knopf);
        fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(knopf).toHaveFocus();
    });
});

describe('AppHeader: Symbol, Bereich und Menü wie im Glossary (#306, #313)', () => {
    it('zeigt Symbol und Bereich, das Menü hat einen festen Fuss und schliesst auch über Knöpfe', async () => {
        const user = userEvent.setup();
        const suche = vi.fn();
        render(
            <AppHeader
                product="X"
                icon={<svg data-testid="symbol" />}
                area="Administration"
                mobileMenu={(close) => <button type="button" onClick={() => close(suche)}>Suchen</button>}
                mobileMenuFooter={<p>Farbschema</p>}
            />,
        );
        expect(screen.getByRole('link', { name: 'EduKSX-X Administration' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Menü öffnen' }));
        const menue = within(screen.getByRole('dialog', { name: 'Menü' }));
        expect(menue.getByTestId('symbol')).toBeInTheDocument();
        expect(menue.getByText('Farbschema').closest('footer')).not.toBeNull();
        await user.click(menue.getByRole('button', { name: 'Suchen' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        await waitFor(() => expect(suche).toHaveBeenCalledOnce());
    });
});

describe('Modul-Icon links oben (#361)', () => {
    const wurzel = document.documentElement;
    afterEach(() => wurzel.removeAttribute('data-symbole'));
    const symbol = () => document.querySelector('[data-slot="app-header-icon"]');

    it('kommt aus currentModule oder product, sonst EduKSX; die Marke MarKusSXCH hat keines', () => {
        const bild = (ui: ReactElement) => {
            const { unmount } = render(ui);
            const html = symbol()?.querySelector('svg')?.innerHTML;
            unmount();
            return html;
        };
        const soll = (name: EduksxIconName) => bild(<AppHeader icon={<EduksxIcon name={name} />} />);
        expect(bild(<AppHeader product="Glossary" />)).toBe(soll('glossary'));
        expect(bild(<AppHeader product="Stundenplan" currentModule="timetable" />)).toBe(soll('timetable'));
        expect(bild(<AppHeader product="UI" />)).toBe(soll('eduksx'));
        expect(bild(<AppHeader brand="developer" />)).toBeUndefined();
    });

    it('folgt der Wahl der Person sofort', async () => {
        render(<AppHeader product="Glossary" />);
        expect(symbol()?.querySelector('svg')).not.toBeNull();
        for (const set of ['campus-2d', 'buehne-flach', 'clay']) {
            act(() => wurzel.setAttribute('data-symbole', set));
            await waitFor(() => expect(symbol()?.querySelector(`[data-set="${set}"]`)).not.toBeNull());
        }
        act(() => wurzel.setAttribute('data-symbole', 'klar'));
        await waitFor(() => expect(symbol()?.querySelector('svg')).not.toBeNull());
        expect(screen.getByRole('link', { name: 'EduKSX-Glossary' })).toBeInTheDocument();
    });

    it('steht in der Seitenleiste vor der Wortmarke', () => {
        render(<SideNavHeader module="intranet" brand={<BrandWordmark suffix="Intranet" />} />);
        expect(screen.getByRole('link', { name: /EduKSX-Intranet/ }).querySelector('svg')).not.toBeNull();
    });
});

describe('AppHeader und Modulwechsel', () => {
    const modules = [
        { key: 'glossary', name: 'EduKSX-Glossary', url: 'https://glossary.example' },
        { key: 'codex', name: 'EduKSX-Codex', url: 'https://codex.example' },
    ];

    it('öffnet per Tastatur, markiert das aktuelle Modul und schliesst mit Escape', async () => {
        const user = userEvent.setup();
        render(<AppHeader product="Glossary" modules={modules} currentModule="glossary" />);
        const button = screen.getByRole('button', { name: 'Module' });
        button.focus();
        await user.keyboard('{Enter}');
        expect(button).toHaveAttribute('aria-expanded', 'true');
        expect(within(screen.getByRole('list')).getByRole('link', { name: 'EduKSX-Glossary' })).toHaveAttribute('aria-current', 'page');
        await user.keyboard('{Escape}');
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(button).toHaveFocus();
    });

    it('schliesst, wenn der Fokus mit Tab oder Shift+Tab Knopf und Liste verlässt (#12)', async () => {
        const user = userEvent.setup();
        render(
            <>
                <button type="button">davor</button>
                <AppHeader product="Glossary" modules={modules} currentModule="glossary" />
                <button type="button">danach</button>
            </>,
        );
        const button = screen.getByRole('button', { name: 'Module' });
        button.focus();
        await user.keyboard('{Enter}');
        expect(button).toHaveAttribute('aria-expanded', 'true');
        await user.tab();
        expect(screen.getByRole('link', { name: 'EduKSX-Codex' })).toHaveFocus();
        expect(button).toHaveAttribute('aria-expanded', 'true');
        await user.tab();
        expect(screen.getByRole('button', { name: 'danach' })).toHaveFocus();
        expect(button).toHaveAttribute('aria-expanded', 'false');

        button.focus();
        await user.keyboard('{Enter}');
        button.focus();
        await user.tab({ shift: true });
        expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('zeigt ohne Module keinen Modulwechsel', () => {
        render(<AppHeader product="Glossary" />);
        expect(screen.queryByRole('button', { name: 'Module' })).toBeNull();
    });
});

describe('Verlauf', () => {
    it('zeigt Aktionen deutsch, Datum schweizerisch und keine personenbezogenen Werte', () => {
        render(
            <HistoryList
                fieldLabels={{ short_description: 'Kurzbeschreibung', display_name: 'Anzeigename' }}
                entries={[
                    {
                        event_id: '1',
                        action: 'updated',
                        occurred_at: '2026-11-22T02:05:09Z',
                        actor_label: 'Redaktion',
                        source: 'web',
                        changes: { short_description: { old: 'alt', new: 'neu' }, display_name: 'changed' },
                    },
                    { event_id: '2', action: 'restored', occurred_at: '2026-11-21T10:00:00Z', source: 'restore' },
                ]}
            />,
        );
        expect(screen.getByText(/22\.11\.2026 03:05:09/)).toBeInTheDocument();
        expect(screen.getByText(/geändert · Redaktion/)).toBeInTheDocument();
        expect(screen.getByText('Kurzbeschreibung')).toBeInTheDocument();
        expect(screen.getByText('geändert (Wert wird nicht angezeigt)')).toBeInTheDocument();
        expect(screen.getByText(/wiederhergestellt/)).toBeInTheDocument();
        expect(screen.getByText(/Wiederherstellung/)).toBeInTheDocument();
    });

    it('sagt alte und neue Werte für Bildschirmleser mit «vorher»/«nachher» an (#13)', () => {
        render(
            <HistoryList
                entries={[{ event_id: '1', action: 'updated', occurred_at: '2026-11-22T10:00:00Z', changes: { titel: { old: 'alt', new: 'neu' } } }]}
            />,
        );
        const dd = screen.getByText('titel').nextElementSibling as HTMLElement;
        expect(dd.textContent).toBe('vorher: alt → nachher: neu');
        expect(dd.querySelector('del .sr-only')?.textContent).toBe('vorher: ');
        expect(dd.querySelector('ins .sr-only')?.textContent).toBe('nachher: ');
        expect(dd.querySelector('[aria-hidden="true"]')?.textContent).toBe('→');
    });

    it('beschriftet alle vier Aktionen deutsch', () => {
        const actions = ['created', 'updated', 'deleted', 'restored'] as const;
        render(<HistoryList entries={actions.map((action, i) => ({ event_id: String(i), action, occurred_at: '2026-11-22T10:00:00Z' }))} />);
        const texts = screen.getAllByRole('listitem').map((li) => li.textContent);
        expect(texts).toEqual([
            '22.11.2026 11:00:00 · angelegt',
            '22.11.2026 11:00:00 · geändert',
            '22.11.2026 11:00:00 · gelöscht',
            '22.11.2026 11:00:00 · wiederhergestellt',
        ]);
    });

    it('formatiert Datum und Zeit nach DB D2', () => {
        expect(formatDateTime('2026-01-05T23:30:00Z')).toBe('06.01.2026 00:30:00');
    });
});
