import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface ExpandableProps {
  /** Always visible. */
  preview: ReactNode;
  /** Shown after the "more" button. */
  rest: ReactNode;
  /** Whether there is anything beyond the preview; without it no button is shown. */
  hasMore: boolean;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
}

/** Keeps long official text readable: shows the start, the rest on demand. */
export function Expandable({ preview, rest, hasMore, moreLabel = '더 보기', lessLabel = '접기', className }: ExpandableProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      {preview}
      {hasMore && open && rest}
      {hasMore && (
        <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex items-center gap-1 text-caption font-medium text-text-secondary transition-colors hover:text-text"
        >
          {open ? lessLabel : moreLabel}
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
        </button>
        </div>
      )}
    </div>
  );
}
