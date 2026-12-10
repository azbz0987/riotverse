import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { DifficultyMeter } from '@/components/ui/DifficultyMeter';
import { IconButton } from '@/components/ui/IconButton';
import { SafeImage } from '@/components/ui/SafeImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { championPath } from '@/lib/champions';
import { cn } from '@/lib/cn';
import { championIcon, splashArt } from '@/lib/ddragon';
import { ROLE_LABEL, ROLE_LABEL_KO } from '@/types/champion';
import { FEATURED_CHAMPIONS } from './content';

type Edge = 'left' | 'top' | 'right' | 'bottom';

/**
 * Background-removed art for each featured champion (public/featured/<id>.webp).
 * Cut from the official base splash arts with an illustration background-removal model.
 * `cut`: sides where the splash itself ends, faded out so the figure has no hard edge.
 * `w`: widest the figure may get from md up (wide poses need more room to stand as tall as the rest).
 * `wordX`: horizontal nudge of the giant name, for short names the figure would otherwise hide.
 * `em`: average letter width of the giant name in ems (default 0.8); wide letters like M need more.
 * `tint`: the champion's key color, used for the glow in the full-width backdrop.
 * `x`: horizontal nudge of the figure (share of the stage width) so the face sits near the center.
 */
const ART: Record<string, { file: string; word: string; cut: Edge[]; x: string; w: string; wordX?: string; tint: string; em?: number }> = {
  Ahri: { file: 'ahri', word: 'AHRI', cut: ['right', 'bottom'], x: '4%', w: '74%', tint: '#3B6BFF' },
  Vi: { file: 'vi', word: 'VI', cut: ['right', 'bottom'], x: '10%', w: '58%', wordX: '-22%', tint: '#FF4F8B' },
  Rammus: { file: 'rammus', word: 'RAMMUS', cut: ['bottom'], x: '-4%', w: '64%', tint: '#4CBF6B', em: 0.9 },
  Hwei: { file: 'hwei', word: 'HWEI', cut: ['top', 'bottom'], x: '0%', w: '60%', tint: '#1FB5A8' },
  Graves: { file: 'graves', word: 'GRAVES', cut: ['right', 'bottom'], x: '-2%', w: '80%', tint: '#FF7A2E' },
  Lux: { file: 'lux', word: 'LUX', cut: ['top', 'bottom'], x: '6%', w: '60%', tint: '#F5C451' },
};

const FADE: Record<Edge, string> = {
  left: 'linear-gradient(to right, transparent, #000 14%)',
  right: 'linear-gradient(to left, transparent, #000 14%)',
  top: 'linear-gradient(to bottom, transparent, #000 12%)',
  bottom: 'linear-gradient(to top, transparent, #000 18%)',
};

/** Mask that fades every cut side (all gradients intersected). */
const maskFor = (cut: Edge[]): CSSProperties => {
  if (cut.length === 0) return {};
  const image = cut.map((e) => FADE[e]).join(', ');
  return { maskImage: image, WebkitMaskImage: image, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' };
};

const artSrc = (file: string) => `${import.meta.env.BASE_URL}featured/${file}.webp`;

/**
 * Featured Champions stage: the champion's name in giant letters behind,
 * the background-removed figure in front. Arrows or the portrait row switch champions.
 */
export function FeaturedChampions({ id }: { id?: string }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const total = FEATURED_CHAMPIONS.length;
  const champion = FEATURED_CHAMPIONS[index];

  // Scroll parallax: the figure travels further than the name, so it reads as standing in front of the page
  const stageRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ['start end', 'end start'] });
  const figureY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [90, -90]);
  const wordY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [30, -30]);

  // Warm the cache so switching never waits for an image
  useEffect(() => {
    FEATURED_CHAMPIONS.forEach((c) => {
      const art = ART[c.id];
      if (art) new Image().src = artSrc(art.file);
    });
  }, []);

  if (!champion) return null;
  const art = ART[champion.id] ?? { file: '', word: champion.id.toUpperCase(), cut: [], x: '0%', w: '66%', tint: '#C8AA6E' };

  const go = (next: number, direction: number) => {
    setDir(direction);
    setIndex((next + total) % total);
  };

  return (
    <section id={id} className="relative scroll-mt-header overflow-x-clip pt-section">
      <div className="container-page">
      <Reveal className="relative z-10">
        <SectionTitle
          eyebrow="Featured"
          title="Featured Champions"
          description="룬테라를 대표하는 여섯 챔피언"
          action={
            <ButtonLink to="/champions" variant="ghost" rightIcon={<ArrowRight />}>
              전체 챔피언
            </ButtonLink>
          }
        />
      </Reveal>

      <Reveal>
        <div
          ref={stageRef}
          aria-roledescription="carousel"
          aria-label="Featured Champions"
          className="relative mt-8 h-[24rem] [container-type:inline-size] sm:h-[28rem] md:mt-10 md:h-[34rem] lg:h-[40rem]"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(index + 1, 1);
            if (e.key === 'ArrowLeft') go(index - 1, -1);
          }}
        >
          {/* Full-width backdrop past the content edges: the champion's own splash, blurred and darkened,
              under a glow in their key color. Faded on every side so it has no edge. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-[20%] -top-[30%] left-1/2 w-screen -translate-x-1/2 [mask-composite:intersect] [mask-image:linear-gradient(to_bottom,transparent,#000_30%,#000_70%,transparent),linear-gradient(to_right,transparent,#000_20%,#000_80%,transparent)] [-webkit-mask-composite:source-in] [-webkit-mask-image:linear-gradient(to_bottom,transparent,#000_30%,#000_70%,transparent),linear-gradient(to_right,transparent,#000_20%,#000_80%,transparent)]"
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={champion.id + '-bg'}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: EASE_CINEMATIC }}
                className="absolute inset-0"
              >
                <img
                  src={splashArt(champion.id)}
                  alt=""
                  decoding="async"
                  className="absolute inset-0 h-full w-full scale-[1.6] object-cover opacity-45 blur-2xl saturate-150"
                />
                {/* Middle kept dark behind the figure so its outline stays crisp; key color glows around it */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(ellipse 24% 34% at 50% 55%, rgb(var(--color-bg) / 0.75), transparent 75%), radial-gradient(ellipse 50% 55% at 50% 55%, ${art.tint}55, transparent 72%)`,
                  }}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Giant name behind the figure: sized to the stage width by letter count */}
          <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 top-[44%]" style={{ '--n': art.word.length * (art.em ?? 0.8), '--wx': art.wordX ?? '0%', y: wordY, translateY: '-50%' } as never}>
            <div className="md:translate-x-[var(--wx)]">
            <AnimatePresence mode="popLayout" initial={false} custom={dir}>
              <motion.p
                key={champion.id + '-word'}
                initial={{ opacity: 0, x: dir * 80 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -80 }}
                transition={{ duration: 0.6, ease: EASE_CINEMATIC }}
                className="select-none whitespace-nowrap bg-gradient-to-b from-text to-primary bg-clip-text text-center font-display font-bold leading-[0.8] tracking-[0.04em] text-transparent [font-size:min(calc(100cqw/var(--n)),22rem)]"
              >
                {art.word}
              </motion.p>
            </AnimatePresence>
            </div>
          </motion.div>

          {/* Figure in front: taller than the stage, breaking out above it and below it */}
          <motion.div style={{ y: figureY }} className="pointer-events-none absolute inset-x-0 -bottom-[6%] -top-[22%] md:-top-[26%]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={champion.id + '-art'}
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 1.02 }}
              transition={{ duration: 0.7, ease: EASE_CINEMATIC }}
              className="absolute inset-0 flex items-end justify-center"
              style={{ translate: art.x }}
            >
              <img
                src={artSrc(art.file)}
                alt=""
                decoding="async"
                style={{ ...maskFor(art.cut), '--w': art.w } as CSSProperties}
                className="h-full w-auto max-w-[96%] object-contain object-bottom drop-shadow-[0_18px_22px_rgb(0_0_0/0.4)] md:max-w-[var(--w)]"
              />
            </motion.div>
          </AnimatePresence>
          </motion.div>

          {/* Name and title */}
          <div className="absolute left-0 top-0 z-10" aria-live="polite">
            <p className="font-display text-[12px] font-semibold tracking-[0.25em] text-primary">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </p>
            <p className="mt-3 text-caption text-primary/90 md:text-body-sm">{champion.title}</p>
            <h3 className="text-heading-md text-text md:text-heading-lg">{champion.name}</h3>
          </div>

          {/* Arrows */}
          <div className="absolute right-0 top-0 z-10 flex gap-2">
            <IconButton label="이전 챔피언" onClick={() => go(index - 1, -1)}>
              <ChevronLeft />
            </IconButton>
            <IconButton label="다음 챔피언" onClick={() => go(index + 1, 1)}>
              <ChevronRight />
            </IconButton>
          </div>

          {/* Positions, difficulty, detail link */}
          <div className="absolute bottom-0 left-0 z-10 hidden flex-col gap-3 md:flex">
            <p className="font-display text-[12px] font-semibold tracking-[0.2em] text-text-muted">POSITION</p>
            <div className="flex flex-wrap items-center gap-2">
              {champion.roles.map((r) => (
                <span key={r} title={ROLE_LABEL_KO[r]} className="rounded-full border border-text/25 bg-bg/50 px-3.5 py-1.5 font-data text-[13px] font-semibold text-text backdrop-blur-sm">
                  {ROLE_LABEL[r]}
                </span>
              ))}
              <DifficultyMeter level={champion.difficulty} showLabel className="ml-1" />
            </div>
            <ButtonLink to={championPath(champion.id)} variant="secondary" size="sm" rightIcon={<ArrowRight />} className="self-start">
              챔피언 보기
            </ButtonLink>
          </div>
        </div>

        {/* Portrait row: below the stage on phones, inside its bottom-right corner from md */}
        <div className="relative z-10 mt-4 flex items-center justify-between gap-3 md:pointer-events-none md:-mt-14 md:justify-end">
          <ButtonLink to={championPath(champion.id)} variant="secondary" size="sm" rightIcon={<ArrowRight />} className="md:hidden">
            챔피언 보기
          </ButtonLink>
          <ul className="pointer-events-auto flex gap-1.5 sm:gap-2">
            {FEATURED_CHAMPIONS.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-label={`${c.name} 보기`}
                  aria-pressed={i === index}
                  onClick={() => go(i, i >= index ? 1 : -1)}
                  className={cn(
                    'relative block h-9 w-9 cursor-pointer overflow-hidden rounded-md border transition-[opacity,border-color,transform] duration-base ease-cinematic sm:h-11 sm:w-11',
                    i === index ? 'border-2 border-primary opacity-100 md:scale-110' : 'border-text/15 opacity-50 hover:opacity-90',
                  )}
                >
                  <SafeImage src={championIcon(c.id)} alt="" loading="lazy" width={44} height={44} className="absolute inset-0 h-full w-full scale-110 object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
      </div>
    </section>
  );
}
