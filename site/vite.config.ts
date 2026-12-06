import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Testseite (#15, #17, #19, #21): eigene Vite-Seite, als statische Seite für GitHub Pages gebaut (dist-site/).
const root = fileURLToPath(new URL('.', import.meta.url));
const repo = fileURLToPath(new URL('..', import.meta.url));


export default defineConfig({
    root,
    base: './',
    plugins: [react(), tailwindcss()],
    server: { fs: { allow: [repo] } },
    build: { outDir: `${repo}dist-site`, emptyOutDir: true, assetsInlineLimit: 0 },
});
