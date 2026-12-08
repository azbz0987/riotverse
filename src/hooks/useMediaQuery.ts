import { useEffect, useState } from 'react';

/** Live result of a CSS media query, e.g. useMediaQuery('(min-width: 1024px)'). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/**
 * Number of columns `.grid-cards` currently shows — must mirror src/styles/index.css:
 * 2 (mobile) · 3 (md ≥ 768) · 4 (lg ≥ 1024) · 5 (xl ≥ 1440).
 */
export function useCardGridColumns(): number {
  const md = useMediaQuery('(min-width: 768px)');
  const lg = useMediaQuery('(min-width: 1024px)');
  const xl = useMediaQuery('(min-width: 1440px)');
  return xl ? 5 : lg ? 4 : md ? 3 : 2;
}
