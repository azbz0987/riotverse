import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DraftLabPromo } from '@/features/home/DraftLabPromo';
import { FeaturedChampions } from '@/features/home/FeaturedChampions';
import { HomeHero } from '@/features/home/HomeHero';
import { PositionSection } from '@/features/home/PositionSection';
import { SkinSlider } from '@/features/home/SkinSlider';
import { WorldSection } from '@/features/home/WorldSection';

/** Main page in header-menu order: hero → champions (featured, positions) → skins → discover → AI Draft Lab. */
export function HomePage() {
  useDocumentTitle();

  return (
    <div className="pb-section">
      <HomeHero nextId="featured" />
      <FeaturedChampions id="featured" />
      <PositionSection />
      <SkinSlider />
      <WorldSection />
      <DraftLabPromo />
    </div>
  );
}
