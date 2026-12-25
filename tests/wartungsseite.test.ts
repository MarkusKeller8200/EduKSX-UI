import tokensJson from '../tokens/tokens.json';
import kontrastJson from '../tokens/kontrast.json';
import paket from '../package.json';
import { contrastRatio } from '../src/contrast';
import { WARTUNGSSEITE_HTML as html } from '../src/generated/wartungsseite';

// Wartungsseite (#324, KONZEPT-BAUSTEINE §2.78): Die Datei muss ohne Modul, ohne JavaScript und unter strenger CSP laufen.
const doc = new DOMParser().parseFromString(html, 'text/html');
const bloecke = [...html.matchAll(/:root \{ ([^}]*)\}/g)].map(([, css]) => Object.fromEntries([...css.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, n, w]) => [n, w])));
const [hell, dunkel, mehrHell, mehrDunkel] = bloecke;
const ansichten = { hell, dunkel, 'Kontrast hell': { ...hell, ...mehrHell }, 'Kontrast dunkel': { ...dunkel, ...mehrHell, ...mehrDunkel } };

describe('Wartungsseite (#324)', () => {
    it('steht im Paket', () => {
        expect(paket.exports['./wartungsseite.html']).toBe('./dist/wartungsseite.html');
    });

    it('ohne JavaScript und ohne fremde Quellen', () => {
        expect(doc.querySelectorAll('script, link, img, iframe, form, object, [src], [href], [style]')).toHaveLength(0);
        expect(html).not.toMatch(/https?:|url\(|@import|\son\w+=/i);
        expect(html).not.toMatch(/undefined|NaN|\[object/);
    });

    it('lädt jede Minute neu, nicht für Suchmaschinen', () => {
        expect(doc.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content')).toBe('60');
        expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toContain('noindex');
    });

    it('Deutsch zuerst, Englisch ausgezeichnet, ein Haupttitel', () => {
        expect(doc.documentElement.lang).toBe('de-CH');
        expect([...doc.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Im Moment nicht erreichbar']);
        expect(doc.querySelector('section[lang="en"] h2')?.textContent).toBe('Currently unavailable');
        expect(html).not.toContain('ß');
    });

    it('Farben kommen aus den Tokens', () => {
        const c: any = tokensJson.color;
        expect(hell.foreground).toBe(c.foreground.$value);
        expect(dunkel.card).toBe(c.card.$extensions['ch.eduksx'].dark);
        expect(mehrHell.border).toBe(kontrastJson.light.border);
        expect(mehrDunkel.border).toBe(kontrastJson.dark.border);
    });

    it.each(Object.entries(ansichten))('%s: Text mit Kontrast 4,5 : 1', (_name, f) => {
        for (const [text, flaeche] of [['foreground', 'card'], ['muted-foreground', 'card'], ['info', 'info-soft']]) {
            expect(contrastRatio(f[text], f[flaeche]), `${text} auf ${flaeche}`).toBeGreaterThanOrEqual(4.5);
        }
    });
});
