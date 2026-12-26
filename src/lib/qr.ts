/*
 * QR-Code nach ISO/IEC 18004 (Byte-Modus, Fehlerkorrektur M, Version 1–40) ohne Abhängigkeit (KONZEPT-BAUSTEINE §2.81).
 * Er entsteht im Browser: Der Inhalt, z. B. das Geheimnis des zweiten Faktors, geht nie an einen fremden Dienst.
 * Aufbau und Tabellen nach «QR Code generator library» von Project Nayuki (MIT, docs/third-party.json).
 */
/*!
 * QR Code generator library – Copyright (c) Project Nayuki. (MIT License) https://www.nayuki.io/page/qr-code-generator-library
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
 * rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
 * persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and
 * this permission notice shall be included in all copies or substantial portions of the Software. The Software is
 * provided "as is", without warranty of any kind, express or implied, including but not limited to the warranties of
 * merchantability, fitness for a particular purpose and noninfringement. In no event shall the authors or copyright
 * holders be liable for any claim, damages or other liability, whether in an action of contract, tort or otherwise,
 * arising from, out of or in connection with the Software or the use or other dealings in the Software.
 */

/** Stufe M: Korrekturbytes je Block und Anzahl Blöcke, Index = Version */
const KORREKTUR_JE_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
const BLOECKE = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
/** Formatbits der Stufe M */
const STUFE_M = 0;

const MASKEN: Array<(x: number, y: number) => boolean> = [
    (x, y) => (x + y) % 2 === 0,
    (_, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

const bit = (wert: number, i: number) => ((wert >>> i) & 1) !== 0;

/** Module für Daten und Korrektur einer Version, ohne die festen Muster */
function datenModule(version: number): number {
    let n = (16 * version + 128) * version + 64;
    if (version >= 2) {
        const anzahl = Math.floor(version / 7) + 2;
        n -= (25 * anzahl - 10) * anzahl - 55;
        if (version >= 7) n -= 36;
    }
    return n;
}

const datenBytes = (version: number) => Math.floor(datenModule(version) / 8) - KORREKTUR_JE_BLOCK[version] * BLOECKE[version];

/** Produkt im Körper GF(2^8) mit dem Polynom 0x11D */
function mal(x: number, y: number): number {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function teiler(grad: number): number[] {
    const r = new Array<number>(grad).fill(0);
    r[grad - 1] = 1;
    let wurzel = 1;
    for (let i = 0; i < grad; i++) {
        for (let j = 0; j < grad; j++) {
            r[j] = mal(r[j], wurzel);
            if (j + 1 < grad) r[j] ^= r[j + 1];
        }
        wurzel = mal(wurzel, 2);
    }
    return r;
}

function rest(daten: number[], t: number[]): number[] {
    const r = t.map(() => 0);
    for (const b of daten) {
        const f = b ^ (r.shift() as number);
        r.push(0);
        t.forEach((k, i) => (r[i] ^= mal(k, f)));
    }
    return r;
}

/** Daten in Blöcke teilen, Korrektur anhängen, verschränken */
function mitKorrektur(daten: number[], version: number): number[] {
    const anzahl = BLOECKE[version];
    const korrektur = KORREKTUR_JE_BLOCK[version];
    const gesamt = Math.floor(datenModule(version) / 8);
    const kurze = anzahl - (gesamt % anzahl);
    const kurz = Math.floor(gesamt / anzahl) - korrektur;
    const t = teiler(korrektur);
    const bloecke: Array<{ d: number[]; k: number[] }> = [];
    for (let i = 0, ab = 0; i < anzahl; i++) {
        const d = daten.slice(ab, ab + kurz + (i < kurze ? 0 : 1));
        ab += d.length;
        bloecke.push({ d, k: rest(d, t) });
    }
    const aus: number[] = [];
    for (let i = 0; i <= kurz; i++) for (const b of bloecke) if (i < b.d.length) aus.push(b.d[i]);
    for (let i = 0; i < korrektur; i++) for (const b of bloecke) aus.push(b.k[i]);
    return aus;
}

/** Mitten der Ausrichtungsmuster */
function ausrichtung(version: number, groesse: number): number[] {
    if (version === 1) return [];
    const anzahl = Math.floor(version / 7) + 2;
    const schritt = Math.floor((version * 8 + anzahl * 3 + 5) / (anzahl * 4 - 4)) * 2;
    const r = [6];
    for (let p = groesse - 7; r.length < anzahl; p -= schritt) r.splice(1, 0, p);
    return r;
}

/** Strafpunkte einer Maske: je weniger, desto besser lesbar */
function strafe(m: boolean[][]): number {
    const n = m.length;
    let summe = 0;
    let dunkel = 0;
    const SUCHER = ['10111010000', '00001011101'];
    for (const quer of [true, false]) {
        for (let a = 0; a < n; a++) {
            let zeile = '';
            for (let b = 0; b < n; b++) zeile += (quer ? m[a][b] : m[b][a]) ? '1' : '0';
            for (const lauf of zeile.match(/0{5,}|1{5,}/g) ?? []) summe += lauf.length - 2;
            for (const s of SUCHER) for (let i = zeile.indexOf(s); i >= 0; i = zeile.indexOf(s, i + 1)) summe += 40;
        }
    }
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            if (m[y][x]) dunkel++;
            if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) summe += 3;
        }
    }
    return summe + Math.floor(Math.abs((dunkel * 20) / (n * n) - 10)) * 10;
}

/** Matrix des QR-Codes (`true` = dunkel), ohne Ruhezone. Wirft, wenn der Text zu lang ist (über 2331 Bytes). */
export function qrMatrix(text: string): boolean[][] {
    const bytes = [...new TextEncoder().encode(text)];
    let version = 1;
    const laenge = () => (version < 10 ? 8 : 16);
    while (version <= 40 && 4 + laenge() + bytes.length * 8 > datenBytes(version) * 8) version++;
    if (version > 40) throw new RangeError('Text zu lang für einen QR-Code');

    const bits: boolean[] = [];
    const anhaengen = (wert: number, n: number) => {
        for (let i = n - 1; i >= 0; i--) bits.push(bit(wert, i));
    };
    anhaengen(4, 4);
    anhaengen(bytes.length, laenge());
    for (const b of bytes) anhaengen(b, 8);
    const platz = datenBytes(version) * 8;
    anhaengen(0, Math.min(4, platz - bits.length));
    anhaengen(0, (8 - (bits.length % 8)) % 8);
    for (let f = 0xec; bits.length < platz; f ^= 0xec ^ 0x11) anhaengen(f, 8);
    const daten: number[] = [];
    for (let i = 0; i < bits.length; i += 8) daten.push(bits.slice(i, i + 8).reduce((w, b) => (w << 1) | (b ? 1 : 0), 0));

    const n = version * 4 + 17;
    const m = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    const fest = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    const setze = (x: number, y: number, dunkel: boolean) => {
        m[y][x] = dunkel;
        fest[y][x] = true;
    };

    for (let i = 0; i < n; i++) {
        setze(6, i, i % 2 === 0);
        setze(i, 6, i % 2 === 0);
    }
    for (const [mx, my] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                const abstand = Math.max(Math.abs(dx), Math.abs(dy));
                const x = mx + dx;
                const y = my + dy;
                if (x >= 0 && x < n && y >= 0 && y < n) setze(x, y, abstand !== 2 && abstand !== 4);
            }
        }
    }
    const mitten = ausrichtung(version, n);
    const letzte = mitten.length - 1;
    mitten.forEach((x, i) =>
        mitten.forEach((y, j) => {
            if ((i === 0 && j === 0) || (i === 0 && j === letzte) || (i === letzte && j === 0)) return;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setze(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }),
    );
    if (version >= 7) {
        let r = version;
        for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
        const v = (version << 12) | r;
        for (let i = 0; i < 18; i++) {
            const a = n - 11 + (i % 3);
            const b = Math.floor(i / 3);
            setze(a, b, bit(v, i));
            setze(b, a, bit(v, i));
        }
    }
    const format = (maske: number) => {
        const d = (STUFE_M << 3) | maske;
        let r = d;
        for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        const f = ((d << 10) | r) ^ 0x5412;
        for (let i = 0; i <= 5; i++) setze(8, i, bit(f, i));
        setze(8, 7, bit(f, 6));
        setze(8, 8, bit(f, 7));
        setze(7, 8, bit(f, 8));
        for (let i = 9; i < 15; i++) setze(14 - i, 8, bit(f, i));
        for (let i = 0; i < 8; i++) setze(n - 1 - i, 8, bit(f, i));
        for (let i = 8; i < 15; i++) setze(8, n - 15 + i, bit(f, i));
        setze(8, n - 8, true);
    };
    format(0);

    const alle = mitKorrektur(daten, version);
    let i = 0;
    for (let rechts = n - 1; rechts >= 1; rechts -= 2) {
        if (rechts === 6) rechts = 5;
        for (let v = 0; v < n; v++) {
            for (let j = 0; j < 2; j++) {
                const x = rechts - j;
                const y = ((rechts + 1) & 2) === 0 ? n - 1 - v : v;
                if (!fest[y][x] && i < alle.length * 8) {
                    m[y][x] = bit(alle[i >>> 3], 7 - (i & 7));
                    i++;
                }
            }
        }
    }

    const maskieren = (k: number) => {
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fest[y][x] && MASKEN[k](x, y)) m[y][x] = !m[y][x];
    };
    let beste = 0;
    let wenigste = Infinity;
    for (let k = 0; k < 8; k++) {
        maskieren(k);
        format(k);
        const p = strafe(m);
        if (p < wenigste) {
            wenigste = p;
            beste = k;
        }
        maskieren(k);
    }
    maskieren(beste);
    format(beste);
    return m;
}
