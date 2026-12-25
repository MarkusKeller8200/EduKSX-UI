// PNG lesen, schreiben und vergleichen für den Bildvergleich (#144, #289, TESTSEITE §5d), nur mit node:zlib (B1).
import { deflateSync, inflateSync } from 'node:zlib';

/** Ein Pixel gilt als anders, wenn ein Farbkanal um mehr als SCHWELLE abweicht (Kantenglättung bleibt ruhig). */
export const SCHWELLE = 40;
/** Erlaubter Anteil abweichender Pixel je Bild (0,01 %), sonst scheitert der Vergleich. */
export const ANTEIL = 0.0001;
/**
 * Flächen (#289): Dort gibt es keine Kantenglättung, darum gilt eine viel tiefere Schwelle. Zur Fläche gehört ein Pixel,
 * wenn es in beiden Bildern mit seinen acht Nachbarn übereinstimmt; ein Verlauf mit Stufen von 1 zählt auch.
 */
export const FLAECHE_SCHWELLE = 3;
/** Erlaubte Zahl abweichender Flächen-Pixel je Bild. Ein Anteil würde kleine Knöpfe auf langen Seiten übersehen. */
export const FLAECHE_PIXEL = 16;

// ---------- PNG (8 bit, RGB oder RGBA, ohne Interlace – so schreibt Chromium) ----------

const SIGNATUR = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC_TABELLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc32 = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = CRC_TABELLE[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
};

/** PNG lesen → { breite, hoehe, daten (RGBA) } */
export function pngLesen(buf) {
    if (!buf.subarray(0, 8).equals(SIGNATUR)) throw new Error('keine PNG-Datei');
    let pos = 8;
    let breite = 0;
    let hoehe = 0;
    let typ = 0;
    const idat = [];
    while (pos < buf.length) {
        const laenge = buf.readUInt32BE(pos);
        const art = buf.toString('ascii', pos + 4, pos + 8);
        const inhalt = buf.subarray(pos + 8, pos + 8 + laenge);
        if (art === 'IHDR') {
            breite = inhalt.readUInt32BE(0);
            hoehe = inhalt.readUInt32BE(4);
            typ = inhalt[9];
            if (inhalt[8] !== 8 || (typ !== 2 && typ !== 6) || inhalt[12] !== 0) throw new Error('PNG-Format nicht unterstützt');
        } else if (art === 'IDAT') idat.push(inhalt);
        else if (art === 'IEND') break;
        pos += 12 + laenge;
    }
    const kanaele = typ === 6 ? 4 : 3;
    const roh = inflateSync(Buffer.concat(idat));
    const zeile = breite * kanaele;
    const daten = Buffer.alloc(breite * hoehe * 4);
    let vorher = Buffer.alloc(zeile);
    for (let y = 0; y < hoehe; y++) {
        const filter = roh[y * (zeile + 1)];
        const z = Buffer.from(roh.subarray(y * (zeile + 1) + 1, (y + 1) * (zeile + 1)));
        for (let i = 0; i < zeile; i++) {
            const a = i >= kanaele ? z[i - kanaele] : 0;
            const b = vorher[i];
            const c = i >= kanaele ? vorher[i - kanaele] : 0;
            let w = 0;
            if (filter === 1) w = a;
            else if (filter === 2) w = b;
            else if (filter === 3) w = (a + b) >> 1;
            else if (filter === 4) {
                const p = a + b - c;
                const pa = Math.abs(p - a);
                const pb = Math.abs(p - b);
                const pc = Math.abs(p - c);
                w = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            }
            z[i] = (z[i] + w) & 0xff;
        }
        for (let x = 0; x < breite; x++) {
            const o = (y * breite + x) * 4;
            daten[o] = z[x * kanaele];
            daten[o + 1] = z[x * kanaele + 1];
            daten[o + 2] = z[x * kanaele + 2];
            daten[o + 3] = kanaele === 4 ? z[x * kanaele + 3] : 255;
        }
        vorher = z;
    }
    return { breite, hoehe, daten };
}

/** RGBA → PNG */
export function pngSchreiben({ breite, hoehe, daten }) {
    const roh = Buffer.alloc(hoehe * (breite * 4 + 1));
    for (let y = 0; y < hoehe; y++) daten.copy(roh, y * (breite * 4 + 1) + 1, y * breite * 4, (y + 1) * breite * 4);
    const teil = (art, inhalt) => {
        const l = Buffer.alloc(4);
        l.writeUInt32BE(inhalt.length);
        const ai = Buffer.concat([Buffer.from(art, 'ascii'), inhalt]);
        const c = Buffer.alloc(4);
        c.writeUInt32BE(crc32(ai));
        return Buffer.concat([l, ai, c]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(breite, 0);
    ihdr.writeUInt32BE(hoehe, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    return Buffer.concat([SIGNATUR, teil('IHDR', ihdr), teil('IDAT', deflateSync(roh)), teil('IEND', Buffer.alloc(0))]);
}

/** Pixel und seine acht Nachbarn gleich (± 1 je Kanal); am Bildrand nie */
function istFlaeche({ breite, hoehe, daten }, x, y) {
    if (x < 1 || y < 1 || x >= breite - 1 || y >= hoehe - 1) return false;
    const m = (y * breite + x) * 4;
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const n = m + (dy * breite + dx) * 4;
            for (let k = 0; k < 3; k++) if (Math.abs(daten[n + k] - daten[m + k]) > 1) return false;
        }
    }
    return true;
}

/** Zwei Bilder vergleichen → { gleich, anders (Pixel), anteil, flaeche (Pixel mit anderer Flächenfarbe), diff (RGBA-Bild oder null) } */
export function vergleichen(a, b) {
    const breite = Math.max(a.breite, b.breite);
    const hoehe = Math.max(a.hoehe, b.hoehe);
    const diff = Buffer.alloc(breite * hoehe * 4);
    let stark = 0;
    let anders = 0;
    let flaeche = 0;
    for (let y = 0; y < hoehe; y++) {
        for (let x = 0; x < breite; x++) {
            const o = (y * breite + x) * 4;
            const inA = x < a.breite && y < a.hoehe;
            const inB = x < b.breite && y < b.hoehe;
            const oa = (y * a.breite + x) * 4;
            const ob = (y * b.breite + x) * 4;
            // Grösste Abweichung eines Farbkanals; ausserhalb eines der Bilder immer anders
            let abstand = 255;
            if (inA && inB) {
                abstand = Math.max(Math.abs(a.daten[oa] - b.daten[ob]), Math.abs(a.daten[oa + 1] - b.daten[ob + 1]), Math.abs(a.daten[oa + 2] - b.daten[ob + 2]));
            }
            const istStark = abstand > SCHWELLE;
            const andereFlaeche = abstand > FLAECHE_SCHWELLE && inA && inB && istFlaeche(a, x, y) && istFlaeche(b, x, y);
            if (istStark) stark++;
            if (andereFlaeche) flaeche++;
            if (istStark || andereFlaeche) {
                anders++;
                diff.set([220, 0, 40, 255], o);
            } else {
                // unverändert: blasses Graubild der Referenz
                const g = inA ? Math.round(0.3 * a.daten[oa] + 0.59 * a.daten[oa + 1] + 0.11 * a.daten[oa + 2]) : 255;
                const h = 200 + Math.round(g * 0.2);
                diff.set([h, h, h, 255], o);
            }
        }
    }
    const anteil = anders / (breite * hoehe);
    const gleich = a.breite === b.breite && a.hoehe === b.hoehe && stark / (breite * hoehe) <= ANTEIL && flaeche <= FLAECHE_PIXEL;
    return { gleich, anders, anteil, flaeche, diff: gleich ? null : { breite, hoehe, daten: diff } };
}
