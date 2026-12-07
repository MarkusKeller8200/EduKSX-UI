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

export default defineConfig({
    root,
    base: './',
    // Beta-Stempel hinter der Version: Stufe aus EDUKSX_STUFE (Vorgabe «beta», «stabil» = ohne), Build = kurzer Commit
    define: {
        __EDUKSX_STUFE__: JSON.stringify(STUFE),
        __EDUKSX_BUILD__: JSON.stringify(BUILD),
    },
    plugins: [react(), tailwindcss(), versionJson()],
    // Test-UI «Core» (#129): /core/… → Testhost von EduKSX-Core (wie gui-tester/server.mjs)
    server: {
        fs: { allow: [repo] },
        proxy: { '/core/': { target: process.env.EDUKSX_CORE_URL ?? 'http://127.0.0.1:8000', rewrite: (p) => p.replace(/^\/core/, '') } },
    },
    // Zwei Seiten: Testseite (index.html) und Anmeldung für DEV (anmelden.html, gui-tester/server.mjs)
    build: { outDir: `${repo}dist-site`, emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: { index: `${root}index.html`, anmelden: `${root}anmelden.html` } } },
});
