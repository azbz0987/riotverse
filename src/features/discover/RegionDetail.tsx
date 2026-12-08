import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { ChampionCard } from '@/components/champion/ChampionCard';
import { FilterTab, type FilterOption } from '@/components/ui/FilterTab';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { useCollection } from '@/features/collection/CollectionProvider';
import type { RoleFilter } from '@/lib/champions';
import { REGIONS, regionChampions } from '@/lib/regions';
import { ROLES, ROLE_LABEL } from '@/types/champion';
import type { Region } from '@/types/region';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface RegionDetailProps {
  region: Region;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/**
 * Region detail: the official looping region video as a cinematic banner, the official
 * Universe text, the official "룬테라 이야기" video, and the region's champions — each
 * card opens that champion's detail page.
 */
export function RegionDetail({ region, onSelect, onClose }: RegionDetailProps) {
  const index = REGIONS.findIndex((r) => r.id === region.id);
  const prev = REGIONS[(index - 1 + REGIONS.length) % REGIONS.length]!;
  const next = REGIONS[(index + 1) % REGIONS.length]!;

  return (
    <section
      id="region-detail"
      aria-label={`${region.name} 상세`}
      style={{ '--region': region.color } as CSSProperties}
      className="scroll-mt-header"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={region.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
        >
          {/* Banner */}
          <div className="relative isolate flex min-h-[440px] items-end overflow-hidden md:h-[70svh]">
            {/*
              Media layer (video + region tint), masked to fade to transparent at the top and bottom.
              A mask reveals the real page background behind it, so the edges dissolve into the page
              with no visible seam, whatever the colors of the video or the tint.
            */}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent_0%,black_32%,black_58%,transparent_100%)]"
            >
              {region.video && !prefersReducedMotion() ? (
                <video
                  key={region.video}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  poster={region.image ?? undefined}
                  className="absolute inset-0 h-full w-full object-cover"
                >
                  <source src={region.video} type="video/webm" />
                </video>
              ) : (
                region.image && <img src={region.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
              )}
              <div className="absolute inset-0 bg-bg/20" />
              <div
                className="absolute inset-0 opacity-60 mix-blend-soft-light"
                style={{ background: `radial-gradient(ellipse at bottom left, ${region.color}, transparent 60%)` }}
              />
            </div>

            <div className="container-page relative flex w-full flex-col gap-6 pb-10 pt-24 md:flex-row md:items-end md:justify-between md:pb-14">
              <div>
                <p className="text-data text-caption" style={{ color: region.color }}>
                  {String(index + 1).padStart(2, '0')} / {String(REGIONS.length).padStart(2, '0')} · Region
                </p>
                <h2 className="mt-2 font-display text-display-lg uppercase text-text drop-shadow-[0_4px_24px_rgb(0_0_0/0.6)]">
                  {region.nameEn}
                </h2>
                <p className="mt-1 text-heading-md" style={{ color: region.color }}>
                  {region.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <BannerButton label={`이전 지역: ${prev.name}`} onClick={() => onSelect(prev.id)}>
                  <ChevronLeft className="h-5 w-5" />
                </BannerButton>
                <BannerButton label={`다음 지역: ${next.name}`} onClick={() => onSelect(next.id)}>
                  <ChevronRight className="h-5 w-5" />
                </BannerButton>
                <BannerButton label="지역 목록으로" onClick={onClose}>
                  <X className="h-5 w-5" />
                </BannerButton>
              </div>
            </div>
          </div>

          {/* Lore + story */}
          <div className="container-page grid gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
            <div>
              <p className="eyebrow mb-6" style={{ color: region.color }}>
                Lore
              </p>
              <div className="space-y-5 text-body-lg text-text-secondary">
                {region.overview.map((p, i) => (
                  <p
                    key={i}
                    className={
                      i === 0
                        ? 'first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[3.4rem] first-letter:leading-[0.9] first-letter:text-[var(--region)]'
                        : undefined
                    }
                  >
                    {p}
                  </p>
                ))}
              </div>
              <a
                href={region.universeUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center gap-1.5 text-caption text-text-muted transition-colors hover:text-accent"
              >
                출처: League of Legends 공식 유니버스 · {region.name}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {region.story && (
              <a
                href={region.story.url}
                target="_blank"
                rel="noreferrer"
                className="group self-start overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-base hover:border-[var(--region)] hover:shadow-[0_0_30px_-10px_var(--region)]"
              >
                {region.story.image && (
                  <span className="relative block aspect-video overflow-hidden">
                    <img
                      src={region.story.image}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-bg/30">
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-text/30 bg-bg/60 text-text backdrop-blur-md transition-colors group-hover:border-[var(--region)] group-hover:text-[var(--region)]">
                        <Play className="ml-0.5 h-6 w-6 fill-current" />
                      </span>
                    </span>
                  </span>
                )}
                <span className="block p-5">
                  <span className="eyebrow block" style={{ color: region.color }}>
                    Official Video
                  </span>
                  <span className="mt-2 block text-heading-sm text-text">{region.story.title}</span>
                  {region.story.description && (
                    <span className="mt-2 block text-body-sm text-text-secondary">{region.story.description}</span>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1 text-caption text-text-muted group-hover:text-text">
                    YouTube에서 보기 <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </span>
              </a>
            )}
          </div>

          <RegionChampions region={region} />
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

/** "지역별 챔피언 탐색": the region's champions with a position filter; cards open champion pages. */
function RegionChampions({ region }: { region: Region }) {
  const champions = useMemo(() => regionChampions(region), [region]);
  const [role, setRole] = useState<RoleFilter>('all');
  const { isFavorite, toggleFavorite } = useCollection();

  const options = useMemo<FilterOption<RoleFilter>[]>(() => {
    const present = ROLES.filter((r) => champions.some((c) => c.roles.includes(r)));
    return [
      { value: 'all', label: 'ALL', count: champions.length },
      ...present.map((r) => ({ value: r, label: ROLE_LABEL[r], count: champions.filter((c) => c.roles.includes(r)).length })),
    ];
  }, [champions]);

  const shown = role === 'all' ? champions : champions.filter((c) => c.roles.includes(role));

  return (
    <div className="container-page pb-section">
      <div className="mb-8 flex flex-col gap-5 border-t border-border pt-12 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow" style={{ color: region.color }}>
            Champions of {region.nameEn}
          </p>
          <h3 className="mt-2 text-heading-lg text-text">{region.name}의 챔피언</h3>
          <p className="mt-2 text-body-sm text-text-secondary">
            공식 유니버스에서 {region.name} 소속으로 소개된 챔피언 {champions.length}명이에요. 카드를 누르면 챔피언 상세로
            이동해요.
          </p>
        </div>
        <FilterTab label={`${region.name} 챔피언 포지션 필터`} options={options} value={role} onChange={setRole} />
      </div>
      <ul className="grid-cards">
        {shown.map((c) => (
          <li key={c.id}>
            <ChampionCard champion={c} isFavorite={isFavorite(c.id)} onToggleFavorite={toggleFavorite} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function BannerButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-text/25 bg-bg/50 text-text backdrop-blur-md transition-colors hover:border-[var(--region)] hover:text-[var(--region)]"
    >
      {children}
    </button>
  );
}
