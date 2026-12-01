import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// One self-contained dist/index.html: the shell app receives exactly one file
// and must run it offline.
//
// `--mode standalone` (npm run build:standalone) is the build for the APK and
// GitHub Pages: the game runs on its own small host instead of the studio SDK.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [viteSingleFile()],
  resolve: mode === 'standalone' ? {
    alias: [
      { find: /^\.\/falcon-game$/, replacement: here('./src/standalone/host.ts') },
      { find: /^@falcongames\/game-client-sdk$/, replacement: here('./src/standalone/sdk.ts') },
    ],
  } : undefined,
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 20_000,
  },
}));
