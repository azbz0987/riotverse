import { AnimatePresence, motion, useReducedMotion, type MotionStyle } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { cn } from '@/lib/cn';
import { CREST_INK_DX, MAP, REGIONS, SOURCES, crest, getRegion } from '@/lib/regions';

/**
 * The map is cropped to the inhabited part of the official 2048×2048 texture
 * (the polar ice sheet above and open ocean below are left out).
 */
const CROP = { top: 430, bottom: 1880 };
const CROP_H = CROP.bottom - CROP.top;
/**
 * Labels go below the crest, except where a neighbour is in the way: Piltover and Zaun out to either side,
 * Ixtal (next to Shurima, above the Void) and Bilgewater (above Ixtal's label) to the right.
 */
const LABEL_SIDE: Record<string, 'left' | 'right'> = { piltover: 'left', zaun: 'right', ixtal: 'right', bilgewater: 'right' };
/** Piltover and Zaun share one official pin: their crests are drawn a little apart so both show. */
const NUDGE: Record<string, string> = { piltover: '-1rem', zaun: '1rem' };

/** Pin position as % of the cropped map. */
const pos = (x: number, y: number) => ({
  left: `${(x / MAP.size) * 100}%`,
  top: `${((y - CROP.top) / CROP_H) * 100}%`,
});

interface WorldMapProps {
  onOpenRegion: (id: string) => void;
}

/**
 * Interactive world map on the official Runeterra map art. Pins sit at the official
 * map positions. Clicking a pin glides the map towards it and opens a preview card
 * with the region's art and opening lines; "자세히 보기" opens the full region archive.
 */
export function WorldMap({ onOpenRegion }: WorldMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Region hovered in the side list: its pin lights up on the map. */
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const selected = getRegion(selectedId);

  // Zoom towards the selected pin (transform origin = pin position).
  const origin = selected ? pos(selected.map.x, selected.map.y) : { left: '50%', top: '50%' };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
      <div className="relative overflow-hidden rounded-lg border border-border bg-bg-deep">
        <motion.div
          className="relative w-full"
          style={{ aspectRatio: `${MAP.size} / ${CROP_H}`, transformOrigin: `${origin.left} ${origin.top}` }}
          animate={{ scale: selected ? 1.45 : 1 }}
          transition={{ duration: 1.1, ease: EASE_CINEMATIC }}
        >
          {/* Official map art, cropped: the square texture is shifted up by the crop offset */}
          <img
            src={MAP.image}
            alt="룬테라 세계 지도"
            draggable={false}
            className="absolute left-0 w-full select-none"
            style={{ top: `${(-CROP.top / CROP_H) * 100}%`, height: `${(MAP.size / CROP_H) * 100}%` }}
          />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(var(--color-bg-deep)/0.85)_100%)]" />

          {REGIONS.map((r) => {
            const active = r.id === selectedId;
            const hinted = !selected && r.id === hoveredId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(active ? null : r.id)}
                aria-pressed={active}
                aria-label={`${r.name} 위치`}
                style={
                  {
                    ...pos(r.map.x, r.map.y),
                    ...(NUDGE[r.id] && { left: `calc(${pos(r.map.x, r.map.y).left} + ${NUDGE[r.id]})` }),
                    '--region': r.color,
                  } as CSSProperties
                }
                className="group absolute -translate-x-1/2 -translate-y-1/2 before:absolute before:-inset-2.5 before:content-[''] md:before:hidden"
              >
                {/* Soft dark halo so the gold crest reads on any terrain */}
                <span
                  aria-hidden
                  className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(var(--color-bg-deep)/0.7)_0%,transparent_70%)] md:h-12 md:w-12"
                  style={{ left: `${50 + (CREST_INK_DX[r.id] ?? 0)}%` }}
                />
                {/*
                  Region-colour glow: blurred until only the colour remains, breathing in opacity only
                  (no transform animation, so it stays centred on the crest).
                */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--region)] blur-[7px] transition-opacity duration-base md:h-8 md:w-8 md:blur-[10px]',
                    active || hinted ? 'opacity-70' : selected ? 'opacity-0' : 'animate-glow',
                  )}
                  style={{ left: `${50 + (CREST_INK_DX[r.id] ?? 0)}%` }}
                />
                {/* Crest */}
                <img
                  src={crest(r.id)}
                  alt=""
                  draggable={false}
                  className={cn(
                    'relative block h-6 w-6 select-none object-contain transition-[transform,filter,opacity] duration-base md:h-8 md:w-8',
                    active || hinted
                      ? 'scale-125 drop-shadow-[0_0_8px_var(--region)]'
                      : 'drop-shadow-[0_2px_4px_rgb(0_0_0/0.8)] group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_var(--region)]',
                    selected && !active && 'opacity-60',
                  )}
                />
                {/* Label: below the crest, or to the side where a neighbour is in the way */}
                <span
                  className={cn(
                    'pointer-events-none absolute whitespace-nowrap',
                    LABEL_SIDE[r.id] === 'left'
                      ? 'right-full top-1/2 mr-1 -translate-y-1/2'
                      : LABEL_SIDE[r.id] === 'right'
                        ? 'left-full top-1/2 ml-1 -translate-y-1/2'
                        : 'left-1/2 top-full mt-1 -translate-x-1/2',
                    // No box: map-style lettering, a soft dark shadow keeps it legible on any terrain.
                    'font-display text-[11px] font-semibold uppercase tracking-[0.1em] transition-[opacity,color] duration-base md:text-[13px] lg:text-[12px] xl:text-[13px]',
                    '[text-shadow:0_1px_2px_rgb(0_0_0/0.95),0_0_10px_rgb(4_7_14/0.9),0_0_18px_rgb(4_7_14/0.7)]',
                    active || hinted ? 'text-primary-hover' : 'text-text',
                    active || hinted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 md:opacity-90',
                  )}
                >
                  {r.nameEn}
                </span>
              </button>
            );
          })}
        </motion.div>

        <p className="absolute bottom-2 right-3 text-[12px] text-text-muted">
          지도 ·{' '}
          <a href={SOURCES.map} target="_blank" rel="noreferrer" className="hover:text-text">
            Riot Games 공식 룬테라 지도
          </a>{' '}
          · 문장 ·{' '}
          <a href={SOURCES.universe} target="_blank" rel="noreferrer" className="hover:text-text">
            LoL 공식 유니버스
          </a>
        </p>
      </div>

      {/*
        Preview panel. On PC it is pinned to the map's height: the wrapper takes no height of
        its own (absolute fill), so the row is exactly as tall as the map and the panel matches it.
        The artwork flexes to fill the space; the text scrolls if a short map leaves too little room.
      */}
      <div className="relative">
        <div className="lg:absolute lg:inset-0">
        <AnimatePresence mode="wait" initial={false}>
          {selected ? (
            <motion.article
              key={selected.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.45, ease: EASE_CINEMATIC }}
              style={{ '--region': selected.color } as MotionStyle}
              className="flex h-full flex-col overflow-hidden rounded-lg border border-[color-mix(in_srgb,var(--region)_55%,transparent)] bg-surface"
            >
              {selected.image && (
                <div className="relative aspect-[16/9] overflow-hidden lg:aspect-auto lg:min-h-[6rem] lg:flex-1">
                  <img src={selected.image} alt="" className="h-full w-full object-cover" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface to-transparent" />
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="선택 해제"
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-text/20 bg-bg/60 text-text backdrop-blur-md hover:border-[var(--region)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="space-y-3 p-5 lg:min-h-0 lg:shrink lg:overflow-y-auto">
                <p className="eyebrow" style={{ color: selected.color }}>
                  {selected.nameEn}
                </p>
                <h3 className="text-heading-lg text-text">{selected.name}</h3>
                <p className="hidden text-body-sm text-text-secondary md:line-clamp-4 xl:line-clamp-5">{selected.overview[0]}</p>
                <button
                  type="button"
                  onClick={() => onOpenRegion(selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[color-mix(in_srgb,var(--region)_55%,transparent)] px-3 py-1.5 text-caption font-medium text-[var(--region)] transition-colors hover:bg-[color-mix(in_srgb,var(--region)_15%,transparent)]"
                >
                  지역 자세히 보기 <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.article>
          ) : (
            <HintPanel key="hint" onSelect={setSelectedId} onHover={setHoveredId} />
          )}
        </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/** Regions with official art, for the idle panel's slowly changing backdrop. */
const BACKDROPS = REGIONS.filter((r) => r.image);
const BACKDROP_MS = 5000;

/**
 * Idle state of the side panel, styled like an atlas plate: official region art drifting
 * behind a dark veil, gold corner marks, and the twelve regions as an index. Hovering an
 * entry lights its pin on the map; hovering also shows that region's art behind the panel.
 */
function HintPanel({ onSelect, onHover }: { onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    if (reduce || hovered) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % BACKDROPS.length), BACKDROP_MS);
    return () => window.clearInterval(t);
  }, [reduce, hovered]);

  // Clear the map highlight when the panel goes away.
  useEffect(() => () => onHover(null), [onHover]);

  const hover = (id: string | null) => {
    setHovered(id);
    onHover(id);
    if (id) {
      const i = BACKDROPS.findIndex((r) => r.id === id);
      if (i >= 0) setIndex(i);
    }
  };
  const backdrop = BACKDROPS[index];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="relative isolate flex h-full flex-col overflow-hidden rounded-lg border border-primary/25 bg-bg-deep"
    >
      {/* Drifting region art */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <AnimatePresence initial={false}>
          {backdrop?.image && (
            <motion.img
              key={backdrop.id}
              src={backdrop.image}
              alt=""
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 0.5, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ opacity: { duration: 1.2 }, scale: { duration: BACKDROP_MS / 1000 + 1.2, ease: 'linear' } }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </AnimatePresence>
        <span className="absolute inset-0 bg-gradient-to-b from-bg-deep/30 via-bg-deep/70 to-bg-deep/95" />
      </div>

      {/* Gold corner marks */}
      {['left-2 top-2 border-l border-t', 'right-2 top-2 border-r border-t', 'bottom-2 left-2 border-b border-l', 'bottom-2 right-2 border-b border-r'].map((c) => (
        <span key={c} aria-hidden className={cn('pointer-events-none absolute h-4 w-4 border-primary/60', c)} />
      ))}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6">
        <div>
          <p className="eyebrow">Atlas of Runeterra</p>
          <p className="mt-2 font-display text-heading-lg uppercase text-text">{backdrop?.nameEn ?? 'Runeterra'}</p>
          <span aria-hidden className="mt-3 block h-px w-12 bg-primary/60" />
          <p className="mt-3 text-caption text-text-secondary">지도의 문장 또는 아래 목록에서 지역 선택</p>
        </div>

        <ul className="mt-auto grid grid-cols-2 gap-x-3 pt-5" onMouseLeave={() => hover(null)}>
          {REGIONS.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onSelect(r.id)}
                onMouseEnter={() => hover(r.id)}
                onFocus={() => hover(r.id)}
                onBlur={() => hover(null)}
                style={{ '--region': r.color } as CSSProperties}
                className={cn(
                  'group flex w-full items-center gap-2 border-b border-text/10 py-1 text-left xl:py-1.5 text-caption transition-colors',
                  hovered === r.id ? 'text-text' : 'text-text-secondary hover:text-text',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--region)] transition-transform',
                    hovered === r.id && 'scale-150 shadow-[0_0_8px_var(--region)]',
                  )}
                />
                <span className="truncate">{r.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}
