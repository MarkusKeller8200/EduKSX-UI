import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppFooter, footerLinks } from '../src';
import { expectAccessible } from './a11y';

const PFLICHT = {
    version: '0.17.1',
    versionHref: '/versionen',
    helpHref: '/hilfe',
    privacyHref: '/datenschutz',
    legalHref: '/rechtliches',
    sourceUrl: 'https://code.example/tree/v0.17.1',
    issuesUrl: 'https://code.example/issues/new',
};

describe('AppFooter (#123)', () => {
    it('zeigt Version und Links in der verbindlichen Reihenfolge, Modullinks vor Quellcode', () => {
        render(<AppFooter {...PFLICHT} links={[{ label: 'API', href: '/api' }]} />);
        const footer = screen.getByRole('contentinfo');
        const names = within(footer)
            .getAllByRole('link')
            .map((a) => a.textContent + (a.querySelector('[data-wortmarke]')?.getAttribute('aria-label') ?? ''));
        expect(names).toEqual([
            'Version 0.17.1',
            'Hilfe',
            'Datenschutz',
            'Rechtliches',
            'API',
            'Quellcode (AGPL-3.0)',
            'Fehler melden',
            'Developed by MarKusSXCH',
            'Version v0.17.1',
        ]);
        expect(within(footer).getByRole('link', { name: 'Quellcode (AGPL-3.0)' })).toHaveAttribute('rel', 'noopener noreferrer');
        expect(within(footer).getByRole('link', { name: 'Developed by MarKusSXCH' })).toHaveAttribute('href', 'https://markussx.ch/eduksx');
    });

    it('lässt fehlende Links weg und zeigt die Version ohne Link als Text', () => {
        expect(footerLinks({ privacyHref: '/d' }).map((l) => l.label)).toEqual(['Datenschutz']);
        render(<AppFooter version="1.0.0" />);
        expect(screen.getByText('1.0.0')).toHaveTextContent('Version 1.0.0');
        expect(screen.queryByRole('link', { name: /^Version/ })).toBeNull();
    });

    it('Pflichtlinks nach MV8 in fester Reihenfolge, externe in neuem Tab (#236)', () => {
        const alle = {
            ...PFLICHT,
            imprintHref: '/impressum',
            apiHref: '/api/docs',
            developerHref: '/entwickler',
            aiHref: '/ki',
            dataLicense: 'Daten CC BY 4.0',
            dataLicenseUrl: 'https://lizenz.example',
            pagesUrl: 'https://pages.example',
            sponsorUrl: 'https://ko-fi.example',
            links: [{ label: 'Text prüfen', href: '/text' }],
        };
        const links = footerLinks(alle);
        expect(links.map((l) => l.label)).toEqual(['Hilfe', 'Datenschutz', 'Rechtliches', 'Impressum', 'API', 'Entwickler', 'KI-Hinweise', 'Text prüfen', 'Daten CC BY 4.0', 'GitHub Pages', 'Quellcode (AGPL-3.0)', 'Ko-fi', 'Fehler melden']);
        expect(links.filter((l) => l.external).map((l) => l.label)).toEqual(['Daten CC BY 4.0', 'GitHub Pages', 'Quellcode (AGPL-3.0)', 'Ko-fi', 'Fehler melden']);
        expect(footerLinks({ ...alle, pagesUrl: '', sponsorUrl: '' }).map((l) => l.label)).not.toContain('Ko-fi');
        expect(footerLinks({ legalHref: '/r', dataLicense: 'Daten nicht freigegeben' })).toContainEqual({ label: 'Daten nicht freigegeben', href: '/r' });
    });

    it('Links des Frameworks nur für interne Adressen (#277)', () => {
        render(<AppFooter {...PFLICHT} apiHref="/api/docs" linkComponent={({ children, ...p }) => <a data-framework="" {...p}>{children}</a>} />);
        expect(screen.getByRole('link', { name: 'Hilfe' })).toHaveAttribute('data-framework');
        expect(screen.getByRole('link', { name: 'Version 0.17.1' })).toHaveAttribute('data-framework');
        expect(screen.getByRole('link', { name: 'API' })).not.toHaveAttribute('data-framework');
        expect(screen.getByRole('link', { name: 'Quellcode (AGPL-3.0)' })).not.toHaveAttribute('data-framework');
    });

    it('Handy: Links stehen vor der Zeile mit dem Knopf (#277)', () => {
        render(<AppFooter {...PFLICHT} />);
        const button = screen.getByRole('button', { name: 'Version und Links anzeigen' });
        const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
        expect(panel.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('Signatur abschaltbar (M4)', () => {
        render(<AppFooter {...PFLICHT} signature={false} />);
        expect(screen.queryByRole('link', { name: 'Developed by MarKusSXCH' })).toBeNull();
    });

    it('Handy: Ausklapp-Knopf per Tastatur mit aria-expanded und aria-controls', async () => {
        const user = userEvent.setup();
        render(<AppFooter {...PFLICHT} />);
        const button = screen.getByRole('button', { name: 'Version und Links anzeigen' });
        const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
        expect(button).toHaveAttribute('aria-expanded', 'false');
        expect(panel).toHaveAttribute('data-offen', 'nein');
        expect(screen.getByText('v0.17.1')).toBeInTheDocument();
        button.focus();
        await user.keyboard('{Enter}');
        expect(screen.getByRole('button', { name: 'Version und Links ausblenden' })).toHaveAttribute('aria-expanded', 'true');
        expect(panel).toHaveAttribute('data-offen', 'ja');
        await user.keyboard(' ');
        expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('ist sticky und ohne blockierende Barrierefreiheitsfehler', async () => {
        const { container } = render(<AppFooter {...PFLICHT} />);
        expect(screen.getByRole('contentinfo')).toHaveClass('sticky', 'bottom-0');
        await expectAccessible(container, 'AppFooter');
    });
});
