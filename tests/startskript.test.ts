// @ts-expect-error – ohne @types/node
import { execFileSync } from 'node:child_process';
// @ts-expect-error – ohne @types/node
import { readFileSync } from 'node:fs';
import paket from '../package.json';
import { colorSchemeInitScript } from '../src/components/color-scheme-toggle';

describe('Startskript als Datei (#496)', () => {
    it('Datei und colorSchemeInitScript() haben denselben Inhalt', () => {
        expect(paket.exports['./startskript.js']).toBe('./dist/startskript.js');
        execFileSync('node', ['scripts/build-startskript.mjs']);
        expect(readFileSync('dist/startskript.js', 'utf8').trim()).toBe(colorSchemeInitScript());
    });
});
