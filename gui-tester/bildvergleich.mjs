// Bildvergleichstests (#144, DS27, TESTSEITE §5d): jede Baustein-Seite der Testseite wird mit einem Referenzbild
// verglichen – hell, dunkel und Kontrast auf dem Desktop, hell auf dem Handy. Weicht ein Bild ab, endet der Lauf mit
// Fehler; Ist-Bild und Differenzbild liegen unter gui-tester/bildvergleich/ergebnis/.
//
// Ohne neue Abhängigkeit (B1): Playwright ist im GUI-Tester schon da; PNG lesen und schreiben erledigt node:zlib.
//
//   node bildvergleich.mjs                    vergleichen (dist-site/ muss gebaut sein: npm run site:build)
//   node bildvergleich.mjs --aktualisieren    Referenzbilder bewusst neu schreiben (Änderung im PR sichtbar)
//   node bildvergleich.mjs --seite tabellen   nur eine Seite (mehrfach möglich)
//   node bildvergleich.mjs --axe-bekannt      bekannte axe-Funde neu festhalten (bildvergleich/axe-bekannt.json)
//
// Im selben Lauf prüft axe-core jede Seite im echten Browser (#224): Kontrast, Fokus und Namen lassen sich nur dort
// verlässlich messen, jsdom (tests/a11y.ts) kennt weder Layout noch Farben. Funde der Stufen «serious» und «critical»
// lassen den Lauf scheitern, ausser sie stehen in bildvergleich/axe-bekannt.json (Altlasten, je Variante und Seite die
// Regel-IDs). Die Liste soll nur schrumpfen: Ein Eintrag, der nicht mehr auftritt, wird als Hinweis gemeldet.
//
// Referenz ist die Umgebung der CI (Linux, Chromium aus Playwright). Auf Windows weichen Schriften leicht ab; dort
// den Workflow «bildvergleich» mit «aktualisieren» starten (bildvergleich.ps1).
import { createServer } from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { axeAbgleich } from './lib/axe-abgleich.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const REPO = join(HIER, '..');
const SITE = join(REPO, 'dist-site');
const REFERENZ = join(HIER, 'bildvergleich', 'referenz');
const ERGEBNIS = join(HIER, 'bildvergleich', 'ergebnis');
const AXE_BEKANNT = join(HIER, 'bildvergleich', 'axe-bekannt.json');

/** Ein Pixel gilt als anders, wenn ein Farbkanal um mehr als SCHWELLE abweicht (Kantenglättung bleibt ruhig). */
export const SCHWELLE = 40;
/** Erlaubter Anteil abweichender Pixel je Bild (0,01 %), sonst scheitert der Vergleich. */
export const ANTEIL = 0.0001;

export const VARIANTEN = [
    { id: 'desktop-hell', breite: 1280, hoehe: 800, schema: 'light', kontrast: false },
    { id: 'desktop-dunkel', breite: 1280, hoehe: 800, schema: 'dark', kontrast: false },
    { id: 'desktop-kontrast', breite: 1280, hoehe: 800, schema: 'light', kontrast: true },
    { id: 'handy-hell', breite: 390, hoehe: 844, schema: 'light', kontrast: false },
];

/** Baustein-Seiten aus dem Inhaltsverzeichnis der Testseite (site/src/registry.ts). */
export function bausteinSeiten(registry) {
    return [...registry.matchAll(/\{ id: '([a-z0-9-]+)', title: '[^']*', group: 'Bausteine'/g)].map((m) => m[1]);
}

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

/** Zwei Bilder vergleichen → { gleich, anders (Pixel), anteil, diff (RGBA-Bild oder null) } */
export function vergleichen(a, b) {
    const breite = Math.max(a.breite, b.breite);
    const hoehe = Math.max(a.hoehe, b.hoehe);
    const diff = Buffer.alloc(breite * hoehe * 4);
    let anders = 0;
    for (let y = 0; y < hoehe; y++) {
        for (let x = 0; x < breite; x++) {
            const o = (y * breite + x) * 4;
            const inA = x < a.breite && y < a.hoehe;
            const inB = x < b.breite && y < b.hoehe;
            const oa = (y * a.breite + x) * 4;
            const ob = (y * b.breite + x) * 4;
            let abw = !(inA && inB);
            if (!abw) for (let k = 0; k < 3 && !abw; k++) abw = Math.abs(a.daten[oa + k] - b.daten[ob + k]) > SCHWELLE;
            if (abw) {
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
    const gleich = a.breite === b.breite && a.hoehe === b.hoehe && anteil <= ANTEIL;
    return { gleich, anders, anteil, diff: gleich ? null : { breite, hoehe, daten: diff } };
}

// ---------- Lauf ----------

const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon' };

function server() {
    return new Promise((auf) => {
        const s = createServer(async (req, res) => {
            const pfad = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
            const datei = join(SITE, pfad || 'index.html');
            if (!datei.startsWith(SITE) || !existsSync(datei)) {
                res.writeHead(404).end();
                return;
            }
            try {
                res.writeHead(200, { 'content-type': TYPEN[extname(datei)] ?? 'application/octet-stream' }).end(await readFile(datei));
            } catch {
                res.writeHead(404).end();
            }
        });
        s.listen(0, '127.0.0.1', () => auf(s));
    });
}

const RUHIG = `
    *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
    header[data-print="hide"], aside[data-print="hide"], nav[data-print="hide"], footer[data-print="hide"] { display: none !important; }
    [data-slot="testseite-kopf"], .testseite-fuss { display: none !important; }
    [data-slot="testseite-raster"] { display: block !important; }
`;

async function main() {
    const args = process.argv.slice(2);
    const aktualisieren = args.includes('--aktualisieren');
    const nur = args.flatMap((a, i) => (a === '--seite' ? [args[i + 1]] : []));
    const axeSchreiben = args.includes('--axe-bekannt');
    const axeQuelle = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
    const axeFunde = {};
    const axeGeprueft = [];
    if (!existsSync(join(SITE, 'index.html'))) throw new Error('dist-site/ fehlt – zuerst «npm run site:build» im Repo ausführen.');
    const registry = await readFile(join(REPO, 'site', 'src', 'registry.ts'), 'utf8');
    const seiten = bausteinSeiten(registry).filter((s) => !nur.length || nur.includes(s));
    await rm(ERGEBNIS, { recursive: true, force: true });

    const s = await server();
    const basis = `http://127.0.0.1:${s.address().port}/index.html`;
    const browser = await chromium.launch(process.env.EDUKSX_CHROMIUM ? { executablePath: process.env.EDUKSX_CHROMIUM } : {});
    const fehler = [];
    let neu = 0;
    let gleich = 0;
    try {
        for (const v of VARIANTEN) {
            const kontext = await browser.newContext({ viewport: { width: v.breite, height: v.hoehe }, deviceScaleFactor: 1, colorScheme: v.schema, reducedMotion: 'reduce', locale: 'de-CH', timezoneId: 'Europe/Zurich' });
            await kontext.addInitScript(({ schema, kontrast }) => {
                localStorage.setItem('eduksx:farbschema', schema);
                localStorage.setItem('eduksx:bewegung', 'aus');
                if (kontrast) localStorage.setItem('eduksx:kontrast', 'an');
            }, v);
            const seite = await kontext.newPage();
            await seite.clock.setFixedTime(new Date('2026-12-07T10:00:00+01:00'));
            for (const id of seiten) {
                await seite.goto(`${basis}#/${id}`, { waitUntil: 'networkidle' });
                await seite.addStyleTag({ content: RUHIG });
                await seite.evaluate(() => document.fonts.ready);
                await seite.waitForTimeout(150);
                // Nur der Bereich «Beispiele» (Baustein-Seiten nach der Vorlage), sonst der ganze Inhalt
                const bereich = seite.locator('[data-slot="baustein-beispiele"]');
                const ziel = (await bereich.count()) ? bereich.first() : seite.locator('main');
                const bild = await ziel.screenshot({ animations: 'disabled', caret: 'hide' });
                // axe-core im echten Browser (#224), nach dem Bild, damit das Skript das Bild nicht verändert
                // Der Wechsel über den Hash lädt die Seite nicht neu: axe nur einfügen, wenn es fehlt
                if (!(await seite.evaluate(() => 'axe' in window))) await seite.addScriptTag({ content: axeQuelle });
                const regeln = await seite.evaluate(async () => {
                    // eslint-disable-next-line no-undef
                    const ergebnis = await axe.run(document, { resultTypes: ['violations'] });
                    return ergebnis.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
                });
                axeGeprueft.push(`${v.id}/${id}`);
                if (regeln.length) axeFunde[`${v.id}/${id}`] = [...new Set(regeln)].sort();
                const ref = join(REFERENZ, v.id, `${id}.png`);
                if (aktualisieren || !existsSync(ref)) {
                    await mkdir(dirname(ref), { recursive: true });
                    const alt = existsSync(ref) ? await readFile(ref) : null;
                    if (!alt || !vergleichen(pngLesen(alt), pngLesen(bild)).gleich) {
                        await writeFile(ref, bild);
                        neu++;
                        console.log(`neu   ${v.id}/${id}`);
                    } else gleich++;
                    if (!aktualisieren) fehler.push(`${v.id}/${id}: Referenzbild fehlte (jetzt angelegt – prüfen und einchecken)`);
                    continue;
                }
                const r = vergleichen(pngLesen(await readFile(ref)), pngLesen(bild));
                if (r.gleich) {
                    gleich++;
                    continue;
                }
                const ordner = join(ERGEBNIS, v.id);
                await mkdir(ordner, { recursive: true });
                await writeFile(join(ordner, `${id}-ist.png`), bild);
                await writeFile(join(ordner, `${id}-referenz.png`), await readFile(ref));
                await writeFile(join(ordner, `${id}-diff.png`), pngSchreiben(r.diff));
                fehler.push(`${v.id}/${id}: ${r.anders} Pixel anders (${(r.anteil * 100).toFixed(3)} %)`);
                console.log(`ANDERS ${v.id}/${id}: ${r.anders} Pixel`);
            }
            await kontext.close();
        }
    } finally {
        await browser.close();
        s.close();
    }
    console.log(`\n${seiten.length} Seiten × ${VARIANTEN.length} Varianten: ${gleich} gleich, ${neu} neu geschrieben, ${fehler.length} Abweichungen.`);
    if (axeSchreiben) {
        const sortiert = Object.fromEntries(Object.entries(axeFunde).sort(([a], [b]) => (a < b ? -1 : 1)));
        await writeFile(AXE_BEKANNT, JSON.stringify(sortiert, null, 2) + '\n');
        console.log(`axe: ${Object.keys(sortiert).length} Seiten mit bekannten Funden festgehalten.`);
    } else {
        const bekannt = existsSync(AXE_BEKANNT) ? JSON.parse(await readFile(AXE_BEKANNT, 'utf8')) : {};
        const abgleich = axeAbgleich(axeFunde, bekannt, axeGeprueft);
        console.log(`axe: ${axeGeprueft.length} Prüfungen im Browser, ${abgleich.neu.length} neue Funde, ${abgleich.erledigt.length} erledigte Einträge.`);
        if (abgleich.neu.length) {
            console.log(`\nNeue axe-Funde (serious oder critical):\n- ${abgleich.neu.join('\n- ')}`);
            // Beim Aktualisieren der Referenzbilder nur melden: sonst würden die Bilder nicht eingecheckt
            if (!aktualisieren) process.exitCode = 1;
        }
        if (abgleich.erledigt.length) {
            // Hinweis, kein Fehler: der Stand der Liste soll den Lauf nicht von der Umgebung abhängig machen
            console.log(`\nNicht mehr vorhanden, aus bildvergleich/axe-bekannt.json entfernen (--axe-bekannt):\n- ${abgleich.erledigt.join('\n- ')}`);
        }
    }
    if (fehler.length) {
        console.log(`\nAbweichungen (Bilder unter gui-tester/bildvergleich/ergebnis/):\n- ${fehler.join('\n- ')}`);
        console.log('\nGewollte Änderung? Referenz bewusst aktualisieren: Workflow «bildvergleich» mit «aktualisieren» (bildvergleich.ps1).');
        process.exitCode = 1;
    }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
    main().catch((e) => {
        console.error(e.message ?? e);
        process.exitCode = 2;
    });
}
