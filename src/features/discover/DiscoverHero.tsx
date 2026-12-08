import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { preloadImageWithin } from '@/lib/preloadImage';
import { REGIONS } from '@/lib/regions';

const SLIDE_MS = 6000;
const regionsWithArt = REGIONS.filter((r) => r.image);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface DiscoverHeroProps {
  onStart: () => void;
}

/**
 * "Runeterra" main visual: the official region artworks dissolve into one another with a
 * slow drift, like a camera travelling across the world. The caption always names the
 * region on screen. Each next artwork is preloaded before it fades in.
 */
export function DiscoverHero({ onStart }: DiscoverHeroProps) {
  const [index, setIndex] = useState(0);
  const region = regionsWithArt[index] ?? regionsWithArt[0];

  useEffect(() => {
    if (prefersReducedMotion() || regionsWithArt.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const next = (index + 1) % regionsWithArt.length;
      const art = regionsWithArt[next]?.image;
      if (art) await preloadImageWithin(art, 4000);
      if (!cancelled) setIndex(next);
    }, SLIDE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [index]);

  if (!region) return null;

  return (
    <section
      aria-label="룬테라"
      className="relative isolate -mt-header flex min-h-[100svh] items-end overflow-hidden bg-bg-deep"
    >
      {/* Artwork layer — isolated so its z-index never covers the text */}
      <div className="absolute inset-0 isolate">
        <AnimatePresence initial={false}>
          <motion.img
            key={region.id}
            src={region.image ?? undefined}
            alt=""
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0, zIndex: 0 }}
            transition={{ opacity: { duration: 1.6, ease: 'easeInOut' }, scale: { duration: SLIDE_MS / 1000 + 1.6, ease: 'linear' } }}
            style={{ zIndex: 1 }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-bg/80 via-bg/20 to-bg" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgb(var(--color-bg)/0.75)_100%)]" />

      <div className="container-page relative pb-20 pt-[calc(var(--header-height)+4rem)] md:pb-28">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <p className="eyebrow mb-4">Runeterra</p>
          <h1 className="text-gradient-gold font-display text-display-xl uppercase drop-shadow-[0_6px_30px_rgb(0_0_0/0.6)]">
            Explore Runeterra
          </h1>
          <p className="mt-3 font-display text-display-sm uppercase tracking-[0.2em] text-text">A World Beyond the Rift</p>
          <p className="mt-5 max-w-xl text-body-lg text-text-secondary">
            리그 오브 레전드의 무대, 룬테라. 지도 위 열두 지역을 둘러보고, 그 땅의 챔피언과 세력, 역사를 따라 여정을 떠나
            보세요.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="group mt-9 inline-flex items-center gap-3 rounded-sm border border-primary/40 bg-primary/5 px-6 py-3 font-display text-sm font-semibold uppercase tracking-[0.18em] text-primary transition-colors hover:border-primary hover:bg-primary/15"
          >
            Begin the Journey
            <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
          </button>
        </motion.div>
      </div>

      {/* Which region is on screen */}
      <div className="absolute bottom-6 right-gutter hidden items-center gap-3 text-caption text-text-secondary md:flex" aria-live="off">
        <span className="h-px w-8" style={{ background: region.color }} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={region.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.5 }}
          >
            {region.name} · {region.nameEn}
          </motion.span>
        </AnimatePresence>
      </div>
    </section>
  );
}
