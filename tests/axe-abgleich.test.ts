// @vitest-environment node
// @ts-expect-error – .mjs ohne Typen
import { axeAbgleich } from '../gui-tester/lib/axe-abgleich.mjs';
import * as core from '../src/core';
import * as haupt from '../src';

/** axe im echten Browser (#224): neue Funde scheitern, bekannte nicht, erledigte werden gemeldet. */
describe('gui-tester/lib/axe-abgleich.mjs', () => {
    const bekannt = { 'desktop-hell/menue': ['color-contrast'], 'handy-hell/suche': ['color-contrast', 'label'] };

    it('meldet nur Funde, die nicht bekannt sind', () => {
        const funde = { 'desktop-hell/menue': ['color-contrast', 'button-name'], 'desktop-dunkel/dialog': ['aria-required-attr'] };

        expect(axeAbgleich(funde, bekannt).neu).toEqual(['desktop-dunkel/dialog: aria-required-attr', 'desktop-hell/menue: button-name']);
    });

    it('meldet erledigte Einträge nur für geprüfte Seiten', () => {
        const funde = { 'handy-hell/suche': ['label'] };

        expect(axeAbgleich(funde, bekannt).erledigt).toEqual(['desktop-hell/menue: color-contrast', 'handy-hell/suche: color-contrast']);
        expect(axeAbgleich(funde, bekannt, ['handy-hell/suche']).erledigt).toEqual(['handy-hell/suche: color-contrast']);
        expect(axeAbgleich(funde, bekannt, ['handy-hell/suche']).neu).toEqual([]);
    });

    it('der Einstieg core liefert den Client, der Haupteinstieg nur noch den veralteten Namen', () => {
        expect(typeof core.createCoreMailClient).toBe('function');
        expect(haupt.createCoreMailClient).toBe(core.createCoreMailClient);
        expect(Object.keys(core)).toEqual(['createCoreMailClient']);
    });
});
