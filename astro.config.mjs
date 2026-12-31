import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { site } from './src/data/site.ts';

// Real change dates for the sitemap: when a programme's facts were last checked, and when a post was published.
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const lastmod = new Map();
for (const p of JSON.parse(read('./src/data/universities.json'))) {
  const dates = Object.values(p.facts).filter(Boolean).map((f) => f.checked).sort();
  if (dates.length) lastmod.set(`/universities/${p.id}`, dates.at(-1));
}
for (const file of readdirSync(new URL('./src/content/blog/', import.meta.url))) {
  const date = read(`./src/content/blog/${file}`).match(/^date: (\S+)/m)?.[1];
  if (date) lastmod.set(`/blog/${file.replace(/\.md$/, '')}`, date);
}

export default defineConfig({
  site: site.url,
  trailingSlash: 'never',
  // Fetches a page when someone points at or touches its link, so it opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // One real HTML file per page, so every address works when opened directly.
  build: { format: 'file' },
  // Lets only this site's own scripts run. Astro lists each inline script by its fingerprint, in a <meta> tag on every page.
  // vercel.json holds the rest of the policy. An onclick="..." style attribute won't run, so add listeners in a script.
  security: { csp: { scriptDirective: { resources: ["'self'"] }, styleDirective: { resources: ["'self'", "'unsafe-inline'"] } } },
  redirects: { '/pricing': '/services' },
  integrations: [react(), sitemap({ serialize: (item) => ({ ...item, lastmod: lastmod.get(new URL(item.url).pathname) }) })],
});
