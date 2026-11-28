import {randomUUID} from 'node:crypto';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

const release = randomUUID();

export default defineConfig(({mode}) => ({
    plugins: [react(), {
        name: 'ksuduo-release',
        apply: 'build',
        generateBundle() {
            this.emitFile({type: 'asset', fileName: 'app-release.json', source: JSON.stringify({id: release})});
        },
        transformIndexHtml() {
            return [{tag: 'meta', attrs: {name: 'ksuduo-release', content: release}, injectTo: 'head'}];
        },
    }],
    // Relative assets also work when hosted below /ksuduo/ on GitHub Pages.
    base: './',
    define: {
        IS_DEVELOPMENT: mode !== 'production',
        LOG_LEVEL: mode === 'verbose' ? 2 : 1,
    },
    server: {host: '127.0.0.1', port: 8080},
    build: {sourcemap: true},
}));
