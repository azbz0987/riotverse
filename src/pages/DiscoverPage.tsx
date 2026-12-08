import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DiscoverHero } from '@/features/discover/DiscoverHero';
import { RegionCard } from '@/features/discover/RegionCard';
import { RegionDetail } from '@/features/discover/RegionDetail';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { REGIONS, getRegion } from '@/lib/regions';

/**
 * DISCOVER — explore Runeterra region by region.
 * The selected region lives in the URL (?region=ionia) so it can be shared, refreshed,
 * and comes back when returning from a champion page.
 */
export function DiscoverPage() {
  const [params, setParams] = useSearchParams();
  const region = getRegion(params.get('region'));
  useDocumentTitle(region ? `${region.name} · Discover` : 'Discover');

  const gridRef = useRef<HTMLElement>(null);

  const scrollTo = (selector: string) =>
    requestAnimationFrame(() =>
      document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );

  const selectRegion = useCallback(
    (id: string) => {
      setParams({ region: id }, { replace: true });
      scrollTo('#region-detail');
    },
    [setParams],
  );

  const closeRegion = () => {
    setParams({}, { replace: true });
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <DiscoverHero onStart={() => gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />

      {/* World intro — only what is verifiable; region texts below are official */}
      <section aria-label="세계관 소개" className="container-page section">
        <div className="max-w-3xl">
          <p className="eyebrow">The World</p>
          <h2 className="mt-3 font-display text-display-md uppercase text-text">A World of Many Realms</h2>
          <p className="mt-6 text-body-lg text-text-secondary">
            룬테라는 리그 오브 레전드와 그 세계관 이야기들이 펼쳐지는 세계예요. 이 페이지에서는 Riot Games 공식 유니버스에
            소개된 지역 가운데 여덟 곳을 탐험할 수 있어요.
          </p>
        </div>
      </section>

      {/* Destinations */}
      <section ref={gridRef} aria-label="지역 탐색" className="container-page scroll-mt-header pb-section">
        <div className="mb-10">
          <p className="eyebrow">Regions</p>
          <h2 className="mt-3 font-display text-display-md uppercase text-text">Choose Your Destination</h2>
          <p className="mt-3 text-body-sm text-text-secondary">탐험할 지역을 선택하세요.</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4 xl:gap-6">
          {REGIONS.map((r, i) => (
            <li key={r.id}>
              <RegionCard region={r} index={i} active={r.id === region?.id} onSelect={selectRegion} />
            </li>
          ))}
        </ul>
      </section>

      {region && <RegionDetail region={region} onSelect={selectRegion} onClose={closeRegion} />}
    </div>
  );
}
