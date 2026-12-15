import { defineConfig } from 'vite';
import { resolve } from 'path';
import { build } from 'esbuild';

const picaRuntime = resolve('frontend/src/picacg-runtime.js');

export default defineConfig({
  root: 'frontend',
  plugins: [{
    name: 'picacg-browser',
    resolveId(id) {
      if (id === 'virtual:picacg') return '\0virtual:picacg';
    },
    async load(id) {
      if (id !== '\0virtual:picacg') return;
      const bundle = await build({
        stdin: {
          contents: `import { Endpoints } from '@l2studio/picacomic-api/lib/api.js';
                     export const { signIn, searchComics } = Endpoints;`,
          resolveDir: process.cwd(),
        },
        bundle: true,
        format: 'esm',
        platform: 'browser',
        alias: { crypto: picaRuntime, assert: picaRuntime, got: picaRuntime },
        write: false,
      });
      return bundle.outputFiles[0].text;
    },
  }],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      }
    }
  }
});
