import { CHAMPIONS, getChampion } from '@/lib/champions';
import { SKINS, getTheme } from '@/lib/skins';
import type { Champion, Role } from '@/types/champion';
import type { SkinEntry, SkinTheme } from '@/types/skin';

const pick = (ids: string[]) => ids.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));

/** Hero backdrops: Data Dragon base splash art, rotated in order. */
export const HERO_CHAMPIONS = pick(['Ahri', 'Yasuo', 'Jinx', 'Thresh']);

/**
 * Editorial selection of well-known champions.
 * Not a popularity ranking: the site has no play-rate data.
 */
export const FEATURED_CHAMPIONS = pick(['Ahri', 'Yasuo', 'Jinx', 'LeeSin', 'Lux', 'Thresh']);

/** Portraits previewed on each position card (filtered to champions that really play the role). */
const ROLE_PREVIEW: Record<Role, string[]> = {
  top: ['Garen', 'Darius', 'Fiora', 'Aatrox'],
  jungle: ['LeeSin', 'Vi', 'Khazix', 'Hecarim'],
  mid: ['Ahri', 'Yasuo', 'Syndra', 'Orianna'],
  adc: ['Jinx', 'Ezreal', 'Kaisa', 'Caitlyn'],
  support: ['Thresh', 'Lux', 'Nautilus', 'Lulu'],
};

export const rolePreview = (role: Role) => pick(ROLE_PREVIEW[role]).filter((c) => c.roles.includes(role));
export const roleCount = (role: Role) => CHAMPIONS.filter((c) => c.roles.includes(role)).length;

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

/** Riot's universe CDN supports on-the-fly resizing; keeps the 12 region cards light. */
export const resized = (url: string, width: number) => `${url}${url.includes('?') ? '&' : '?'}w=${width}&auto=format`;
