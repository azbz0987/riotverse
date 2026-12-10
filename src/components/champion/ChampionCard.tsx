import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { championPath } from '@/lib/champions';
import { cn } from '@/lib/cn';
import { loadingArt } from '@/lib/ddragon';
import { DifficultyMeter } from '@/components/ui/DifficultyMeter';
import { ROLE_LABEL, ROLE_LABEL_KO, type Champion, type Role } from '@/types/champion';

interface ChampionCardProps {
  champion: Champion;
  /** Eager-load images for cards above the fold. */
  priority?: boolean;
  className?: string;
}

/**
 * Portrait champion card (loading-screen art, 11:20).
 * Hover / focus: art zooms, gold frame and corner ornaments light up.
 * The whole card links to /champions/:id; the heart is a separate button.
 */

/** Phones: short position chips so several fit on one line. Tablet and PC keep the full label. */
export const ROLE_CHIP_SHORT: Record<Role, string> = { top: 'TOP', jungle: 'JUG', mid: 'MID', adc: 'AD', support: 'SUP' };
export const ChampionCard = memo(function ChampionCard({
  champion,
  priority,
  className,
}: ChampionCardProps) {
  const [loaded, setLoaded] = useState(false);
  const { id, name, title, roles, difficulty } = champion;

  return (
    <article className={cn('group relative', className)}>
      <Link
        to={championPath(id)}
        aria-label={`${name}, ${title}, ${roles.map((r) => ROLE_LABEL_KO[r]).join('·')}`}
        className="relative block aspect-[11/20] overflow-hidden rounded-lg border border-border bg-surface shadow-card transition-[border-color,box-shadow] duration-base ease-cinematic hover:border-primary/70 hover:shadow-glow-primary focus-visible:border-primary"
      >
        {/* Art */}
        <img
          src={loadingArt(id)}
          alt=""
          width={308}
          height={560}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-slow ease-cinematic group-hover:scale-105',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
        {!loaded && <span aria-hidden className="absolute inset-0 animate-pulse bg-surface-raised" />}

        {/* Scrim for text legibility */}
        <span aria-hidden className="absolute inset-0 bg-scrim-bottom" />

        {/* Gold corner ornaments, revealed on hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-2 opacity-0 transition-opacity duration-base group-hover:opacity-100 group-focus-within:opacity-100"
        >
          <span className="absolute left-0 top-0 h-4 w-4 border-l border-t border-primary" />
          <span className="absolute right-0 top-0 h-4 w-4 border-r border-t border-primary" />
          <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-primary" />
          <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-primary" />
        </span>

        {/* Caption */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-3 md:p-4">
          <p className="truncate text-caption text-primary/90 max-[359px]:hidden">{title}</p>
          <h3 className="truncate text-heading-sm text-text max-sm:whitespace-normal max-sm:break-keep max-sm:leading-tight">{name}</h3>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <ul className="flex min-w-0 gap-1 overflow-hidden">
              {roles.map((role) => (
                <li
                  key={role}
                  className="rounded-sm border border-text/15 bg-bg/50 px-1.5 py-[3px] font-data text-[12px] font-semibold leading-none tracking-wider text-text-secondary"
                >
                  <span className="md:hidden">{ROLE_CHIP_SHORT[role]}</span>
                  <span className="hidden md:inline">{ROLE_LABEL[role]}</span>
                </li>
              ))}
            </ul>
            {/* Hidden on small phones so two position chips fit on one line */}
            <DifficultyMeter level={difficulty} className="hidden shrink-0 sm:inline-flex" />
          </div>
        </div>
      </Link>
    </article>
  );
});
