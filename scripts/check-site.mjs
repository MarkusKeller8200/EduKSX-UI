// Prüft die gebaute Testseite (dist-site/): keine Fremdabrufe von Schriften (M6), alle Seiten und Schriften vorhanden.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath statt .pathname: unter Windows sonst «S:\S:\…» (#82)
const out = fileURLToPath(new URL('../dist-site/', import.meta.url));
const errors = [];
const files = [];
const walk = (dir) => {
    for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        statSync(p).isDirectory() ? walk(p) : files.push(p);
    }
};
walk(out);

const FORBIDDEN = /fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.bunny\.net/;
for (const f of files.filter((f) => /\.(html|css|js)$/.test(f))) {
    if (FORBIDDEN.test(readFileSync(f, 'utf8'))) errors.push(`${f.slice(out.length)}: lädt Schriften von einem fremden Dienst (M6: selbst hosten)`);
}
for (const need of ['index.html', 'fonts/fonts.css', 'fonts/inter-latin-opsz-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2']) {
    if (!existsSync(join(out, need))) errors.push(`${need} fehlt`);
}
// Auch unter /EduKSX-UI/ müssen die statischen Unterseiten ohne SPA-Fallback funktionieren.
for (const page of ['', 'prototypes/eduksx', 'prototypes/glossary', 'prototypes/landingpage', 'gallery']) {
    const path = join(out, 'designlabor/chatgpt', page, 'index.html');
    if (!existsSync(path)) {
        errors.push(page + ' fehlt im Designlabor');
        continue;
    }
    const html = readFileSync(path, 'utf8');
    // Diese statischen Seiten enthalten ihr Layout direkt im HTML (#250).
    const source = join(out, '..', 'designlabor/chatgpt', page, 'index.html');
    if (html !== readFileSync(source, 'utf8')) errors.push(page + ' weicht vom aktuellen Entwurf ab');
    for (const [, ref] of html.matchAll(/["']((?:\.\.\/|[\w-]+\/)[\w./-]+\.(?:svg|css|js|html))(?:#[^"']*)?["']/g)) {
        if (!existsSync(join(path, '..', ref))) errors.push(page + ' → ' + ref + ' fehlt');
    }
}
const cockpit = readFileSync(join(out, 'designlabor/chatgpt/prototypes/cockpit/Registry-Cockpit.html'), 'utf8');
for (const marker of ['id="reference"', 'id="data"', 'id="bundle"', 'Klassisch', 'Campus', 'Trio']) {
    if (!cockpit.includes(marker)) errors.push('Registry-Cockpit unvollständig: ' + marker);
}
const gallery = readFileSync(join(out, 'designlabor/chatgpt/gallery/index.html'), 'utf8');
const sets = JSON.parse(gallery.split('const sets=')[1].split('\nconst labels=')[0]);
if (Object.keys(sets).length !== 30) errors.push('Campus V4: 30 Motive erwartet');
for (const name of Object.keys(sets)) {
    const stem = name === 'EduKSX' ? 'eduksx' : 'eduksx-' + name.toLowerCase();
    for (const mode of ['2d', '3d', '2d-dark', '3d-dark']) {
        const asset = 'designlabor/chatgpt/icons/campus/v4/' + mode + '/' + stem + '-color.svg';
        if (!existsSync(join(out, asset))) errors.push(asset + ' fehlt');
    }
}
// Claude-Microsite (#248): alle sechs Seiten und ihre lokalen Verweise (CSS, Schriften, Skript, Icons, Unterseiten)
for (const page of ['index', 'prototypes/landingpage/index', ...['index', 'module', 'glossary', 'codex', 'prinzipien', 'mitmachen'].map(n => 'microsite/' + n)]) {
    const path = join(out, 'designlabor/claude', page + '.html');
    if (!existsSync(path)) {
        errors.push('Claude-Microsite: ' + page + '.html fehlt');
        continue;
    }
    for (const [, ref] of readFileSync(path, 'utf8').matchAll(/(?:href|src)="([^"#:]+)"/g)) {
        if (!existsSync(join(path, '..', ref))) errors.push('Claude-Microsite: ' + page + '.html → ' + ref + ' fehlt');
    }
}
if (errors.length) {
    console.error(`Testseite fehlerhaft:\n- ${errors.join('\n- ')}`);
    process.exit(1);
}
console.log(`Testseite: ${files.length} Dateien in dist-site/, keine fremden Schriftabrufe.`);
