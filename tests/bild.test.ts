// @vitest-environment node
import { describe, expect, it } from 'vitest';
// @ts-expect-error – ohne @types/node
import { Buffer } from 'node:buffer';
// @ts-expect-error – .mjs ohne Typen
import { FLAECHE_PIXEL, pngLesen, pngSchreiben, vergleichen } from '../gui-tester/lib/bild.mjs';

/* Bildvergleich (#144, #289): Farbänderungen auf Flächen melden, Kantenglättung nicht. */

type Farbe = [number, number, number];
const WEISS: Farbe = [255, 255, 255];
const ORANGE_ALT: Farbe = [0xd9, 0x74, 0x00];
const ORANGE_NEU: Farbe = [0xff, 0x8a, 0x00];

/** Weisses Bild, 200 × 200; `farbe` darf je Pixel eine andere Farbe nennen */
function bild(farbe: (x: number, y: number) => Farbe | undefined, breite = 200, hoehe = 200) {
    const daten = Buffer.alloc(breite * hoehe * 4, 255);
    for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) daten.set(farbe(x, y) ?? WEISS, (y * breite + x) * 4);
    return { breite, hoehe, daten };
}
const knopf = (farbe: Farbe) => bild((x, y) => (x >= 20 && x < 60 && y >= 20 && y < 40 ? farbe : undefined));

describe('gui-tester/lib/bild.mjs', () => {
    it('liest, was es geschrieben hat', () => {
        const a = knopf(ORANGE_NEU);
        const b = pngLesen(pngSchreiben(a));
        expect([b.breite, b.hoehe]).toEqual([200, 200]);
        expect(b.daten.equals(a.daten)).toBe(true);
    });

    it('meldet #D97400 statt #FF8A00 auf einem Knopf, obwohl kein Kanal um mehr als 40 abweicht', () => {
        const r = vergleichen(knopf(ORANGE_ALT), knopf(ORANGE_NEU));
        expect(r.gleich).toBe(false);
        // 40 × 20 ohne den Rand von einem Pixel
        expect(r.flaeche).toBe(38 * 18);
        expect(r.diff).not.toBeNull();
    });

    it('meldet auch eine kleine Änderung der Seitenfläche', () => {
        expect(vergleichen(bild(() => [255, 255, 255]), bild(() => [250, 250, 250])).gleich).toBe(false);
    });

    it('bleibt ohne Änderung und bei Rundung um höchstens 3 ruhig', () => {
        expect(vergleichen(knopf(ORANGE_NEU), knopf(ORANGE_NEU))).toMatchObject({ gleich: true, anders: 0, flaeche: 0, diff: null });
        expect(vergleichen(bild(() => [250, 250, 250]), bild(() => [253, 253, 253])).gleich).toBe(true);
    });

    it('überspringt Kantenglättung: schwache Abweichungen neben anderen Farben zählen nicht', () => {
        const linien = (grau: number) => bild((x) => (x % 4 === 0 ? [grau, grau, grau] : undefined));
        expect(vergleichen(linien(120), linien(150))).toMatchObject({ gleich: true, flaeche: 0 });
    });

    it('erlaubt wenige abweichende Pixel, aber nicht mehr', () => {
        const fleck = (seite: number) => bild((x, y) => (x >= 10 && x < 10 + seite && y >= 10 && y < 10 + seite ? [235, 235, 235] : undefined));
        const innen = Math.sqrt(FLAECHE_PIXEL);
        expect(vergleichen(bild(() => undefined), fleck(innen + 2))).toMatchObject({ gleich: true, flaeche: FLAECHE_PIXEL });
        expect(vergleichen(bild(() => undefined), fleck(innen + 3)).gleich).toBe(false);
    });

    it('meldet eine andere Grösse immer und starke Abweichungen wie bisher', () => {
        expect(vergleichen(bild(() => undefined), bild(() => undefined, 200, 201)).gleich).toBe(false);
        const punkte = (n: number) => bild((x, y) => (y === 100 && x % 2 === 0 && x < n * 2 ? [0, 0, 0] : undefined));
        expect(vergleichen(bild(() => undefined), punkte(4)).gleich).toBe(true);
        expect(vergleichen(bild(() => undefined), punkte(5)).gleich).toBe(false);
    });
});
