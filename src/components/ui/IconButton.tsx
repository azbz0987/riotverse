import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; the button shows only its icon. */
  label: string;
  children: ReactNode;
}

/** Round icon-only button (slider arrows). Same look as the skin gallery's stage arrows. */
export function IconButton({ label, children, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-text/20 bg-bg/60 text-text backdrop-blur-md transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-30 [&>svg]:h-5 [&>svg]:w-5',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
