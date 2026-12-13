// Icons MarKusSX-Operation (#208) – PNG aus den SVG-Kacheln (512, 192, 64).
// Aufruf: node icons/markussx/raster.mjs   (braucht Playwright mit Chromium)
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ordner = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const seite = await browser.newPage();
for (const datei of readdirSync(join(ordner, 'svg')).filter((d) => d.endsWith('.svg'))) {
    const svg = readFileSync(join(ordner, 'svg', datei), 'utf8');
    for (const groesse of [512, 192, 64]) {
        await seite.setViewportSize({ width: groesse, height: groesse });
        await seite.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${groesse}" height="${groesse}" `)}</body></html>`);
        const png = await seite.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: groesse, height: groesse } });
        mkdirSync(join(ordner, 'png', String(groesse)), { recursive: true });
        writeFileSync(join(ordner, 'png', String(groesse), datei.replace('.svg', '.png')), png);
    }
}
await browser.close();
