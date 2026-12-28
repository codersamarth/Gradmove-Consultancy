import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.gradmoveconsultancy.com',
  trailingSlash: 'never',
  // One real HTML file per page, so every address works when opened directly.
  build: { format: 'file' },
  redirects: { '/pricing': '/services' },
  integrations: [react(), sitemap()],
});
