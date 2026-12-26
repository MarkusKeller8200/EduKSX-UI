import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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


// Öffentliche Vorschauseiten beider Designlabore, ohne Arbeitsdateien (#258).
// Die Verzeichnisstruktur bleibt im Projekt-Unterpfad von GitHub Pages erhalten.
function designlabor(): Plugin {
    const lab = 'designlabor/chatgpt/';
    const cockpit = lab + 'prototypes/cockpit/Registry-Cockpit.html';
    // Nutzung desselben Builds wie für die Offline-Datei, ohne Artefakte im Quellbaum.
    function buildCockpit() {
        const dir = mkdtempSync(join(tmpdir(), 'eduksx-cockpit-'));
        try {
            const target = join(dir, 'Registry-Cockpit.html');
            execFileSync(process.execPath, [repo + lab + 'prototypes/cockpit/build.mjs', target], { cwd: repo });
            return readFileSync(target);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    }
    const claude = 'designlabor/claude/';
    const claudePages = ['index', 'module', 'glossary', 'codex', 'prinzipien', 'mitmachen'].map((n) => claude + 'microsite/' + n + '.html');
    const pages = [
        ...['index', 'prototypes/eduksx/index', 'prototypes/landingpage/index', 'prototypes/glossary/index', 'gallery/index'].map(n => lab + n + '.html'),
        claude + 'index.html', claude + 'prototypes/landingpage/index.html', ...claudePages,
    ];
    const files = new Set([...pages, lab + 'assets/OFL.txt', lab + 'assets/space.css', lab + 'assets/theme.js', lab + 'animations/campus.js']);
    // Claude-Microsite: gemeinsames CSS/JS, Space Grotesk und die selbst gehosteten Schriften am Repo-Pfad (#248)
    for (const f of ['microsite/assets/site.css', 'microsite/assets/site.js', 'assets/space.css', 'assets/OFL.txt']) files.add(claude + f);
    const fonts = 'site/public/fonts/';
    files.add(fonts + 'fonts.css');
    for (const [, woff] of readFileSync(repo + fonts + 'fonts.css', 'utf8').matchAll(/url\(\.\/([\w.-]+\.woff2)\)/g)) files.add(fonts + woff);
    for (const page of pages) {
        const html = readFileSync(repo + page, 'utf8');
        for (const [, ref] of html.matchAll(/["']((?:\.\.\/|[\w-]+\/)[\w./-]+\.svg)["']/g)) {
            const name = new URL(ref, 'https://local.invalid/' + page).pathname.slice(1);
            if (!name.startsWith(lab) && !name.startsWith(claude) && !name.startsWith('icons/svg/')) throw new Error('Unerwarteter Icon-Pfad: ' + name);
            files.add(name);
        }
    }
    const mime: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
    return {
        name: 'eduksx-designlabor',
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: cockpit, source: buildCockpit() });
            for (const fileName of files) {
                this.emitFile({ type: 'asset', fileName, source: readFileSync(repo + fileName) });
            }
        },
        configureServer(server) {
            let preview: Buffer | undefined;
            server.middlewares.use((req, res, next) => {
                const path = (req.url ?? '').split('?')[0].slice(1);
                const name = path.endsWith('/') ? path + 'index.html' : path;
                if (name === cockpit) {
                    res.setHeader('Content-Type', 'text/html; charset=utf-8');
                    preview ??= buildCockpit();
                    res.end(preview);
                    return;
                }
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
