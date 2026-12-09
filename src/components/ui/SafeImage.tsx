import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface SafeImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'onLoad' | 'onError'> {
  src: string;
  /** Classes for the placeholder shown while loading or when the image fails. */
  placeholderClassName?: string;
}

/**
 * Image that fades in once loaded and never shows the browser's broken-image icon:
 * while loading or after an error only a surface-colored placeholder is visible.
 */
export function SafeImage({ src, alt = '', className, placeholderClassName, ...rest }: SafeImageProps) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');

  return (
    <>
      {state !== 'loaded' && (
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 bg-[linear-gradient(135deg,rgb(var(--color-surface-raised)),rgb(var(--color-bg-deep)))]',
            state === 'loading' && 'animate-pulse',
            placeholderClassName,
          )}
        />
      )}
      {state !== 'error' && (
        <img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
          className={cn('transition-opacity duration-slow ease-cinematic', state === 'loaded' ? 'opacity-100' : 'opacity-0', className)}
          {...rest}
        />
      )}
    </>
  );
}
