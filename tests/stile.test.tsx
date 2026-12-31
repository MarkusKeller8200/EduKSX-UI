import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AppearanceButton, APPEARANCE_STYLES, BUILTIN_THEMES, Button, ModuleSwitcher, checkTheme, colorSchemeInitScript, readAppearance } from '../src';
import { ModuleSymbol, PublicHero, moduleSymbolName, resolveModuleSymbols } from '../src/experimental';
import { THEME_CSS, TOKENS_CSS } from '../src/generated/css';
import { STYLES, TOKENS } from '../src/generated/tokens';
import { checkA11y } from './a11y';

const root = document.documentElement;
const leeren = () => {
    window.localStorage.clear();
    ['data-stil', 'data-symbole', 'data-kontrast', 'data-theme'].forEach((a) => root.removeAttribute(a));
};

// Stile neben dem Theme (DS20, #287): Klassisch, Campus, Bühne, Clay, Glas; Modul-Symbole und Startbild.
describe('Stile', () => {
    beforeEach(leeren);
    afterEach(leeren);

    it('sind Klassisch, Campus, Bühne, Clay und Glas', () => {
        expect(APPEARANCE_STYLES.map((s) => s.name)).toEqual(['Klassisch', 'Campus', 'Bühne', 'Clay', 'Glas']);
    });

    const themes = [{ name: 'EduKSX - Orange', light: {}, dark: {} }, ...BUILTIN_THEMES];
    const faelle = STYLES.flatMap((s) =>
        (['page', 'hero'] as const).flatMap((f) => (s[f] ? themes.flatMap((t) => (['light', 'dark'] as const).flatMap((m) => s[f]![m].map((farbe) => [s.name, f, t.name, m, farbe, t] as const))) : [])),
    );
    it.each(faelle)('%s, Fläche %s, %s, %s: %s besteht die Kontrastprüfung', (_stil, flaeche, _theme, mode, farbe, theme) => {
        const funde = checkTheme({ [mode]: { ...theme[mode], background: farbe } })
            // Nur Schrift und Linien direkt auf der Fläche. `input` ausgenommen: Felder und Umriss-Knöpfe haben eine eigene
            // Füllung (`background`), ihr Rahmen hebt sich davon ab. Auf dem Startbild stehen keine dünnen Markierungen.
            .filter((x) => x.mode === mode && x.background === 'background' && x.foreground !== 'input')
            .filter((x) => flaeche === 'page' || !['primary-mark', 'primary'].includes(x.foreground));
        expect(funde).toEqual([]);
    });

    it('setzen keine Farb-Tokens und lassen Kontrast und Klassisch unberührt', () => {
        for (const s of STYLES) {
            const block = TOKENS_CSS.split(`[data-stil="${s.key}"] {\n`)[1].split('}')[0];
            for (const name of ['background', 'foreground', 'primary', 'card', 'border']) expect(block).not.toContain(`--${name}:`);
        }
        expect(TOKENS_CSS).toMatch(/:root\[data-kontrast="an"\] \[data-stil\][^{]*\{\s*--stil-page: var\(--background\);\s*--stil-page-bild: none;/);
        expect(TOKENS_CSS).toContain('[data-stil] [data-wortmarke] {\n    font-family: var(--font-sans);');
        expect(TOKENS_CSS).toMatch(/:root \{[^}]*--font-title: Inter, system-ui, sans-serif;/);
        expect(THEME_CSS).toContain('@utility typo-h1 {\n    font-family: var(--font-title);');
        expect(THEME_CSS).toContain('@utility typo-body {\n    font-family: var(--font-sans);');
    });

    it('Clay: Karten mit Schatten innen statt Rand, im Kontrastmodus und im Druck mit Rand', () => {
        expect(TOKENS_CSS).toMatch(/\[data-stil="clay"\] \{[^}]*--shadow-card: 0 8px 22px 0 [^;]*, inset -3px -4px 8px 0 /);
        const regeln = TOKENS_CSS.split('/* Plastisch:')[1].split('\n}\n')[0];
        expect(regeln).toContain('@media screen {');
        for (const r of regeln.match(/^ {4}:root.*\{$/gm)!) expect(r).toContain(':not([data-kontrast="an"])');
        expect(TOKENS_CSS.match(/\/\* Plastisch:/g)).toHaveLength(1);
    });

    it('Glas: Schrift auf durchscheinenden Karten und der Seitenleiste besteht über jeder Stelle des Verlaufs', () => {
        const glas = STYLES.find((s) => s.key === 'glas')!;
        const anteil = Number(TOKENS_CSS.match(/--glas-karte: (\d+)%/)![1]) / 100;
        const mischen = (oben: string, unten: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(oben.slice(i, i + 2), 16) * anteil + parseInt(unten.slice(i, i + 2), 16) * (1 - anteil)).toString(16).padStart(2, '0')).join('')}`;
        for (const t of themes)
            for (const mode of ['light', 'dark'] as const)
                for (const seite of glas.page![mode])
                    for (const name of ['card', 'sidebar'] as const) {
                        const voll = (t[mode] as Record<string, string>)[name] ?? TOKENS.find((x) => x.name === name)![mode];
                        const funde = checkTheme({ [mode]: { ...t[mode], [name]: mischen(voll, seite) } }).filter((x) => x.mode === mode && x.background === name);
                        expect(funde, `${t.name} ${mode} ${name} ${seite}`).toEqual([]);
                    }
    });

    it('Glas ist deckend im Kontrastmodus, ohne Transparenz und im Druck', () => {
        const regeln = TOKENS_CSS.split('/* Glas:')[1].split('\n}\n')[0];
        expect(regeln).toContain('@media screen {');
        // Safari und Firefox kennen die Abfrage nicht: Sie darf nur abschalten, nie Bedingung für das Glas sein
        expect(TOKENS_CSS).not.toContain('prefers-reduced-transparency: no-preference');
        expect(TOKENS_CSS).toMatch(/@media \(prefers-reduced-transparency: reduce\) \{\n {4}:root \{\n {8}--glas-karte: 100%;\n {8}--glas-leiste: 100%;/);
        // Menüs der Kopfzeile liegen über der Pfad-Leiste
        expect(regeln).toContain('z-index: var(--layer-header);');
        for (const r of regeln.match(/^ {4}:root.*\{$/gm)!) {
            expect(r).toContain(':not([data-kontrast="an"])');
            expect(r).toContain(':not([data-transparenz="aus"])');
        }
        expect(TOKENS_CSS.match(/\/\* Glas:/g)).toHaveLength(1);
    });

    it('Fenster wechselt Stil und Symbole unabhängig vom Theme und setzt auf die Vorgabe des Moduls zurück', async () => {
        window.localStorage.setItem('eduksx:theme', 'blau');
        render(<AppearanceButton defaults={{ theme: 'eduksx', density: 'normal', reduceMotion: false, reduceTransparency: false, stil: 'buehne' }} />);
        expect(root).toHaveAttribute('data-stil', 'buehne');
        fireEvent.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        const stil = screen.getByRole('group', { name: 'Stil' });
        fireEvent.click(within(stil).getByRole('radio', { name: 'Campus' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Klar' }));
        expect(root).toHaveAttribute('data-stil', 'campus');
        expect(root).toHaveAttribute('data-symbole', 'klar');
        expect(root).toHaveAttribute('data-theme', 'blau');
        expect(window.localStorage.getItem('eduksx:stil')).toBe('campus');
        expect((await checkA11y(document.body)).blocking.map((v) => v.id)).toEqual([]);
        fireEvent.click(within(stil).getByRole('radio', { name: 'Klassisch' }));
        expect(root).not.toHaveAttribute('data-stil');
        fireEvent.click(screen.getByRole('button', { name: 'Auf Vorgabe zurücksetzen' }));
        expect(root).toHaveAttribute('data-stil', 'buehne');
        expect(root).not.toHaveAttribute('data-symbole');
        expect(window.localStorage.getItem('eduksx:stil')).toBeNull();
    });

    it('nicht freigegebene und ungültige Stile fallen auf die Vorgabe; mit einem Stil entfällt die Auswahl', () => {
        window.localStorage.setItem('eduksx:stil', 'papier');
        window.localStorage.setItem('eduksx:modul-symbole', 'x');
        expect(readAppearance()).toMatchObject({ stil: 'klassisch', moduleSymbols: 'stil' });
        window.localStorage.setItem('eduksx:stil', 'buehne');
        const nur = APPEARANCE_STYLES.filter((s) => s.key === 'klassisch');
        expect(readAppearance(undefined, undefined, nur).stil).toBe('klassisch');
        render(<AppearanceButton styles={nur} />);
        fireEvent.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        expect(screen.queryByRole('group', { name: 'Stil' })).toBeNull();
        expect(screen.queryByRole('group', { name: 'Modul-Symbole' })).toBeNull();
    });

    it('Skript gegen Aufblitzen setzt Stil und Symbole, nur bekannte Werte', () => {
        window.localStorage.setItem('eduksx:stil', 'campus');
        window.localStorage.setItem('eduksx:modul-symbole', 'campus-3d');
        new Function(colorSchemeInitScript())();
        expect(root).toHaveAttribute('data-stil', 'campus');
        expect(root).toHaveAttribute('data-symbole', 'campus-2d'); // früher wählbar
        window.localStorage.setItem('eduksx:modul-symbole', 'buehne-flach');
        new Function(colorSchemeInitScript())();
        expect(root).toHaveAttribute('data-symbole', 'buehne-flach');
        window.localStorage.setItem('eduksx:stil', 'clay');
        window.localStorage.setItem('eduksx:modul-symbole', 'clay');
        new Function(colorSchemeInitScript())();
        expect(root).toHaveAttribute('data-stil', 'clay');
        expect(root).toHaveAttribute('data-symbole', 'clay');
        window.localStorage.setItem('eduksx:stil', 'glas');
        new Function(colorSchemeInitScript())();
        expect(root).toHaveAttribute('data-stil', 'glas');
        leeren();
        window.localStorage.setItem('eduksx:stil', 'x"onload');
        new Function(colorSchemeInitScript())();
        expect(root).not.toHaveAttribute('data-stil');
    });
});

describe('Modul-Symbole', () => {
    beforeEach(leeren);
    afterEach(leeren);

    it('«Wie Stil» löst auf: je Stil ein Set, im Kontrastmodus Klar', () => {
        expect(resolveModuleSymbols('stil', 'klassisch')).toBe('klar');
        expect(resolveModuleSymbols('stil', 'campus')).toBe('campus-2d');
        expect(resolveModuleSymbols('stil', 'campus', true)).toBe('klar');
        expect(resolveModuleSymbols('stil', 'buehne')).toBe('buehne-flach');
        expect(resolveModuleSymbols('stil', 'buehne', true)).toBe('klar');
        expect(resolveModuleSymbols('stil', 'clay')).toBe('clay');
        expect(resolveModuleSymbols('stil', 'clay', true)).toBe('klar');
        expect(resolveModuleSymbols('stil', 'glas')).toBe('campus-2d');
        expect(resolveModuleSymbols('campus-2d', 'klassisch', true)).toBe('campus-2d');
        expect(moduleSymbolName('glossary')).toBe('glossary');
        expect(moduleSymbolName('gibt-es-nicht')).toBeUndefined();
    });

    it('zeigt genau fünf Kacheln; ein gespeichertes Campus 3D wird zu Campus 2D', () => {
        window.localStorage.setItem('eduksx:modul-symbole', 'campus-3d');
        expect(readAppearance().moduleSymbols).toBe('campus-2d');
        render(<AppearanceButton />);
        fireEvent.click(screen.getByRole('button', { name: 'Erscheinungsbild' }));
        const wahl = within(screen.getByRole('group', { name: 'Modul-Symbole' })).getAllByRole('radio');
        expect(wahl.map((r) => r.getAttribute('aria-label'))).toEqual(['Wie Stil', 'Klar', 'Campus 2D', 'Bühne', 'Clay']);
        expect(wahl[2]).toBeChecked();
    });

    it('Campus 3D und Bühne Podest lassen sich für Internetseiten fest setzen', async () => {
        render(
            <>
                <ModuleSymbol name="codex" title="A" set="campus-3d" />
                <ModuleSymbol name="codex" title="B" set="buehne-podest" />
            </>,
        );
        await waitFor(() => expect(screen.getByRole('img', { name: 'A' })).toHaveAttribute('data-set', 'campus-3d'));
        await waitFor(() => expect(screen.getByRole('img', { name: 'B' })).toHaveAttribute('data-set', 'buehne-podest'));
    });

    it('alle 30 Symbole gibt es in Campus, Bühne und Clay, hell und dunkel', async () => {
        const { EDUKSX_ICON_NAMES } = await import('../src');
        for (const set of [await import('../src/generated/campus-2d'), await import('../src/generated/campus-3d'), await import('../src/generated/buehne-flach'), await import('../src/generated/buehne-podest'), await import('../src/generated/clay-2d')]) {
            for (const f of [set.hell, set.dunkel]) {
                expect(Object.keys(f).sort()).toEqual([...EDUKSX_ICON_NAMES].sort());
                for (const svg of Object.values(f)) expect(svg).not.toMatch(/<script|<image|\son\w+=|href="(?!#)|url\((?!#)/i);
            }
        }
    });

    it('folgt dem Stil der Seite, auch im Modulwechsel', async () => {
        render(
            <>
                <ModuleSymbol name="codex" title="Codex" />
                <ModuleSwitcher modules={[{ key: 'glossary', name: 'Glossary', url: 'https://g.example', icon: 'https://g.example/i.svg' }]} showEmpty />
            </>,
        );
        expect(screen.getByRole('img', { name: 'Codex' }).tagName.toLowerCase()).toBe('svg');
        root.setAttribute('data-stil', 'campus');
        await waitFor(() => expect(screen.getByRole('img', { name: 'Codex' })).toHaveAttribute('data-set', 'campus-2d'));
        fireEvent.click(screen.getByRole('button', { name: 'Module' }));
        await waitFor(() => expect(screen.getByRole('link', { name: 'Glossary' }).querySelector('[data-slot="module-symbol"]')).not.toBeNull());
        root.setAttribute('data-kontrast', 'an');
        await waitFor(() => expect(screen.getByRole('img', { name: 'Codex' }).tagName.toLowerCase()).toBe('svg'));
        expect(screen.getByRole('link', { name: 'Glossary' }).querySelector('svg[data-edx="stil"]')).not.toBeNull();
    });
});

describe('Startbild (PublicHero)', () => {
    it.each(['klassisch', 'campus', 'buehne', 'clay', 'glas'] as const)('%s: gleicher Text, ein H1, ohne Befund', async (stil) => {
        const { container } = render(
            <main>
                <PublicHero stil={stil} title="Schule, die" highlight="verbindet." description="Text" actions={<Button>Los</Button>} modules={[{ icon: 'glossary', name: 'Glossary', description: 'Begriffe' }]} />
            </main>,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Schule, die verbindet.' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Los' })).toBeInTheDocument();
        expect((await checkA11y(container)).blocking.map((v) => v.id)).toEqual([]);
    });
});
