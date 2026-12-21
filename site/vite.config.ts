import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';

// Testseite (#15, #17, #19, #21): eigene Vite-Seite, als statische Seite für GitHub Pages gebaut (dist-site/).
const root = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
const STUFE = process.env.EDUKSX_STUFE ?? 'beta';
const BUILD = (process.env.EDUKSX_UI_COMMIT ?? process.env.GITHUB_SHA ?? '').slice(0, 7);

/** Neue Version (#162): legt version.json neben index.html; die offene App vergleicht sie mit ihrem Stand. */
function versionJson(): Plugin {
    return {
        name: 'eduksx-version-json',
        apply: 'build',
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ version: pkg.version, stage: STUFE, build: BUILD }, null, 2)}\n` });
        },
    };
}


// Nur die Microsite, der Vergleich und ihre öffentlichen Ressourcen (#245).
// Die Verzeichnisstruktur bleibt im Projekt-Unterpfad von GitHub Pages erhalten.
function designlabor(): Plugin {
    const lab = 'designlabor/chatgpt/';
    const pages = [lab + 'prototypes/eduksx/index.html', lab + 'gallery/index.html'];
    const files = new Set([...pages, lab + 'assets/OFL.txt', lab + 'assets/space.css', lab + 'assets/theme.js', lab + 'animations/campus.js']);
    for (const page of pages) {
        const html = readFileSync(repo + page, 'utf8');
        for (const [, ref] of html.matchAll(/["']((?:\.\.\/)+[\w./-]+\.svg)["']/g)) {
            const name = new URL(ref, 'https://local.invalid/' + page).pathname.slice(1);
            if (!name.startsWith(lab) && !name.startsWith('icons/svg/')) throw new Error('Unerwarteter Icon-Pfad: ' + name);
            files.add(name);
        }
    }
    const mime: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' };
    return {
        name: 'eduksx-designlabor',
        generateBundle() {
            for (const fileName of files) {
                this.emitFile({ type: 'asset', fileName, source: readFileSync(repo + fileName) });
            }
        },
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const path = (req.url ?? '').split('?')[0].slice(1);
                const name = path.endsWith('/') ? path + 'index.html' : path;
                if (!files.has(name)) return next();
                res.setHeader('Content-Type', (mime[name.split('.').pop()!] ?? 'text/plain') + '; charset=utf-8');
                res.end(readFileSync(repo + name));
            });
        },
    };
}

export default defineConfig({
    root,
    base: './',
    // Beta-Stempel hinter der Version: Stufe aus EDUKSX_STUFE (Vorgabe «beta», «stabil» = ohne), Build = kurzer Commit
    define: {
        __EDUKSX_STUFE__: JSON.stringify(STUFE),
        __EDUKSX_BUILD__: JSON.stringify(BUILD),
    },
    plugins: [react(), tailwindcss(), versionJson(), designlabor()],
    // Test-UI «Core» (#129): /core/… → Testhost von EduKSX-Core (wie gui-tester/server.mjs)
    server: {
        fs: { allow: [repo] },
        proxy: { '/core/': { target: process.env.EDUKSX_CORE_URL ?? 'http://127.0.0.1:8000', rewrite: (p) => p.replace(/^\/core/, '') } },
    },
    // Zwei Seiten: Testseite (index.html) und Anmeldung für DEV (anmelden.html, gui-tester/server.mjs)
    build: { outDir: `${repo}dist-site`, emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: { index: `${root}index.html`, anmelden: `${root}anmelden.html` } } },
});
