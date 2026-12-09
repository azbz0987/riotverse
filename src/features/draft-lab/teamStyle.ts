import type { Team } from './draft';

/** Blue / red team accents. Blue uses the info token, red the danger token. */
export const TEAM_STYLE: Record<
  Team,
  { text: string; dot: string; bar: string; border: string; borderSoft: string; ring: string; glow: string; glowSm: string; wash: string; rgb: string }
> = {
  blue: {
    text: 'text-info',
    dot: 'bg-info',
    bar: 'bg-info',
    border: 'border-info',
    borderSoft: 'border-info/40',
    ring: 'shadow-[inset_-2px_0_0_rgb(var(--color-info)/0.8)]',
    glow: 'shadow-[0_0_0_1px_rgb(var(--color-info)/0.5),0_0_32px_rgb(var(--color-info)/0.25)]',
    glowSm: 'shadow-[0_0_14px_rgb(var(--color-info)/0.55)]',
    wash: 'bg-[radial-gradient(ellipse_at_top,rgb(var(--color-info)/0.18),transparent_70%)]',
    rgb: 'var(--color-info)',
  },
  red: {
    text: 'text-danger',
    dot: 'bg-danger',
    bar: 'bg-danger',
    border: 'border-danger',
    borderSoft: 'border-danger/40',
    ring: 'shadow-[inset_-2px_0_0_rgb(var(--color-danger)/0.8)]',
    glow: 'shadow-[0_0_0_1px_rgb(var(--color-danger)/0.5),0_0_32px_rgb(var(--color-danger)/0.25)]',
    glowSm: 'shadow-[0_0_14px_rgb(var(--color-danger)/0.55)]',
    wash: 'bg-[radial-gradient(ellipse_at_top,rgb(var(--color-danger)/0.18),transparent_70%)]',
    rgb: 'var(--color-danger)',
  },
};
