import { fireEvent, render, screen } from '@testing-library/react';
import { CONTRAST_MODE, ContrastToggle, checkTheme, colorSchemeInitScript, useContrast } from '../src';
import { TOKENS_CSS } from '../src/generated/css';

// Kontrastmodus «Kontrast erhöht» (DS19): eigener Schalter über jedem Theme, Werte aus tokens/kontrast.json.
describe('Kontrastmodus', () => {
    it('besteht die Kontrastprüfung hell und dunkel', () => {
        expect(checkTheme({ light: { ...CONTRAST_MODE.light }, dark: { ...CONTRAST_MODE.dark } })).toEqual([]);
    });

    it('hat im hellen Modus Text-Kontrast für die Markierung (primary 4,5 : 1)', () => {
        expect(CONTRAST_MODE.light.primary).toBe('#a85400');
        expect(CONTRAST_MODE.light['primary-foreground']).toBe('#ffffff');
    });

    it('steht in tokens.css nach den Themes, hell und dunkel', () => {
        const kontrast = TOKENS_CSS.indexOf(':root[data-kontrast="an"] {');
        expect(kontrast).toBeGreaterThan(TOKENS_CSS.lastIndexOf('/* Theme «'));
        // Kontrastmodus je Theme (#105) folgt danach und ist spezifischer.
        expect(TOKENS_CSS.indexOf('/* Kontrastmodus im Theme «')).toBeGreaterThan(kontrast);
        expect(TOKENS_CSS).toContain(':root.dark[data-kontrast="an"] {');
    });

    it('Schalter setzt data-kontrast und speichert nur «an»', () => {
        function Probe() {
            const [on, setOn] = useContrast();
            return <ContrastToggle value={on} onChange={setOn} />;
        }
        render(<Probe />);
        const knopf = screen.getByRole('button', { name: 'Kontrast erhöht' });
        expect(knopf).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(knopf);
        expect(knopf).toHaveAttribute('aria-pressed', 'true');
        expect(document.documentElement).toHaveAttribute('data-kontrast', 'an');
        expect(window.localStorage.getItem('eduksx:kontrast')).toBe('an');
        fireEvent.click(knopf);
        expect(document.documentElement).not.toHaveAttribute('data-kontrast');
        expect(window.localStorage.getItem('eduksx:kontrast')).toBeNull();
    });

    it('Skript gegen Aufblitzen setzt auch den Kontrastmodus', () => {
        window.localStorage.setItem('eduksx:kontrast', 'an');
        document.documentElement.removeAttribute('data-kontrast');
        new Function(colorSchemeInitScript())();
        expect(document.documentElement).toHaveAttribute('data-kontrast', 'an');
        window.localStorage.removeItem('eduksx:kontrast');
        document.documentElement.removeAttribute('data-kontrast');
    });
});

