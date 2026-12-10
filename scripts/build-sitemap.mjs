/**
 * Writes public/sitemap.xml and public/robots.txt for the current deploy target.
 * Site URL: SITE_URL, else Vercel's production domain, else the GitHub Pages URL.
 * Runs before every build (npm "prebuild").
 */
import { readFileSync, writeFileSync } from 'node:fs';

const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/`;
const site = (process.env.SITE_URL || vercel || 'https://azbz0987.github.io/riotverse/').replace(/\/?$/, '/');

const { champions } = JSON.parse(readFileSync(new URL('../src/data/champions.json', import.meta.url), 'utf8'));
const paths = ['', 'champions', 'skins', 'discover', 'draft-lab', ...champions.map((c) => `champions/${c.id.toLowerCase()}`)];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')}
</urlset>
`;
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml);
writeFileSync(new URL('../public/robots.txt', import.meta.url), `User-agent: *\nAllow: /\n\nSitemap: ${site}sitemap.xml\n`);
console.log(`sitemap: ${paths.length} URLs for ${site}`);
