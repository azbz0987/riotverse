import { CHAMPIONS, getChampion } from '@/lib/champions';
import type { Champion, Role } from '@/types/champion';

const pick = (ids: string[]) => ids.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));

/**
 * Editorial selection of well-known champions.
 * Not a popularity ranking: the site has no play-rate data.
 */
export const FEATURED_CHAMPIONS = pick(['Ahri', 'Yasuo', 'Jinx', 'LeeSin', 'Lux', 'Seraphine']);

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

/** Riot's universe CDN supports on-the-fly resizing; keeps the 12 region cards light. */
export const resized = (url: string, width: number) => `${url}${url.includes('?') ? '&' : '?'}w=${width}&auto=format`;
