import { BUILTIN_THEMES, CONTRAST_MODE, checkTheme } from '../src';
import { defaultColors } from '../src/contrast';
import { TOKENS_CSS } from '../src/generated/css';

// Mitgelieferte Themes (DS11, #42, #105): Standard «EduKSX - Orange» plus je Farbe der Wortmarke ein Theme; hoher
// Kontrast ist der Kontrastmodus (DS19). Jedes besteht die Kontrastprüfung, ohne und mit Kontrastmodus.
describe('Mitgelieferte Themes', () => {
    it('sind Blau, Violett und Neutral (Orange ist der Standard)', () => {
        expect(BUILTIN_THEMES.map((t) => t.key)).toEqual(['blau', 'violett', 'neutral']);
        expect(BUILTIN_THEMES.map((t) => t.name)).toEqual(['EduKSX - Blau', 'EduKSX - Violett', 'EduKSX - Neutral']);
    });

    it('Violett folgt der Markenfarbe, Blau so nah wie möglich an der Marke', () => {
        const farbe = (key: string) => BUILTIN_THEMES.find((t) => t.key === key)!;
        expect((farbe('violett').light as Record<string, string>).primary).toBe('#7952b3');
        expect((farbe('blau').light as Record<string, string>).primary).toBe('#007bb6');
        expect((farbe('neutral').light as Record<string, string>).primary).toBe('#222222');
    });

    it.each(BUILTIN_THEMES.map((t) => [t.name, t] as const))('%s hat fünf verschiedene Diagrammfarben (#386)', (_name, theme) => {
        for (const mode of ['light', 'dark'] as const) {
            const farben = [1, 2, 3, 4, 5].map((n) => (theme[mode] as Record<string, string>)[`chart-${n}`] ?? defaultColors(mode)[`chart-${n}`]);
            expect(new Set(farben).size, `${mode}: ${farben.join(', ')}`).toBe(5);
        }
    });

    it.each(BUILTIN_THEMES.map((t) => [t.name, t] as const))('%s besteht die Kontrastprüfung hell und dunkel', (_name, theme) => {
        expect(checkTheme({ light: { ...theme.light }, dark: { ...theme.dark } })).toEqual([]);
    });

    it.each(BUILTIN_THEMES.map((t) => [t.name, t] as const))('%s besteht die Kontrastprüfung im Kontrastmodus', (_name, theme) => {
        expect(
            checkTheme({
                light: { ...theme.light, ...CONTRAST_MODE.light, ...theme.kontrast.light },
                dark: { ...theme.dark, ...CONTRAST_MODE.dark, ...theme.kontrast.dark },
            }),
        ).toEqual([]);
    });

    it.each(BUILTIN_THEMES.map((t) => [t.key] as const))('%s steht in tokens.css für hell, dunkel und Kontrastmodus', (key) => {
        expect(TOKENS_CSS).toContain(`[data-theme="${key}"] {`);
        expect(TOKENS_CSS).toContain(`.dark[data-theme="${key}"],`);
        expect(TOKENS_CSS).toContain(`:root[data-kontrast="an"][data-theme="${key}"],`);
        expect(TOKENS_CSS).toContain(`:root.dark[data-kontrast="an"][data-theme="${key}"],`);
    });
});
