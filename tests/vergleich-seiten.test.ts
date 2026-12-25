import { describe, expect, it } from 'vitest';
// @ts-expect-error – .mjs ohne Typen
import { VERGLEICH_GRUPPEN, vergleichSeiten } from '../gui-tester/lib/vergleich-seiten.mjs';
import registry from '../site/src/registry.ts?raw';
import { ENTRIES } from '../site/src/registry';

/* Welche Seiten der Bildvergleich aufnimmt (#349) */

describe('gui-tester/lib/vergleich-seiten.mjs', () => {
    it('nennt jede Seite der Bausteine, Fachbausteine und Seitenmuster', () => {
        const erwartet = ENTRIES.filter((e) => VERGLEICH_GRUPPEN.includes(e.group)).map((e) => e.id);
        expect(vergleichSeiten(registry)).toEqual(erwartet);
        expect(erwartet).toEqual(expect.arrayContaining(['tabellen', 'ablage', 'termine', 'aufgabeneingang', 'muster-liste']));
    });

    it('lässt Grundlagen und Werkzeuge weg', () => {
        expect(vergleichSeiten(registry)).not.toContain('farben');
        expect(vergleichSeiten(registry)).not.toContain('gui-tester');
    });
});
