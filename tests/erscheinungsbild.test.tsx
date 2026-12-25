import { act, fireEvent, render, screen } from '@testing-library/react';
import { AppearanceButton, colorSchemeInitScript, readAppearance } from '../src';
import { TOKENS_CSS } from '../src/generated/css';
import { checkA11y } from './a11y';

const KEYS = ['eduksx:theme', 'eduksx:dichte', 'eduksx:bewegung', 'eduksx:transparenz'];
const ATTRS = ['data-theme', 'data-dichte', 'data-bewegung', 'data-transparenz'];

function leeren() {
    KEYS.forEach((k) => window.localStorage.removeItem(k));
    ATTRS.forEach((a) => document.documentElement.removeAttribute(a));
}

// Fenster «Erscheinungsbild» (DS20–DS22, #107): Theme, Dichte, Animationen, Transparenz; nur localStorage.
describe('Erscheinungsbild', () => {
    beforeEach(leeren);
    afterEach(leeren);

    it('tokens.css kennt Dichte (Kompakt nur mit Maus ab sm), Bewegung und Transparenz', () => {
        expect(TOKENS_CSS).toMatch(/@media \(min-width: 40rem\) and \(pointer: fine\) \{\s*:root\[data-dichte="kompakt"\]/);
        expect(TOKENS_CSS).toContain(':root[data-dichte="komfortabel"] {');
        expect(TOKENS_CSS).toContain('[data-dichte-fest] {\n    --spacing: 0.25rem;');
        expect(TOKENS_CSS).toContain(':root[data-bewegung="aus"] {\n    --duration-fast: 0ms;');
        expect(TOKENS_CSS).toContain(':root[data-transparenz="aus"] dialog::backdrop');
    });

    it('ungültige oder nicht freigegebene Werte fallen auf die Vorgabe zurück', () => {
        window.localStorage.setItem('eduksx:theme', 'gibt-es-nicht');
        window.localStorage.setItem('eduksx:dichte', 'riesig');
        expect(readAppearance()).toEqual({ theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false, stil: 'klassisch', moduleSymbols: 'stil' });
        window.localStorage.setItem('eduksx:theme', 'blau');
        expect(readAppearance().theme).toBe('blau');
        expect(readAppearance(undefined, [{ key: 'eduksx', name: 'EduKSX - Orange' }]).theme).toBe('eduksx');
    });

    it('Fenster setzt die Attribute sofort, speichert sie und setzt auf die Vorgabe zurück', async () => {
        const { container } = render(<AppearanceButton />);
        fireEvent.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        expect(screen.getByRole('dialog', { name: 'Erscheinungsbild' })).toBeInTheDocument();
        expect((await checkA11y(container.ownerDocument.body)).blocking.map((v) => v.id)).toEqual([]);

        fireEvent.click(screen.getByRole('radio', { name: 'EduKSX - Violett' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Kompakt' }));
        fireEvent.click(screen.getByRole('checkbox', { name: /Animationen reduzieren/ }));
        fireEvent.click(screen.getByRole('checkbox', { name: /Transparenz deaktivieren/ }));
        const root = document.documentElement;
        expect(root).toHaveAttribute('data-theme', 'violett');
        expect(root).toHaveAttribute('data-dichte', 'kompakt');
        expect(root).toHaveAttribute('data-bewegung', 'aus');
        expect(root).toHaveAttribute('data-transparenz', 'aus');
        expect(window.localStorage.getItem('eduksx:dichte')).toBe('kompakt');

        fireEvent.click(screen.getByRole('button', { name: 'Auf Vorgabe zurücksetzen' }));
        ATTRS.forEach((a) => expect(root).not.toHaveAttribute(a));
        KEYS.forEach((k) => expect(window.localStorage.getItem(k)).toBeNull());
    });

    it('zwei Stellen derselben Seite bleiben gleich', () => {
        render(
            <>
                <AppearanceButton />
                <AppearanceButton />
            </>,
        );
        const [a] = screen.getAllByRole('button', { name: 'Erscheinungsbild' });
        fireEvent.click(a);
        fireEvent.click(screen.getByRole('radio', { name: 'Komfortabel' }));
        act(() => {});
        expect(document.documentElement).toHaveAttribute('data-dichte', 'komfortabel');
    });

    it('Skript gegen Aufblitzen setzt Theme, Dichte, Bewegung und Transparenz', () => {
        window.localStorage.setItem('eduksx:theme', 'blau');
        window.localStorage.setItem('eduksx:dichte', 'komfortabel');
        window.localStorage.setItem('eduksx:bewegung', 'aus');
        window.localStorage.setItem('eduksx:transparenz', 'aus');
        new Function(colorSchemeInitScript())();
        const root = document.documentElement;
        expect(root).toHaveAttribute('data-theme', 'blau');
        expect(root).toHaveAttribute('data-dichte', 'komfortabel');
        expect(root).toHaveAttribute('data-bewegung', 'aus');
        expect(root).toHaveAttribute('data-transparenz', 'aus');
    });
});
