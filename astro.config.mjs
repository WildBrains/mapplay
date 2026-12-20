import { defineConfig } from 'astro/config';

// Served by GitHub Pages at https://wildbrains.github.io/mapplay/
export default defineConfig({
  site: 'https://wildbrains.github.io',
  base: '/mapplay',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
