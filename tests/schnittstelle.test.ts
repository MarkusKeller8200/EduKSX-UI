// @vitest-environment node
// @ts-expect-error – ohne @types/node
import { Buffer } from 'node:buffer';
// @ts-expect-error – ohne @types/node
import { readFileSync } from 'node:fs';
// @ts-expect-error – .mjs ohne Typen
import { exporte, ueberBudget, verstoesse } from '../scripts/schnittstelle.mjs';

/** Öffentliche Schnittstelle (#222): stabile Exporte bleiben, Experimentelles hat einen eigenen Einstieg. */
describe('scripts/schnittstelle.mjs', () => {
    const einstieg = `
        // Kommentar mit export { Nicht } from './x';
        export { Button, type ButtonProps, cn as classNames } from './a';
        export type { Mode } from './b';
        export {
            Dialog,
            DialogTitle,
        } from './c';
    `;

    it('liest Werte, Typen und umbenannte Exporte', () => {
        expect(exporte(einstieg)).toEqual({ Button: 'wert', ButtonProps: 'typ', Dialog: 'wert', DialogTitle: 'wert', Mode: 'typ', classNames: 'wert' });
        expect(exporte('/** leer */\nexport {};')).toEqual({});
        expect(exporte("export { A } from './a'; // export { B } from './b';\nexport {\n    C, // alt\n    D,\n} from './c';")).toEqual({ A: 'wert', C: 'wert', D: 'wert' });
    });

    it('lehnt unbekannte Formen von export ab', () => {
        expect(() => exporte("export * from './a';")).toThrow(/nicht kennt/);
        expect(() => exporte('export const A = 1;')).toThrow(/nicht kennt/);
    });

    it('meldet einen entfernten stabilen Export', () => {
        const release = exporte(einstieg);
        const stabil = exporte(einstieg.replace('Button, ', ''));

        expect(verstoesse({ stabil, release })).toEqual(['Button: stabiler Export des letzten Release fehlt (erst @deprecated, Entfernen im Release danach)']);
        expect(verstoesse({ stabil, release, ausnahmen: { Button: 'ersetzt durch Knopf (#1)' } })).toEqual([]);
        expect(verstoesse({ stabil, release, ausnahmen: { Button: ' ' } })).toHaveLength(1);
    });

    it('meldet einen Wert, der nur noch Typ ist, aber keine neuen Exporte', () => {
        const release = exporte(einstieg);

        expect(verstoesse({ stabil: { ...release, Dialog: 'typ' }, release })).toEqual(['Dialog: war ein Wert und ist nur noch ein Typ']);
        expect(verstoesse({ stabil: { ...release, Neu: 'wert' }, release })).toEqual([]);
    });

    it('meldet eine veraltete Liste und doppelte Namen', () => {
        const stabil = exporte(einstieg);

        expect(verstoesse({ stabil, liste: { ...stabil, Alt: 'wert' } })[0]).toContain('api/stabil.json passt nicht zu src/index.ts');
        expect(verstoesse({ stabil, liste: { ...stabil, Alt: 'wert' } })[0]).toContain('entfernt: Alt');
        expect(verstoesse({ stabil, experimentell: { Button: 'wert' } })).toEqual(['Button: steht im stabilen und im experimentellen Einstieg']);
    });

    it('prüft das Grössenbudget nur für vorhandene Dateien', () => {
        const inhalt = Buffer.from('x'.repeat(5000) + Math.random());

        expect(ueberBudget({ 'a.js': 10 }, () => inhalt)[0]).toMatch(/^a\.js: \d+ Bytes \(gzip\) über dem Budget von 10$/);
        expect(ueberBudget({ 'a.js': 100000 }, () => inhalt)).toEqual([]);
        expect(ueberBudget({ 'a.js': 10 }, () => null)).toEqual([]);
    });

    it('die Liste im Repository entspricht dem stabilen Einstieg', () => {
        const stabil = exporte(readFileSync('src/index.ts', 'utf8'));

        expect(JSON.parse(readFileSync('api/stabil.json', 'utf8'))).toEqual(stabil);
        expect(Object.keys(exporte(readFileSync('src/experimental.ts', 'utf8'))).filter((name: string) => name in stabil)).toEqual([]);
    });
});
