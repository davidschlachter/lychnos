import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import browserslistToEsbuild from 'browserslist-to-esbuild';

export default defineConfig({
    plugins: [react()],
    base: '/app/',
    server: {
        port: 3000,
        strictPort: true,
        proxy: {
            '/api': 'http://localhost:8080',
        },
    },
    build: {
        outDir: 'build',
        target: browserslistToEsbuild(),
    },
    test: {
        environment: 'jsdom',
    },
});
