import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { FeaturedChampions } from '@/features/home/FeaturedChampions';
import { HomeHero } from '@/features/home/HomeHero';
import { PositionSection } from '@/features/home/PositionSection';
import { SkinSlider } from '@/features/home/SkinSlider';
import { WorldSection } from '@/features/home/WorldSection';

/** Main page: hero → featured champions → positions → world → skins. */
export function HomePage() {
  useDocumentTitle();

  return (
    <div className="pb-section">
      <HomeHero nextId="featured" />
      <FeaturedChampions id="featured" />
      <PositionSection />
      <WorldSection />
      <SkinSlider />
    </div>
  );
}
