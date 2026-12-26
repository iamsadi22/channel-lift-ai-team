// Builds the prototype with the Channel Lift repo's own Vite, Tailwind and React, and imports
// packages/ui straight from its source, so the prototype looks exactly like the product.
// The repo must sit next to this folder (../channel-lift); nothing in it is changed.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../channel-lift');
const repoRequire = createRequire(path.join(repo, 'package.json'));
const tailwind = repoRequire('tailwindcss');
const autoprefixer = repoRequire('autoprefixer');
const mod = (name) => path.dirname(repoRequire.resolve(`${name}/package.json`));

export default {
  base: './',
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: '@channel-lift/ui', replacement: path.join(repo, 'packages/ui/src/index.ts') },
      // Source, not dist: dist is CommonJS, which the dev server can't serve to the browser.
      { find: '@channel-lift/contracts', replacement: path.join(repo, 'packages/contracts/src/index.ts') },
      { find: /^react$/, replacement: mod('react') },
      { find: /^react\/(.*)$/, replacement: `${mod('react')}/$1` },
      { find: /^react-dom$/, replacement: mod('react-dom') },
      { find: /^react-dom\/(.*)$/, replacement: `${mod('react-dom')}/$1` },
    ],
    dedupe: ['react', 'react-dom'],
    // contracts/src also holds compiled CommonJS .js next to each .ts; take the .ts.
    extensions: ['.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'],
  },
  css: { postcss: { plugins: [tailwind(path.join(here, 'tailwind.config.cjs')), autoprefixer()] } },
  server: { port: 8766, host: '127.0.0.1', fs: { allow: [here, repo] } },
};
