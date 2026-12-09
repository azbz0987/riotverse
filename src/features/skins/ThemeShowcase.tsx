import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useDragScroll } from '@/hooks/useDragScroll';
import { cn } from '@/lib/cn';
import { splashArt } from '@/lib/ddragon';
import { SHOWCASE_THEMES, SKINS } from '@/lib/skins';

const skinById = new Map(SKINS.map((s) => [s.id, s]));

interface ThemeShowcaseProps {
  activeTheme: number | null;
  onSelect: (themeId: number) => void;
  /** Title block shown on the left; the slider arrows sit on its right. */
  header: ReactNode;
}

/**
 * "스킨 테마 소개": every skin line, largest first, with its official description when there is one.
 * Each card is also a shortcut that applies that theme filter.
 *
 * The row slides with the ← / → buttons, mouse drag, touch swipe, the wheel or its scrollbar.
 * A drag never counts as a click on a card.
 */
export function ThemeShowcase({ activeTheme, onSelect, header }: ThemeShowcaseProps) {
  const { ref, dragging } = useDragScroll<HTMLUListElement>();
  const [edges, setEdges] = useState({ start: true, end: false });

  const updateEdges = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, [ref]);

  useEffect(() => {
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [updateEdges]);

  /** Moves by about one screenful of cards. */
  const slide = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 280), behavior: 'smooth' });
  };

  return (
    <div>
      <div className="mb-6 flex items-end justify-between gap-4">
        {header}
        <div className="flex shrink-0 gap-2">
          {[
            { dir: -1 as const, label: '이전 테마', Icon: ChevronLeft, disabled: edges.start },
            { dir: 1 as const, label: '다음 테마', Icon: ChevronRight, disabled: edges.end },
          ].map(({ dir, label, Icon, disabled }) => (
            <button
              key={label}
              type="button"
              onClick={() => slide(dir)}
              disabled={disabled}
              aria-label={label}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border-strong bg-surface/70 text-text transition-colors hover:border-primary hover:text-primary disabled:cursor-default disabled:opacity-35 disabled:hover:border-border-strong disabled:hover:text-text"
            >
              <Icon className="h-5 w-5" />
            </button>
          ))}
        </div>
      </div>

      <ul
        ref={ref}
        onScroll={updateEdges}
        aria-label="스킨 테마"
        className={cn(
          // Exactly the content width (no bleed into the page gutters), so the scrollbar
          // is as long as the row it scrolls.
          'scrollbar-gold relative flex gap-4 overflow-x-auto pb-3 md:gap-5',
          // Snapping would fight the pointer while dragging; it re-aligns on release.
          dragging ? 'cursor-grabbing' : 'snap-x snap-mandatory cursor-grab',
        )}
      >
        {SHOWCASE_THEMES.map((theme) => {
          const cover = theme.cover ? skinById.get(theme.cover) : undefined;
          const active = theme.id === activeTheme;
          return (
            // Mobile: fixed width so the next card peeks in (swipe hint).
            // Tablet / PC: 2 / 3 / 4 cards fill the row exactly — never a half-cut card at the edge.
            <li
              key={theme.id}
              className="w-[17rem] shrink-0 snap-start md:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]"
            >
              <button
                type="button"
                onClick={() => onSelect(theme.id)}
                aria-pressed={active}
                className={cn(
                  'group relative flex h-full w-full flex-col overflow-hidden rounded-lg border bg-surface text-left transition-[border-color,box-shadow] duration-base',
                  dragging ? 'cursor-grabbing' : 'cursor-pointer',
                  active ? 'border-primary shadow-glow-primary' : 'border-border hover:border-primary/60',
                )}
              >
                <span className="relative block aspect-[16/9] overflow-hidden">
                  {cover && (
                    <img
                      src={splashArt(cover.championId, cover.num)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-105"
                    />
                  )}
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
                  <span className="text-data absolute right-3 top-3 rounded-sm bg-bg/60 px-2 py-0.5 text-data-sm text-text backdrop-blur-md">
                    {theme.count}종
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-2 p-4 pt-1">
                  <span className="text-heading-sm text-text">{theme.name}</span>
                  {theme.description && (
                    <span className="hidden text-body-sm text-text-secondary md:line-clamp-3">{theme.description}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
