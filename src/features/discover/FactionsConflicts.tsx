import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { cn } from '@/lib/cn';
import { getChampion } from '@/lib/champions';
import { CONFLICTS, CREST_INK_DX, MAP, REGIONS, crest, getRegion } from '@/lib/regions';
import type { Conflict, ConflictKind } from '@/types/region';
import { QuoteBlock } from './QuoteBlock';

/** Same crop as the world map: the inhabited band of the official 2048×2048 texture. */
const VIEW = { x: 0, y: 430, w: 2048, h: 1450 };
/** Piltover and Zaun share one official pin: Piltover's label goes above it. */
const LABEL_ABOVE = new Set(['piltover']);
/** Regions closer than this (map units) are circled together instead of joined by a line. */
const NEAR = 160;
/** Piltover and Zaun share one official pin: their crests are drawn a little apart (map units). */
const NUDGE: Record<string, number> = { piltover: -40, zaun: 40 };
/** Crest size on the map, in map units. */
const CREST = 76;


const KIND: Record<ConflictKind, { label: string; color: string; dash?: string }> = {
  war: { label: '전쟁 · 침공', color: '#F0506E', dash: '18 12' },
  divide: { label: '분열 · 공생', color: '#F2B544' },
  internal: { label: '내부 대립', color: '#86CDF2' },
  curse: { label: '저주', color: '#35D6B8' },
};

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenRegion: (id: string) => void;
  onOpenChampion: (id: string) => void;
}

/**
 * "FACTIONS & CONFLICTS": the conflicts drawn on the official map (lines between the regions
 * involved, rings for conflicts inside one region), plus a card per conflict made of official quotes.
 */
export function FactionsConflicts({ selectedId, onSelect, onOpenRegion, onOpenChampion }: Props) {
  const selected = CONFLICTS.find((c) => c.id === selectedId) ?? CONFLICTS[0]!;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
      {/* Relationship map */}
      <div>
        <div className="relative overflow-hidden rounded-lg border border-border bg-bg-deep">
          <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="block w-full" role="img" aria-label="세력 간 갈등 관계도">
            <image href={MAP.image} x={0} y={0} width={MAP.size} height={MAP.size} opacity={0.38} preserveAspectRatio="none" />
            {CONFLICTS.map((c) => (
              <ConflictMark key={c.id} conflict={c} active={c.id === selected.id} onSelect={onSelect} />
            ))}
            <defs>
              {/* Dark halo so gold crests read on any terrain */}
              <radialGradient id="crest-halo">
                <stop offset="0%" stopColor="#04070E" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#04070E" stopOpacity={0} />
              </radialGradient>
              <filter id="crest-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="22" />
              </filter>
            </defs>
            {REGIONS.map((r) => {
              const involved = selected.regions.includes(r.id);
              const above = LABEL_ABOVE.has(r.id);
              const x = r.map.x + (NUDGE[r.id] ?? 0);
              const y = r.map.y;
              return (
                <g key={r.id} opacity={involved ? 1 : 0.5} style={{ transition: 'opacity 300ms' }}>
                  <circle cx={x} cy={y} r={CREST * 0.85} fill="url(#crest-halo)" />
                  {involved && <circle cx={x + ((CREST_INK_DX[r.id] ?? 0) / 100) * CREST} cy={y} r={CREST * 0.45} fill={r.color} opacity={0.6} filter="url(#crest-glow)" />}
                  <image
                    href={crest(r.id)}
                    x={x - CREST / 2}
                    y={y - CREST / 2}
                    width={CREST}
                    height={CREST}
                    preserveAspectRatio="xMidYMid meet"
                  />
                  <text
                    x={x}
                    y={above ? y - CREST / 2 - 16 : y + CREST / 2 + 52}
                    textAnchor="middle"
                    fontSize={involved ? 60 : 46}
                    fontWeight={involved ? 700 : 500}
                    fill="#E8EDF4"
                    stroke="#04070E"
                    strokeWidth={12}
                    paintOrder="stroke"
                  >
                    {r.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        {/* Legend */}
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {(Object.keys(KIND) as ConflictKind[]).map((k) => (
            <li key={k} className="flex items-center gap-2 text-caption text-text-muted">
              <span className="h-0.5 w-6" style={{ background: KIND[k].color }} />
              {KIND[k].label}
            </li>
          ))}
        </ul>
      </div>

      {/* Conflict list + detail */}
      <div>
        <ul role="radiogroup" aria-label="갈등 선택" className="mb-6 flex flex-wrap gap-2">
          {CONFLICTS.map((c) => {
            const active = c.id === selected.id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelect(c.id)}
                  style={{ '--kind': KIND[c.kind].color } as CSSProperties}
                  className={cn(
                    'rounded-sm border px-3 py-1.5 text-caption transition-colors',
                    active
                      ? 'border-[var(--kind)] bg-[color-mix(in_srgb,var(--kind)_15%,transparent)] text-text'
                      : 'border-border bg-bg/40 text-text-secondary hover:border-border-strong hover:text-text',
                  )}
                >
                  {c.title}
                </button>
              </li>
            );
          })}
        </ul>

        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={selected.id}
            id={`conflict-${selected.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE_CINEMATIC }}
            className="rounded-lg border border-border bg-surface p-5 md:p-6"
          >
            <p className="eyebrow" style={{ color: KIND[selected.kind].color }}>
              {KIND[selected.kind].label} · {selected.titleEn}
            </p>
            <h3 className="mt-2 text-heading-lg text-text">{selected.title}</h3>

            <div className="mt-5 space-y-4">
              {selected.quotes.map((q, i) => (
                <QuoteBlock key={i} quote={q} color={KIND[selected.kind].color} />
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {selected.regions.map((id) => {
                const r = getRegion(id);
                return (
                  r && (
                    <button key={id} type="button" onClick={() => onOpenRegion(id)} className={CHIP}>
                      <span className="h-2 w-2 rotate-45" style={{ background: r.color }} />
                      {r.name}
                    </button>
                  )
                );
              })}
              {selected.champions.map((id) => {
                const c = getChampion(id);
                return (
                  c && (
                    <button key={id} type="button" onClick={() => onOpenChampion(id)} className={CHIP}>
                      {c.name}
                    </button>
                  )
                );
              })}
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </div>
  );
}

const CHIP =
  'inline-flex items-center gap-1.5 rounded-sm border border-border bg-bg/40 px-2.5 py-1 text-caption text-text-secondary transition-colors hover:border-border-strong hover:text-text';

/** A line between two regions, or a ring around one region; clickable. */
function ConflictMark({ conflict, active, onSelect }: { conflict: Conflict; active: boolean; onSelect: (id: string) => void }) {
  const style = KIND[conflict.kind];
  // Where each crest is drawn (Piltover / Zaun are spread apart), so marks line up with the crests.
  const points = conflict.regions
    .map((id) => {
      const p = getRegion(id)?.map;
      return p && { x: p.x + (NUDGE[id] ?? 0), y: p.y };
    })
    .filter((p): p is { x: number; y: number } => Boolean(p));
  const common = {
    stroke: style.color,
    strokeWidth: active ? 16 : 8,
    strokeDasharray: style.dash ? style.dash.split(' ').map((n) => Number(n) * 2).join(' ') : undefined,
    strokeLinecap: 'round' as const,
    opacity: active ? 1 : 0.35,
    fill: 'none',
    style: { cursor: 'pointer', transition: 'opacity 300ms, stroke-width 300ms' } as CSSProperties,
    onClick: () => onSelect(conflict.id),
  };

  const [a, b] = points;
  if (a && b && Math.hypot(b.x - a.x, b.y - a.y) > NEAR) {
    // Gentle arc between the two pins.
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.25;
    return (
      <g>
        <path d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} {...common}>
          <title>{conflict.title}</title>
        </path>
        {/* wide invisible hit area */}
        <path d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} stroke="transparent" strokeWidth={40} fill="none" onClick={() => onSelect(conflict.id)} style={{ cursor: 'pointer' }} />
      </g>
    );
  }
  // One region, or regions sharing a spot: a ring around them.
  if (!a) return null;
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  // Wide enough to clear every crest it surrounds.
  const spread = Math.max(...points.map((p) => Math.hypot(p.x - cx, p.y - cy)));
  return (
    <circle cx={cx} cy={cy} r={spread + (active ? 96 : 80)} {...common}>
      <title>{conflict.title}</title>
    </circle>
  );
}
