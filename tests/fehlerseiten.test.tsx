import { render, screen } from '@testing-library/react';
import paket from '../package.json';
import { ErrorPage, ERROR_PAGES, errorPageKind, type ErrorPageKind } from '../src/experimental';
import { FEHLERSEITEN_HTML } from '../src/generated/fehlerseiten';
import { expectAccessible } from './a11y';

// Fehlerseiten (#395, KONZEPT-BAUSTEINE §2.88): im Modul und als Dateien, die unter strenger CSP ohne Modul laufen.
describe('Fehlerseiten (#395)', () => {
    it('Status → Art', () => {
        expect([401, 419, 403, 404, 410, 500, 502].map(errorPageKind)).toEqual(['expired', 'expired', 'forbidden', 'not-found', 'not-found', 'server', 'server']);
    });

    it('Titel, Text, Kennung und Aktion', async () => {
        const { container } = render(<ErrorPage kind="server" reference="7F3A" actions={<button type="button">Nochmals versuchen</button>} />);
        expect(screen.getByRole('heading', { level: 1, name: ERROR_PAGES.server.title })).toBeInTheDocument();
        expect(container).toHaveTextContent('Kennung für den Support: 7F3A');
        await expectAccessible(container);
    });

    it('stehen im Paket', () => {
        expect(paket.exports['./fehlerseiten/*']).toBe('./dist/fehlerseiten/*');
        expect(Object.keys(FEHLERSEITEN_HTML)).toEqual(['403', '404', '419', '500']);
    });

    it.each(Object.keys(ERROR_PAGES) as ErrorPageKind[])('Datei %s: ohne JavaScript und fremde Quellen, Deutsch und Englisch', (art) => {
        const t = ERROR_PAGES[art];
        const html = FEHLERSEITEN_HTML[t.code]!;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        expect(doc.querySelectorAll('script, link, img, iframe, form, object, [src], [style], meta[http-equiv]')).toHaveLength(0);
        expect(html).not.toMatch(/https?:|url\(|@import|\son\w+=|undefined|NaN|\[object|ß/i);
        expect([...doc.querySelectorAll('[href]')].map((a) => a.getAttribute('href'))).toEqual(['/']);
        expect([...doc.querySelectorAll('h1')].map((h) => h.textContent)).toEqual([t.title]);
        expect(doc.querySelector('section[lang="en"] h2')?.textContent).toBe(t.titleEn);
    });
});
