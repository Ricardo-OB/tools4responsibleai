import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { htmlPagesPlugin } from './build/html-pages-plugin.ts';
import { toolsDataPlugin } from './build/tools-data-plugin.ts';

export default defineConfig({
  // Relative asset URLs: the site works under any sub-path (GitHub Pages
  // project site, custom domain or a local preview).
  base: './',
  // Multi-page site: unknown paths get the 404 page instead of index.html.
  appType: 'mpa',
  plugins: [toolsDataPlugin(), htmlPagesPlugin()],
  build: {
    target: 'es2022',
    rollupOptions: {
      // English pages at the root, Spanish pages in es/ (built from the same HTML).
      input: {
        home: resolve('index.html'),
        tools: resolve('all-tools.html'),
        about: resolve('about.html'),
        'es-home': resolve('es/index.html'),
        'es-tools': resolve('es/all-tools.html'),
        'es-about': resolve('es/about.html'),
      },
      output: {
        // The dataset changes independently of the code: keep it in its own,
        // separately cached file.
        manualChunks(id) {
          return id.includes('virtual:tools-data') ? 'tools-data' : undefined;
        },
      },
    },
  },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
