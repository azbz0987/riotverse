/**
 * Downloads and decodes an image ahead of time, so an animation that shows it
 * (e.g. a slide fade) starts with the picture ready instead of fading in a blank
 * and popping the image in late. One request per URL; repeated calls share it.
 * Never rejects: a failed image resolves too, so callers are never stuck.
 */
const cache = new Map<string, Promise<void>>();

export function preloadImage(url: string): Promise<void> {
  let pending = cache.get(url);
  if (!pending) {
    pending = new Promise<void>((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        // decode() finishes the work the browser would otherwise do on first paint.
        img.decode().then(resolve, resolve);
      };
      img.onerror = () => resolve();
      img.src = url;
    });
    cache.set(url, pending);
  }
  return pending;
}

/** preloadImage with an upper bound, so a very slow network never freezes the UI. */
export function preloadImageWithin(url: string, ms: number): Promise<void> {
  return Promise.race([preloadImage(url), new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}
