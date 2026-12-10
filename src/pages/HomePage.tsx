import { lazy, Suspense } from 'react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DraftLabPromo } from '@/features/home/DraftLabPromo';
import { FeaturedChampions } from '@/features/home/FeaturedChampions';
import { HomeHero } from '@/features/home/HomeHero';
import { PositionSection } from '@/features/home/PositionSection';

// Below the fold and data-heavy (full region and skin lists): loaded after the first screen.
const WorldSection = lazy(() => import('@/features/home/WorldSection').then((m) => ({ default: m.WorldSection })));
const SkinSlider = lazy(() => import('@/features/home/SkinSlider').then((m) => ({ default: m.SkinSlider })));

/** Holds the space of a lazy section while its chunk loads, so the page does not jump. */
const SectionSlot = () => <div aria-hidden className="min-h-[40rem]" />;

/** Main page in header-menu order: hero → champions (featured, positions) → discover → AI Draft Lab → skin gallery last. */
export function HomePage() {
  useDocumentTitle();

  return (
    <div className="pb-section [--section-gap:var(--section-gap-home)]">
      <HomeHero nextId="featured" />
      <FeaturedChampions id="featured" />
      <PositionSection />
      <Suspense fallback={<SectionSlot />}>
        <WorldSection />
      </Suspense>
      <DraftLabPromo />
      <Suspense fallback={<SectionSlot />}>
        <SkinSlider />
      </Suspense>
    </div>
  );
}
