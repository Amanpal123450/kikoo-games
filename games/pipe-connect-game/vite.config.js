import { defineConfig } from 'vite';

// The local game package is patched after install; do not reuse stale bundles.
export default defineConfig({ optimizeDeps: { force: true } });
