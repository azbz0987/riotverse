/**
 * Types for src/data/runeterra.json (built by scripts/build-runeterra.mjs from official Riot sources).
 * Every Quote was checked word for word against its official source when the data was built.
 */

/** Where a quote comes from: a region's official Universe text, or a champion's official lore. */
export interface QuoteSource {
  type: 'region' | 'champion';
  id: string;
}

export interface Quote {
  text: string;
  source: QuoteSource;
}

export interface Region {
  /** e.g. "shadow-isles", "targon", "void". */
  id: string;
  /** Official Korean name. */
  name: string;
  /** English display name (presentation only). */
  nameEn: string;
  /** Accent color for the region's mood (presentation only). */
  color: string;
  /** Pin position in pixels on the 2048×2048 official map texture. */
  map: { x: number; y: number };
  /** Official overview, one string per paragraph. */
  overview: string[];
  image: string | null;
  /** Official looping region video (webm). */
  video: string | null;
  universeUrl: string;
  /** Official story / developer videos (YouTube). */
  videos: { title: string; description: string | null; url: string; image: string | null }[];
  /** Official image-gallery records; title / description only when published in Korean. */
  gallery: { title: string | null; description: string | null; image: string }[];
  /** Groups named in the official text, each with its supporting quote. */
  factions: { name: string; quote: Quote }[];
  /** Champions the Universe lists for this region (Data Dragon ids). */
  champions: string[];
}

export type ConflictKind = 'war' | 'divide' | 'internal' | 'curse';

export interface Conflict {
  id: string;
  title: string;
  titleEn: string;
  kind: ConflictKind;
  regions: string[];
  champions: string[];
  quotes: Quote[];
}

export interface TimelineEvent {
  id: string;
  title: string;
  regions: string[];
  champions: string[];
  quotes: Quote[];
}

export interface TimelineEra {
  era: string;
  eraEn: string;
  /** false: the sources give no order between this era's events. */
  ordered: boolean;
  note: string | null;
  events: TimelineEvent[];
}
