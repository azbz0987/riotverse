import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DraftLabPromo } from '@/features/home/DraftLabPromo';
import { FeaturedChampions } from '@/features/home/FeaturedChampions';
import { HomeHero } from '@/features/home/HomeHero';
import { PositionSection } from '@/features/home/PositionSection';
import { SkinSlider } from '@/features/home/SkinSlider';
import { WorldSection } from '@/features/home/WorldSection';

/** Main page: hero → featured champions → positions → AI Draft Lab → world → skins. */
export function HomePage() {
  useDocumentTitle();

  return (
    <div className="pb-section">
      <HomeHero nextId="featured" />
      <FeaturedChampions id="featured" />
      <PositionSection />
      <DraftLabPromo />
      <WorldSection />
      <SkinSlider />
    </div>
  );
}
