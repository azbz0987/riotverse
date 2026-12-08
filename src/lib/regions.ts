import data from '@/data/regions.json';
import { getChampion } from '@/lib/champions';
import type { Champion } from '@/types/champion';
import type { Region } from '@/types/region';

export const REGIONS = data.regions as Region[];
export const UNIVERSE_SOURCE: string = data.source;

const byId = new Map(REGIONS.map((r) => [r.id, r]));
export const getRegion = (id: string | null | undefined) => (id ? byId.get(id) : undefined);

/** Champions of a region, in the Universe's order, as full champion entries. */
export const regionChampions = (region: Region): Champion[] =>
  region.champions.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));

/** Number of distinct champions across the regions shown on the page. */
export const TOTAL_REGION_CHAMPIONS = new Set(REGIONS.flatMap((r) => r.champions)).size;
