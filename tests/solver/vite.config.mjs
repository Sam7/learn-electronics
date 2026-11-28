import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({ root: resolve('tests/solver'), build: { outDir: resolve('tests/solver/dist'), emptyOutDir: true }, worker: { format: 'es' }, server: { fs: { allow: [resolve('.')] } } });
