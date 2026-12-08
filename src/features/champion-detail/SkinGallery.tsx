import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { useDragScroll } from '@/hooks/useDragScroll';
import { cn } from '@/lib/cn';
import { loadingArt, splashArt } from '@/lib/ddragon';
import { preloadImage, preloadImageWithin } from '@/lib/preloadImage';
import type { ChampionDetail } from '@/types/champion';

/** Time each skin stays on the stage before sliding to the next (the slide animation itself is 0.75 s). */
const SLIDE_MS = 3000;
/** After the user swipes the thumbnail strip by touch, autoplay waits this long so it does not fight the swipe. */
const IDLE_AFTER_STRIP_TOUCH_MS = 3000;
/** Share of the stage that must be on screen for the timer to run. */
const IN_VIEW_THRESHOLD = 0.3;
/** Longest wait for the next splash before sliding anyway (very slow networks). */
const MAX_IMAGE_WAIT_MS = 4000;
/** Horizontal swipe distance (px) on the stage that changes the slide. */
const SWIPE_PX = 60;

/** Gentle ease-in-out: starts and ends slowly, no snap. */
const EASE_SOFT = [0.45, 0, 0.2, 1] as const;

/**
 * Soft slide: the new skin drifts in a short way (not a full width) while fading in
 * ON TOP of the previous one, which stays opaque underneath and drifts slightly the
 * other way. No dark dip between images, no fast whip across the screen.
 */
const slide = {
  enter: (dir: number) => ({ x: dir > 0 ? '10%' : '-10%', opacity: 0, scale: 1.03, zIndex: 1 }),
  center: {
    x: '0%',
    opacity: 1,
    scale: 1,
    zIndex: 1,
    transition: {
      x: { duration: 0.75, ease: EASE_SOFT },
      scale: { duration: 0.9, ease: EASE_SOFT },
      opacity: { duration: 0.6, ease: 'easeOut' },
    },
  },
  exit: (dir: number) => ({
    x: dir > 0 ? '-6%' : '6%',
    opacity: 1,
    zIndex: 0,
    transition: { x: { duration: 0.75, ease: EASE_SOFT }, opacity: { duration: 0.75 } },
  }),
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface SkinGalleryProps {
  champion: ChampionDetail;
  selected: number;
  onSelect: (index: number) => void;
}

/**
 * Skin slideshow: the stage slides to the next skin every 3 s (with a timer bar),
 * can be swiped / dragged, and stays in sync with the hero art.
 * The thumbnail strip scrolls with its scrollbar, the wheel, touch, or mouse drag.
 *
 * The timer starts as soon as the stage scrolls into view. It pauses while the mouse is
 * moved over the photo, while the gallery has keyboard focus, off screen, in a hidden tab,
 * and briefly after a touch swipe on the strip. Reduced-motion users get no autoplay.
 */
export function SkinGallery({ champion, selected, onSelect }: SkinGalleryProps) {
  const { skins } = champion;
  const count = skins.length;
  const skin = skins[selected] ?? skins[0]!;

  const [direction, setDirection] = useState(1);
  const [reducedMotion] = useState(prefersReducedMotion);
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const elapsedRef = useRef(0);
  const stripTouchRef = useRef(0);
  const { ref: stripRef, dragging } = useDragScroll<HTMLUListElement>();

  const playing = !reducedMotion && !hovered && !keyboardFocus && inView && pageVisible && count > 1;

  // Every slide change waits until the new splash is downloaded and decoded, so the fade
  // starts with the picture ready (no blank fade + late pop-in on slow connections).
  // Only the latest request wins if the user clicks faster than images load.
  const requestRef = useRef(0);
  const select = (index: number, dir: number) => {
    const target = skins[index];
    if (!target) return;
    const token = ++requestRef.current;
    void preloadImageWithin(splashArt(champion.id, target.num), MAX_IMAGE_WAIT_MS).then(() => {
      if (token !== requestRef.current) return;
      setDirection(dir);
      onSelect(index);
    });
  };
  const go = (delta: number) => select((selected + delta + count) % count, delta);

  // Fetch the neighbours of the current skin in the background so the next change is instant.
  useEffect(() => {
    if (count < 2) return;
    for (const d of [1, -1, 2]) {
      const s = skins[(selected + d + count) % count];
      if (s) void preloadImage(splashArt(champion.id, s.num));
    }
  }, [selected, skins, count, champion.id]);

  // Stage visibility, tab visibility, and "scrolling is not hovering".
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: IN_VIEW_THRESHOLD,
    });
    io.observe(el);
    const onVisibility = () => setPageVisible(document.visibilityState === 'visible');
    // When the page scrolls, the photo may slide under a resting cursor: that is not a hover.
    const onScroll = () => setHovered(false);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // A new slide restarts the timer.
  useEffect(() => {
    elapsedRef.current = 0;
    if (barRef.current) barRef.current.style.transform = 'scaleX(0)';
  }, [selected]);

  // Timer loop: drawn straight onto the bar (no re-render per frame); pausing keeps the elapsed time.
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (now - stripTouchRef.current > IDLE_AFTER_STRIP_TOUCH_MS) {
        elapsedRef.current += dt;
        if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(elapsedRef.current / SLIDE_MS, 1)})`;
        if (elapsedRef.current >= SLIDE_MS) {
          goRef.current(1);
          return; // the [selected] change resets the timer; this effect restarts with it
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, selected]);

  // Keep the selected thumbnail centred in the strip (horizontal scroll only, never the page).
  // Autoplay waits while the strip is being browsed (hover on desktop, a short pause after touch).
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[selected] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2, behavior: 'smooth' });
  }, [selected, stripRef]);

  const onPanEnd = (_: PointerEvent, info: PanInfo) => {
    const { x, y } = info.offset;
    if (Math.abs(x) > SWIPE_PX && Math.abs(x) > Math.abs(y)) go(x < 0 ? 1 : -1);
  };

  const onFocus = (e: FocusEvent) => setKeyboardFocus((e.target as HTMLElement).matches(':focus-visible'));
  const onBlur = (e: FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyboardFocus(false);
  };

  return (
    <section
      id="skins"
      aria-label="스킨"
      aria-roledescription="carousel"
      className="container-page section scroll-mt-header"
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <SectionTitle
        eyebrow="Skins"
        title="Skin Gallery"
        description={`${count}가지 모습으로 다시 태어난 ${champion.name}`}
      />

      {/* Moving the mouse over the photo or the strip pauses; scrolling the page does not count. */}
      <div
        onPointerMove={(e) => e.pointerType === 'mouse' && !hovered && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        {/* Stage */}
        <motion.div
          ref={stageRef}
          onPanEnd={onPanEnd}
          style={{ touchAction: 'pan-y' }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') go(1);
            if (e.key === 'ArrowLeft') go(-1);
          }}
          className="relative mt-10 aspect-[1215/717] cursor-grab select-none overflow-hidden rounded-lg border border-border bg-surface active:cursor-grabbing"
        >
          {/*
            The slides use z-index to put the incoming image over the outgoing one.
            `isolate` keeps those z-indexes inside this layer, so the scrim, name,
            buttons and timer bar below always stay on top of the photos.
          */}
          <div className="absolute inset-0 isolate">
            <AnimatePresence initial={false} custom={direction}>
              <motion.img
                key={skin.num}
                src={splashArt(champion.id, skin.num)}
                alt={`${skin.name} 스플래시 아트`}
                draggable={false}
                custom={direction}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            </AnimatePresence>
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-scrim-bottom" />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 pb-6 md:p-7 md:pb-9">
            <div aria-live={playing ? 'off' : 'polite'}>
              <p className="text-data text-caption text-primary">
                {String(selected + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </p>
              <p className="mt-1 text-heading-md text-text md:text-heading-lg">{skin.name}</p>
              {skin.hasChromas && <p className="mt-1 text-caption text-text-secondary">크로마 있음</p>}
            </div>
            {count > 1 && (
              <div className="flex shrink-0 gap-2">
                <StageButton label="이전 스킨" onClick={() => go(-1)}>
                  <ChevronLeft className="h-5 w-5" />
                </StageButton>
                <StageButton label="다음 스킨" onClick={() => go(1)}>
                  <ChevronRight className="h-5 w-5" />
                </StageButton>
              </div>
            )}
          </div>

          {/* Timer bar */}
          {count > 1 && (
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-[5px] bg-bg/70">
              <span
                ref={barRef}
                className={cn(
                  'block h-full origin-left bg-gradient-to-r from-primary-pressed via-primary to-primary-hover shadow-[0_0_12px_rgb(var(--color-primary)/0.7)] transition-opacity duration-base',
                  !playing && 'opacity-50',
                )}
                style={{ transform: 'scaleX(0)' }}
              />
            </span>
          )}
        </motion.div>

        {/* Thumbnails: scrollbar, wheel, touch swipe, or mouse drag */}
        {count > 1 && (
          <ul
            ref={stripRef}
            aria-label="스킨 선택"
            onPointerDown={(e) => {
              if (e.pointerType === 'touch') stripTouchRef.current = performance.now();
            }}
            className={cn(
              // Exactly the stage width (no bleed into the page gutters), so the scrollbar
              // is as long as the strip it scrolls.
              'scrollbar-gold relative mt-4 flex gap-3 overflow-x-auto pb-3',
              // Snapping would fight the pointer while dragging; it re-aligns on release.
              dragging ? 'cursor-grabbing' : 'snap-x snap-mandatory cursor-grab',
            )}
          >
            {skins.map((s, i) => {
              const active = i === selected;
              return (
                // Mobile: fixed width so the next thumbnail peeks in (swipe hint).
                // Tablet / PC: 8 / 10 / 12 thumbnails fill the strip exactly — no half-cut one at the edge.
                <li
                  key={s.id}
                  className="w-20 shrink-0 snap-start md:w-[calc((100%-7*0.75rem)/8)] lg:w-[calc((100%-9*0.75rem)/10)] xl:w-[calc((100%-11*0.75rem)/12)]"
                >
                  <button
                    type="button"
                    onClick={() => select(i, i > selected ? 1 : -1)}
                    aria-pressed={active}
                    aria-label={s.name}
                    title={s.name}
                    className={cn(
                      'relative block w-full overflow-hidden rounded-md border-2 transition-[border-color,opacity,box-shadow] duration-base',
                      dragging ? 'cursor-grabbing' : 'cursor-pointer',
                      active
                        ? 'border-primary shadow-glow-primary'
                        : 'border-transparent opacity-55 hover:border-primary/50 hover:opacity-100',
                    )}
                  >
                    <img
                      src={loadingArt(champion.id, s.num)}
                      alt=""
                      width={308}
                      height={560}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        // A few skins have splash art but no loading art: fall back to the splash.
                        const img = e.currentTarget;
                        if (!img.dataset.fallback) {
                          img.dataset.fallback = '1';
                          img.src = splashArt(champion.id, s.num);
                        }
                      }}
                      className="aspect-[11/20] h-auto w-full object-cover"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function StageButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()} // a tap on a button is not a swipe
      aria-label={label}
      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-text/20 bg-bg/60 text-text backdrop-blur-md transition-colors hover:border-primary hover:text-primary"
    >
      {children}
    </button>
  );
}
