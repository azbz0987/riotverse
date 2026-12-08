import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Last scroll position per history entry (location.key). */
const positions = new Map<string, number>();

/**
 * Scroll handling between pages:
 * - moving to a new page (link click) starts at the top;
 * - Back / Forward returns to where that page was left, restored by us *after* the page has
 *   rendered (the browser's own restoration runs too early in a single-page app and gets
 *   clamped by the previous, shorter page);
 * - query-only changes (typing in a search box, changing a filter) never move the page.
 */
export function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const keyRef = useRef(location.key);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  // Keep the current entry's position up to date while the user scrolls.
  // Stored synchronously (a Map write is cheap): deferring it could record the position
  // under the *next* page's key if a navigation happens in between.
  useEffect(() => {
    const onScroll = () => positions.set(keyRef.current, window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    keyRef.current = location.key;
  }, [location.key]);

  // Page changes only (pathname), not query changes.
  useLayoutEffect(() => {
    const saved = navigationType === 'POP' ? positions.get(location.key) : undefined;
    if (saved === undefined) {
      window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, saved);
    // Once more after layout settles (fonts, images with reserved space).
    const frame = requestAnimationFrame(() => window.scrollTo(0, saved));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on page change only
  }, [location.pathname]);

  return null;
}
