import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { splashArt } from '@/lib/ddragon';

/**
 * Official League of Legends cinematic loop (the leagueoflegends.com home page hero, 1920×960).
 * The MP4 is a second official clip for browsers without WebM; the splash art is the poster
 * shown while loading, when video fails, and for reduced-motion users.
 */
const HERO_VIDEO = {
  webm: 'https://cmsassets.rgpub.io/sanity/files/dsfx7636/news/8ab3e227121c53aacab0c9b9f7a48adbc65db520.webm?accountingTag=LoL',
  mp4: 'https://cmsassets.rgpub.io/sanity/files/dsfx7636/news/1f5b2cf01a1cf2afa1ce61febee6e2e900808347.mp4?accountingTag=LoL',
  poster: splashArt('Ahri'),
};

/** Full-screen cinematic opener: official video, headline, CTA. */
export function HomeHero({ nextId }: { nextId: string }) {
  const reduce = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(!reduce);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [playing]);

  const scrollNext = () => document.getElementById(nextId)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

  return (
    <section aria-label="RIOTVERSE 소개" className="relative isolate flex min-h-[calc(100svh-var(--header-height))] items-end overflow-hidden bg-bg-deep md:items-center">
      {/* Background: poster underneath, video on top once it can play */}
      <img src={HERO_VIDEO.poster} alt="" fetchPriority="high" className="absolute inset-0 -z-30 h-full w-full object-cover object-[70%_20%]" />
      {!failed && (
        <video
          ref={videoRef}
          muted
          loop
          playsInline
          autoPlay={!reduce}
          preload="auto"
          poster={HERO_VIDEO.poster}
          onError={() => setFailed(true)}
          aria-hidden
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        >
          <source src={HERO_VIDEO.webm} type="video/webm" />
          <source src={HERO_VIDEO.mp4} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      )}

      {/* Navy grade: legible text on the left / bottom, gold and teal light in the art */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(var(--color-bg-deep)/0.92)_0%,rgb(var(--color-bg-deep)/0.6)_40%,rgb(var(--color-bg-deep)/0.05)_75%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgb(var(--color-bg))_0%,rgb(var(--color-bg)/0.55)_22%,transparent_50%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_10%,rgb(var(--color-accent)/0.14),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgb(var(--color-primary)/0.12),transparent_50%)]" />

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
            다섯 명의 팀, 하나의 협곡, 그리고 지금 이 순간 써 내려갈 당신만의 전설
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <ButtonLink to="/champions" variant="secondary" size="lg" rightIcon={<ArrowRight />}>
              Champion Explore
            </ButtonLink>
          </div>
        </motion.div>

        <div className="mt-14 flex items-center justify-between gap-6 md:absolute md:bottom-10 md:left-0 md:right-0 md:mt-0 md:px-gutter">
          <button
            type="button"
            onClick={scrollNext}
            className="hidden items-center gap-2 text-caption uppercase tracking-[0.2em] text-text-muted transition-colors hover:text-primary md:inline-flex"
          >
            Scroll
            <ChevronDown className="h-4 w-4 animate-bounce" />
          </button>
          {!failed && (
            <div className="ml-auto flex items-center gap-3 text-caption text-text-muted">
              <span className="hidden sm:inline">© Riot Games · League of Legends</span>
              <IconButton label={playing ? '배경 영상 일시정지' : '배경 영상 재생'} onClick={() => setPlaying((p) => !p)}>
                {playing ? <Pause /> : <Play />}
              </IconButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
