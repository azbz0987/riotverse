import { SKINS, getTheme } from '@/lib/skins';
import type { SkinEntry, SkinTheme } from '@/types/skin';

// Kept apart from content.ts: it pulls in the full skin list, which only the
// lazily loaded skin slider (and the Skins page) should download.

/** Skin lines shown in the home slider, one representative skin each. */
const SLIDER_THEMES = [91, 171, 18, 39, 161, 152, 113, 92, 12, 120];
const PREFERRED = ['Ahri', 'Akali', 'Kaisa', 'Jinx', 'Yasuo', 'Yone', 'Ezreal', 'Lux', 'LeeSin', 'Thresh', 'Seraphine', 'Evelynn', 'Ekko', 'Diana', 'Xayah', 'Zed', 'Vayne', 'Leona'];

export interface SlideSkin {
  skin: SkinEntry;
  theme: SkinTheme;
}

export const SLIDER_SKINS: SlideSkin[] = (() => {
  const used = new Set<string>();
  const out: SlideSkin[] = [];
  for (const id of SLIDER_THEMES) {
    const theme = getTheme(id);
    if (!theme) continue;
    const inTheme = SKINS.filter((s) => s.themes.includes(id) && !used.has(s.championId));
    const skin = PREFERRED.map((c) => inTheme.find((s) => s.championId === c)).find(Boolean) ?? inTheme[0];
    if (!skin) continue;
    used.add(skin.championId);
    out.push({ skin, theme });
  }
  return out;
})();
