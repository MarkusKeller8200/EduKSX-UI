import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    build: {
        lib: { entry: { index: 'src/index.ts', core: 'src/core.ts', experimental: 'src/experimental.ts', lucide: 'src/lucide.ts', inspector: 'src/inspector.tsx', 'languages/en': 'src/languages/en.ts', 'languages/gsw': 'src/languages/gsw.ts' }, formats: ['es'], fileName: (_format, name) => `${name}.js` },
        emptyOutDir: false,
        rollupOptions: { external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react'], output: { comments: { legal: true } } },
    },
    test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.{ts,tsx}'], setupFiles: ['tests/setup.ts'] },
});
