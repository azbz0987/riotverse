import { Button } from './Button';

interface LoadMoreButtonProps {
  shown: number;
  total: number;
  onClick: () => void;
  /** Button text, e.g. "챔피언 더 보기". */
  label: string;
}

/**
 * "Show more" control for paged grids: progress count + a bordered chip button
 * (same look as the gold chip buttons used across the site).
 * Renders nothing once everything is shown.
 */
export function LoadMoreButton({ shown, total, onClick, label }: LoadMoreButtonProps) {
  if (shown >= total) return null;
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="text-data text-caption text-text-muted" aria-live="polite">
        {shown.toLocaleString('ko-KR')} / {total.toLocaleString('ko-KR')}
      </p>
      <Button variant="secondary" onClick={onClick}>
        {label}
      </Button>
    </div>
  );
}
