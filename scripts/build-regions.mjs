/**
 * Builds src/data/regions.json for the DISCOVER page from Riot's official
 * League of Legends Universe data (ko_KR) — the same data universe.leagueoflegends.com uses.
 *
 * Accuracy rules — nothing is invented:
 *  - region descriptions are the official overview text, unchanged (HTML → paragraphs);
 *  - champions are the ones the Universe lists for that region ("associated champions");
 *  - the official "룬테라 이야기" video module is linked only if the region has one.
 * The only things added here are presentation choices: English display name and accent color.
 *
 * Run after build-champions.mjs:  npm run data:regions
 */
import { readFile, writeFile } from 'node:fs/promises';

const UNIVERSE_API = 'https://universe-meeps.leagueoflegends.com/v1/ko_kr';
const UNIVERSE_SITE = 'https://universe.leagueoflegends.com/ko_KR';

/** The eight regions of STEP 07, in display order, with presentation-only fields. */
const REGIONS = [
  { slug: 'demacia', nameEn: 'Demacia', color: '#D9C894' },
  { slug: 'noxus', nameEn: 'Noxus', color: '#D2443A' },
  { slug: 'ionia', nameEn: 'Ionia', color: '#E88FB5' },
  { slug: 'piltover', nameEn: 'Piltover', color: '#D99A4E' },
  { slug: 'zaun', nameEn: 'Zaun', color: '#52C98C' },
  { slug: 'freljord', nameEn: 'Freljord', color: '#86CDF2' },
  { slug: 'shurima', nameEn: 'Shurima', color: '#F1C35A' },
  { slug: 'shadow-isles', nameEn: 'Shadow Isles', color: '#35D6B8' },
];

/** Universe champion slugs that differ from our Data Dragon ids (lower-cased). */
const SLUG_ALIASES = { renataglasc: 'renata' };

const getJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

/** "<p>a</p><p>b</p>" → ["a", "b"] */
const paragraphs = (html) =>
  html
    .split(/<\/p>/i)
    .map((p) =>
      p
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&')
        .trim(),
    )
    .filter(Boolean);

const champions = JSON.parse(await readFile(new URL('../src/data/champions.json', import.meta.url), 'utf8')).champions;
const ourIds = new Map(champions.map((c) => [c.id.toLowerCase(), c.id]));

const unmatched = [];
const regions = [];

for (const { slug, nameEn, color } of REGIONS) {
  const data = await getJson(`${UNIVERSE_API}/factions/${slug}/index.json`);
  const f = data.faction;

  const championIds = (data['associated-champions'] ?? [])
    .map((c) => {
      const id = ourIds.get(SLUG_ALIASES[c.slug] ?? c.slug);
      if (!id) unmatched.push(`${slug}:${c.slug}`);
      return id;
    })
    .filter(Boolean);

  const storyModule = (data.modules ?? []).find((m) => m.type === 'featured-video' && /youtube\.com|youtu\.be/.test(m.uri ?? ''));

  regions.push({
    id: slug,
    name: f.name,
    nameEn,
    color,
    overview: paragraphs(f.overview?.short ?? ''),
    image: f.image?.uri ?? null,
    video: f.video?.uri ?? null,
    universeUrl: `${UNIVERSE_SITE}/region/${slug}/`,
    story: storyModule
      ? {
          title: storyModule.title,
          description: storyModule.description || null,
          url: storyModule.uri,
          image: storyModule['featured-image']?.uri ?? null,
        }
      : null,
    champions: championIds,
  });
}

if (unmatched.length) {
  throw new Error(`Universe champions not found in champions.json: ${unmatched.join(', ')} — add them to SLUG_ALIASES.`);
}

await writeFile(
  new URL('../src/data/regions.json', import.meta.url),
  JSON.stringify({ source: UNIVERSE_SITE, regions }, null, 2) + '\n',
);

console.log(
  `Wrote ${regions.length} regions: ` + regions.map((r) => `${r.id}(${r.champions.length})`).join(', '),
);
