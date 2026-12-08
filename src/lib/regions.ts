import data from '@/data/runeterra.json';
import { getChampion } from '@/lib/champions';
import type { Champion } from '@/types/champion';
import type { Conflict, QuoteSource, Region, TimelineEra } from '@/types/region';

export const REGIONS = data.regions as Region[];
export const CONFLICTS = data.conflicts as Conflict[];
export const TIMELINE = data.timeline as TimelineEra[];
export const MAP = data.map as { image: string; size: number };
export const SOURCES = data.sources as { universe: string; map: string };

const byId = new Map(REGIONS.map((r) => [r.id, r]));
export const getRegion = (id: string | null | undefined) => (id ? byId.get(id) : undefined);

/** Champions of a region, in the Universe's order. */
export const regionChampions = (region: Region): Champion[] =>
  region.champions.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));

/** Champion id → the region(s) the Universe lists them under. */
const regionsByChampion = new Map<string, Region[]>();
for (const r of REGIONS) {
  for (const id of r.champions) regionsByChampion.set(id, [...(regionsByChampion.get(id) ?? []), r]);
}
export const championRegions = (championId: string) => regionsByChampion.get(championId) ?? [];

/** Every champion that belongs to at least one region on the page, in name order. */
export const REGION_CHAMPIONS: Champion[] = [...regionsByChampion.keys()]
  .map((id) => getChampion(id))
  .filter((c): c is Champion => Boolean(c))
  .sort((a, b) => a.name.localeCompare(b.name, 'ko'));

/** Conflicts and timeline events that involve a region. */
export const conflictsOf = (regionId: string) => CONFLICTS.filter((c) => c.regions.includes(regionId));
export const eventsOf = (regionId: string) =>
  TIMELINE.flatMap((era) => era.events.filter((e) => e.regions.includes(regionId)).map((e) => ({ era, event: e })));

/** Human label for a quote's source, e.g. "공식 유니버스 · 아이오니아" or "챔피언 공식 소개 · 사이온". */
export function sourceLabel(source: QuoteSource): string {
  if (source.type === 'region') return `공식 유니버스 · ${getRegion(source.id)?.name ?? source.id}`;
  return `챔피언 공식 소개 · ${getChampion(source.id)?.name ?? source.id}`;
}

/** Universe API slug for a champion (differs from the Data Dragon id in a few cases). */
const UNIVERSE_SLUG: Record<string, string> = { Renata: 'renataglasc' };
export const universeChampionSlug = (championId: string) => UNIVERSE_SLUG[championId] ?? championId.toLowerCase();
export const UNIVERSE_API = 'https://universe-meeps.leagueoflegends.com/v1/ko_kr';

/** Official region crest (LoL Universe site, universe.leagueoflegends.com/images/*_crest_icon.png), served from public/crests. */
export const crest = (id: string) => `${import.meta.env.BASE_URL}crests/${id}.png`;
/**
 * Horizontal offset (% of the crest box) from the image centre to where the crest's ink actually sits.
 * A few crests are drawn off-centre (the Void's swirl leans left); glows follow the ink, not the box.
 */
export const CREST_INK_DX: Record<string, number> = { void: -8.6, ionia: -5.3, targon: -5.6 };
