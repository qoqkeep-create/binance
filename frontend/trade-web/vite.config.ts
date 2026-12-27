import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'gzip-static-assets',
      apply: 'build',
      enforce: 'post',
      closeBundle() {
        // Compress the final emitted files after all Vite/Rolldown post-processing
        // (such as dynamic-import preload rewriting) so .gz always matches disk bytes.
        const assetsDir = join(process.cwd(), 'dist', 'assets');
        for (const file of readdirSync(assetsDir)) {
          if (!/\.(js|css)$/.test(file)) continue;
          const full = join(assetsDir, file);
          writeFileSync(full + '.gz', gzipSync(readFileSync(full), { level: 9 }));
        }
      },
    },
  ],
  server: {
    port: 5173,
    host: '0.0.0.0',
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/v1': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/ws': { target: 'ws://127.0.0.1:8000', ws: true },
    },
  },
});
