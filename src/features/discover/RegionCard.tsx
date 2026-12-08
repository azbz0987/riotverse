import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { championIcon } from '@/lib/ddragon';
import { regionChampions } from '@/lib/regions';
import type { Region } from '@/types/region';

interface RegionCardProps {
  region: Region;
  index: number;
  active: boolean;
  onSelect: (id: string) => void;
}

/** Number of champion portraits previewed on a card. */
const PREVIEW = 4;

/**
 * Destination card. The region's own artwork and accent color carry its mood;
 * hover / focus zooms the art, lights the accent and reveals the first lines of the official text.
 */
export function RegionCard({ region, index, active, onSelect }: RegionCardProps) {
  const champions = regionChampions(region);
  const preview = champions.slice(0, PREVIEW);
  const rest = champions.length - preview.length;

  return (
    <button
      type="button"
      onClick={() => onSelect(region.id)}
      aria-pressed={active}
      aria-label={`${region.name} 탐험하기, 소속 챔피언 ${champions.length}명`}
      style={{ '--region': region.color } as CSSProperties}
      className={cn(
        'group relative flex aspect-[4/5] w-full flex-col justify-end overflow-hidden rounded-lg border bg-surface text-left transition-[border-color,box-shadow,transform] duration-base ease-cinematic sm:aspect-[3/4]',
        active
          ? 'border-[var(--region)] shadow-[0_0_0_1px_var(--region),0_0_36px_-6px_var(--region)]'
          : 'border-border hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--region)_70%,transparent)] hover:shadow-[0_18px_40px_-18px_var(--region)]',
      )}
    >
      {region.image && (
        <img
          src={region.image}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] ease-cinematic group-hover:scale-110"
        />
      )}
      {/* Mood: dark base + the region's own color rising from the bottom */}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/10" />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-2/3 opacity-40 transition-opacity duration-slow group-hover:opacity-70"
        style={{ background: `linear-gradient(to top, color-mix(in srgb, ${region.color} 35%, transparent), transparent)` }}
      />

      <span className="text-data absolute left-5 top-5 text-data-sm" style={{ color: region.color }}>
        {String(index + 1).padStart(2, '0')}
      </span>

      <span className="relative flex flex-col gap-3 p-5 md:p-6">
        <span>
          <span className="block font-display text-display-sm uppercase text-text">{region.nameEn}</span>
          <span className="mt-1 block text-body-sm" style={{ color: region.color }}>
            {region.name}
          </span>
        </span>

        {/* First lines of the official overview, revealed on hover / focus */}
        <span className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-slow ease-cinematic group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]">
          <span className="overflow-hidden">
            <span className="line-clamp-3 text-caption text-text-secondary">{region.overview[0]}</span>
          </span>
        </span>

        {/* Champion preview (official order) */}
        <span className="flex items-center gap-2">
          <span className="flex -space-x-2">
            {preview.map((c) => (
              <img
                key={c.id}
                src={championIcon(c.id)}
                alt=""
                loading="lazy"
                className="h-8 w-8 rounded-full border-2 border-bg object-cover"
              />
            ))}
          </span>
          {rest > 0 && <span className="text-data text-caption text-text-secondary">+{rest}</span>}
          <span className="ml-auto text-caption text-text-muted">챔피언 {champions.length}</span>
        </span>
      </span>
    </button>
  );
}
