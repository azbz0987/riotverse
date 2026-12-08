import { sourceLabel } from '@/lib/regions';
import type { Quote } from '@/types/region';

/** An official quote with its source, as used by factions, conflicts and the timeline. */
export function QuoteBlock({ quote, color }: { quote: Quote; color?: string }) {
  return (
    <figure className="border-l-2 pl-4" style={{ borderColor: color ?? 'rgb(var(--color-primary))' }}>
      <blockquote className="text-body-sm text-text-secondary">“{quote.text}”</blockquote>
      <figcaption className="mt-1.5 text-[13px] text-text-muted">{sourceLabel(quote.source)}</figcaption>
    </figure>
  );
}
