import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DraftLabPromo } from '@/features/home/DraftLabPromo';
import { FeaturedChampions } from '@/features/home/FeaturedChampions';
import { HomeHero } from '@/features/home/HomeHero';
import { PositionSection } from '@/features/home/PositionSection';
import { SkinSlider } from '@/features/home/SkinSlider';
import { WorldSection } from '@/features/home/WorldSection';

/** Main page in header-menu order: hero → champions (featured, positions) → discover → AI Draft Lab → skin gallery last. */
export function HomePage() {
  useDocumentTitle();

  return (
    <div className="pb-section">
      <HomeHero nextId="featured" />
      <FeaturedChampions id="featured" />
      <PositionSection />
      <WorldSection />
      <DraftLabPromo />
      <SkinSlider />
    </div>
  );
}
