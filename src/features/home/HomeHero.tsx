import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { CHAMPIONS, championPath } from '@/lib/champions';
import { splashArt } from '@/lib/ddragon';
import { preloadImage } from '@/lib/preloadImage';
import { SKINS } from '@/lib/skins';
import { cn } from '@/lib/cn';
import { HERO_CHAMPIONS } from './content';
import { Link } from 'react-router-dom';

const ROTATE_MS = 7000;

/** Full-screen cinematic opener: rotating splash art, headline, CTA. */
export function HomeHero({ nextId }: { nextId: string }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const reduce = useReducedMotion();
  const champion = HERO_CHAMPIONS[index]!;

  // Rotate, but only to art that is already in cache so the swap never flashes.
  useEffect(() => {
    if (reduce || HERO_CHAMPIONS.length < 2) return;
    const next = HERO_CHAMPIONS[(index + 1) % HERO_CHAMPIONS.length]!;
    let cancelled = false;
    let timer: number | undefined;
    preloadImage(splashArt(next.id))
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) timer = window.setTimeout(() => setIndex((i) => (i + 1) % HERO_CHAMPIONS.length), ROTATE_MS);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [index, reduce]);

  const scrollNext = () => document.getElementById(nextId)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

  return (
    <section aria-label="RIOTVERSE 소개" className="relative isolate flex min-h-[calc(100svh-var(--header-height))] items-end overflow-hidden bg-bg-deep md:items-center">
      {/* Splash art */}
      <AnimatePresence initial={false}>
        {!failed.has(champion.id) && (
          <motion.img
            key={champion.id}
            src={splashArt(champion.id)}
            alt=""
            fetchPriority={index === 0 ? 'high' : 'auto'}
            onError={() => setFailed((f) => new Set(f).add(champion.id))}
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.2 }, scale: { duration: ROTATE_MS / 1000 + 1.2, ease: 'linear' } }}
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_20%] md:object-[center_20%]"
          />
        )}
      </AnimatePresence>

      {/* Navy grade: legible text on the left / bottom, gold and teal light in the art */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(var(--color-bg-deep)/0.95)_0%,rgb(var(--color-bg-deep)/0.7)_38%,rgb(var(--color-bg-deep)/0.1)_70%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(var(--color-bg))_0%,rgb(var(--color-bg)/0.6)_22%,transparent_50%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_10%,rgb(var(--color-accent)/0.16),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgb(var(--color-primary)/0.14),transparent_50%)]" />

      <div className="container-page relative w-full pb-24 pt-32 md:py-28">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE_CINEMATIC, delay: 0.15 }}
          className="max-w-3xl"
        >
          <p className="eyebrow">League of Legends Fan Archive</p>
          <h1 className="mt-4 font-display text-[clamp(2.75rem,8vw,6.5rem)] uppercase leading-[0.95] tracking-[0.02em] text-text">
            Enter the
            <span className="block bg-[linear-gradient(100deg,rgb(var(--color-primary)),rgb(var(--color-primary-hover))_45%,rgb(var(--color-accent)))] bg-clip-text text-transparent">
              Legend
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-body-lg text-text-secondary">
            {CHAMPIONS.length}명의 챔피언, {SKINS.length.toLocaleString('ko-KR')}종의 스킨, 열두 지역의 이야기가 모인 룬테라 아카이브
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <ButtonLink to="/champions" variant="secondary" size="lg" rightIcon={<ArrowRight />}>
              Champion Explore
            </ButtonLink>
          </div>
        </motion.div>

        {/* Current splash + rotation indicators */}
        <div className="mt-14 flex items-center justify-between gap-6 md:absolute md:bottom-10 md:left-0 md:right-0 md:mt-0 md:px-gutter">
          <button
            type="button"
            onClick={scrollNext}
            className="hidden items-center gap-2 text-caption uppercase tracking-[0.2em] text-text-muted transition-colors hover:text-primary md:inline-flex"
          >
            Scroll
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </button>
          <div className="flex items-center gap-4">
            <Link to={championPath(champion.id)} className="text-right text-caption text-text-secondary transition-colors hover:text-primary">
              <span className="block font-display text-sm uppercase tracking-[0.16em] text-text">{champion.name}</span>
              {champion.title}
            </Link>
            <div className="flex gap-1.5" role="group" aria-label="배경 챔피언 선택">
              {HERO_CHAMPIONS.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`${c.name} 배경으로 보기`}
                  aria-pressed={i === index}
                  onClick={() => setIndex(i)}
                  className="flex h-11 items-center"
                >
                  <span className={cn('block h-1 rounded-full transition-all duration-base', i === index ? 'w-8 bg-primary' : 'w-4 bg-text/25 hover:bg-text/50')} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
