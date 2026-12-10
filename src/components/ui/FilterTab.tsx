import { motion } from 'framer-motion';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { transition } from '@/components/motion/tokens';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  /** Phones (below md) show this instead of `label` when given. */
  shortLabel?: string;
  icon?: ReactNode;
  count?: number;
}

interface FilterTabProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the group, e.g. "포지션 필터". */
  label: string;
  className?: string;
}

/**
 * Single-select filter tabs (e.g. positions). Phones: 3-column grid so every option shows; md+: one row.
 * The active pill slides between options with a shared layout animation.
 */
export function FilterTab<T extends string>({ options, value, onChange, label, className }: FilterTabProps<T>) {
  const groupId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);

  // On narrow screens the tabs scroll sideways: keep the active one in view.
  // Only the horizontal scroll position changes, never the page's.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const active = scroller?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!scroller || !active || scroller.scrollWidth <= scroller.clientWidth) return;
    const target = active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [value]);

  return (
    <div
      ref={scrollerRef}
      role="radiogroup"
      aria-label={label}
      className={cn(
        'relative flex gap-1 md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      {/* Phones: every option visible in a 3-column grid (no hidden, swipe-only options). md+: one row. */}
      <div className="grid w-full grid-cols-3 gap-1 rounded-lg border border-border bg-surface/70 p-1 md:flex md:w-auto md:shrink-0">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'relative inline-flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-md px-1.5 text-body-sm font-medium transition-colors duration-base md:h-9 md:shrink-0 md:justify-start md:gap-2 md:px-3 xl:px-4',
                active ? 'text-text-inverse' : 'text-text-secondary hover:bg-surface-overlay/60 hover:text-text',
              )}
            >
              {active && (
                <motion.span
                  layoutId={`filter-pill-${groupId}`}
                  transition={transition.base}
                  className="absolute inset-0 rounded-md bg-primary"
                />
              )}
              {option.icon && <span className="relative [&>svg]:h-4 [&>svg]:w-4">{option.icon}</span>}
              {option.shortLabel ? (
                <span className="relative">
                  <span aria-hidden className="md:hidden">{option.shortLabel}</span>
                  <span className="sr-only md:not-sr-only">{option.label}</span>
                </span>
              ) : (
                <span className="relative">{option.label}</span>
              )}
              {option.count !== undefined && (
                <span
                  className={cn(
                    'text-data relative text-data-sm',
                    active ? 'text-text-inverse/70' : 'text-text-muted',
                  )}
                >
                  {option.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
