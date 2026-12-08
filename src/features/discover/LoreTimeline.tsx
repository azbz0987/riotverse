import { AnimatePresence, motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { cn } from '@/lib/cn';
import { getChampion } from '@/lib/champions';
import { TIMELINE, getRegion } from '@/lib/regions';
import { QuoteBlock } from './QuoteBlock';

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenRegion: (id: string) => void;
  onOpenChampion: (id: string) => void;
}

const ALL_EVENTS = TIMELINE.flatMap((era) => era.events.map((event) => ({ era, event })));

/**
 * "LORE TIMELINE": eras in the order the sources give them, events as stops on a line.
 * Selecting an event shows its official quotes, regions and champions. Eras whose events
 * have no stated order say so instead of implying one.
 */
export function LoreTimeline({ selectedId, onSelect, onOpenRegion, onOpenChampion }: Props) {
  const current = ALL_EVENTS.find((e) => e.event.id === selectedId) ?? ALL_EVENTS[0]!;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
      {/* Line */}
      <ol className="relative border-l border-border-strong pl-6 md:pl-8">
        {TIMELINE.map((era) => (
          <li key={era.era} className="pb-8 last:pb-0">
            <span aria-hidden className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rotate-45 border-2 border-primary bg-bg" />
            <p className="font-display text-display-sm uppercase text-text">{era.era}</p>
            <p className="text-caption text-text-muted">
              {era.eraEn}
              {era.note && <span className="ml-2 text-text-muted/80">· {era.note}</span>}
            </p>
            <ul className={cn('mt-3 flex flex-col gap-1.5', !era.ordered && 'border-l border-dashed border-border pl-3')}>
              {era.events.map((e) => {
                const active = e.id === current.event.id;
                const color = getRegion(e.regions[0])?.color;
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(e.id)}
                      aria-pressed={active}
                      style={{ '--region': color } as CSSProperties}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-sm border px-3 py-2 text-left text-body-sm transition-colors',
                        active
                          ? 'border-[var(--region)] bg-[color-mix(in_srgb,var(--region)_14%,transparent)] text-text'
                          : 'border-transparent text-text-secondary hover:border-border hover:text-text',
                      )}
                    >
                      <span className="h-2 w-2 shrink-0 rotate-45" style={{ background: color }} />
                      {e.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>

      {/* Detail */}
      <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={current.event.id}
            id={`event-${current.event.id}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE_CINEMATIC }}
            className="overflow-hidden rounded-lg border border-border bg-surface"
          >
            {(() => {
              const img = getRegion(current.event.regions[0])?.image;
              return img ? <img src={img} alt="" className="aspect-[21/9] w-full object-cover opacity-80" /> : null;
            })()}
            <div className="p-5 md:p-6">
              <p className="eyebrow">{current.era.era} · {current.era.eraEn}</p>
              <h3 className="mt-2 text-heading-lg text-text">{current.event.title}</h3>
              <div className="mt-5 space-y-4">
                {current.event.quotes.map((q, i) => (
                  <QuoteBlock key={i} quote={q} color={getRegion(current.event.regions[0])?.color} />
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {current.event.regions.map((id) => {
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
                {current.event.champions.map((id) => {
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
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </div>
  );
}

const CHIP =
  'inline-flex items-center gap-1.5 rounded-sm border border-border bg-bg/40 px-2.5 py-1 text-caption text-text-secondary transition-colors hover:border-border-strong hover:text-text';
