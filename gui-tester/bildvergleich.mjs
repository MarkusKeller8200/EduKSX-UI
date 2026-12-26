// Bildvergleichstests (#144, DS27, TESTSEITE §5d): jede Seite der Bausteine, Fachbausteine und Seitenmuster (#349)
// wird mit einem Referenzbild verglichen – hell, dunkel und Kontrast auf dem Desktop, hell auf dem Handy. Weicht ein Bild ab, endet der Lauf mit
// Fehler; Ist-Bild und Differenzbild liegen unter gui-tester/bildvergleich/ergebnis/.
//
// Ohne neue Abhängigkeit (B1): Playwright ist im GUI-Tester schon da; PNG lesen, schreiben und
// vergleichen erledigt lib/bild.mjs mit node:zlib.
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
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { axeAbgleich } from './lib/axe-abgleich.mjs';
import { pngLesen, pngSchreiben, vergleichen } from './lib/bild.mjs';
import { vergleichSeiten } from './lib/vergleich-seiten.mjs';

const HIER = dirname(fileURLToPath(import.meta.url));
const REPO = join(HIER, '..');
const SITE = join(REPO, 'dist-site');
const REFERENZ = join(HIER, 'bildvergleich', 'referenz');
const ERGEBNIS = join(HIER, 'bildvergleich', 'ergebnis');
const AXE_BEKANNT = join(HIER, 'bildvergleich', 'axe-bekannt.json');

export const VARIANTEN = [
    { id: 'desktop-hell', breite: 1280, hoehe: 800, schema: 'light', kontrast: false },
    { id: 'desktop-dunkel', breite: 1280, hoehe: 800, schema: 'dark', kontrast: false },
    { id: 'desktop-kontrast', breite: 1280, hoehe: 800, schema: 'light', kontrast: true },
    { id: 'handy-hell', breite: 390, hoehe: 844, schema: 'light', kontrast: false },
];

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
    header[data-print="hide"], nav[data-print="hide"], footer[data-print="hide"] { display: none !important; }
    [data-slot="testseite-kopf"], .testseite-fuss { display: none !important; }
    [data-slot="testseite-rahmen"] > [data-slot="sidebar-layout"] > [data-slot="sidebar"] { display: none !important; }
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
    const seiten = vergleichSeiten(registry).filter((s) => !nur.length || nur.includes(s));
    await rm(ERGEBNIS, { recursive: true, force: true });

    // Browser zuerst: Fehlt er, endet der Lauf mit der Meldung, statt mit offenem Server stehen zu bleiben
    const browser = await chromium.launch(process.env.EDUKSX_CHROMIUM ? { executablePath: process.env.EDUKSX_CHROMIUM } : {});
    const s = await server();
    const basis = `http://127.0.0.1:${s.address().port}/index.html`;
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
                // Tabellen, die Daten erst holen (#389), fertig laden lassen, sonst hinge das Bild vom Zeitpunkt ab
                await seite.waitForFunction(() => !document.querySelector('[data-slot="data-table"] [aria-busy="true"]'));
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
                fehler.push(`${v.id}/${id}: ${r.anders} Pixel anders (${(r.anteil * 100).toFixed(3)} %), davon ${r.flaeche} mit anderer Flächenfarbe`);
                console.log(`ANDERS ${v.id}/${id}: ${r.anders} Pixel, ${r.flaeche} Fläche`);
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
