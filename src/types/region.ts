/** One region in src/data/regions.json (built by scripts/build-regions.mjs from the official LoL Universe). */
export interface Region {
  /** Universe slug, e.g. "shadow-isles". */
  id: string;
  /** Official Korean name, e.g. "그림자 군도". */
  name: string;
  /** English display name (presentation only). */
  nameEn: string;
  /** Accent color for the region's mood (presentation only, not lore). */
  color: string;
  /** Official overview text, one string per paragraph. */
  overview: string[];
  /** Official region artwork (1920×887). */
  image: string | null;
  /** Official looping region video (webm). */
  video: string | null;
  /** The region's page on universe.leagueoflegends.com. */
  universeUrl: string;
  /** Official "룬테라 이야기" video, when the region has one. */
  story: { title: string; description: string | null; url: string; image: string | null } | null;
  /** Champions the Universe lists for this region (Data Dragon ids). */
  champions: string[];
}
