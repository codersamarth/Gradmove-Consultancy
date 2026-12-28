import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.gradmoveconsultancy.com',
  trailingSlash: 'never',
  // One real HTML file per page, so every address works when opened directly.
  build: { format: 'file', inlineStylesheets: 'always' },
  redirects: { '/pricing': '/services' },
  integrations: [sitemap()],
});
