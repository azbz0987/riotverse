import { useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DiscoverHero } from '@/features/discover/DiscoverHero';
import { RegionCard } from '@/features/discover/RegionCard';
import { RegionDetail } from '@/features/discover/RegionDetail';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { REGIONS, TOTAL_REGION_CHAMPIONS, UNIVERSE_SOURCE, getRegion } from '@/lib/regions';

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
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="eyebrow">The World</p>
            <h2 className="mt-3 font-display text-display-md uppercase text-text">A World of Many Realms</h2>
            <div className="mt-6 space-y-4 text-body-lg text-text-secondary">
              <p>
                룬테라는 리그 오브 레전드와 그 세계관 이야기들이 펼쳐지는 세계예요. 이 페이지에서는 Riot Games 공식
                유니버스에 소개된 지역 가운데 여덟 곳을 탐험할 수 있어요.
              </p>
              <p>
                각 지역의 소개 글과 소속 챔피언 목록은 공식 유니버스의 내용을 그대로 옮겼어요. 지역을 고르면 그곳의 영상과
                이야기, 그리고 그 땅의 챔피언들을 만날 수 있어요.
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border">
            {[
              { label: '탐험할 지역', value: REGIONS.length },
              { label: '소속 챔피언', value: TOTAL_REGION_CHAMPIONS },
            ].map((s) => (
              <div key={s.label} className="bg-surface p-6">
                <dt className="text-caption text-text-muted">{s.label}</dt>
                <dd className="text-data mt-1 text-data-lg text-text">{s.value}</dd>
              </div>
            ))}
            <div className="col-span-2 bg-surface p-6">
              <dt className="text-caption text-text-muted">출처</dt>
              <dd className="mt-1 text-body-sm">
                <a href={UNIVERSE_SOURCE} target="_blank" rel="noreferrer" className="text-accent hover:text-accent-hover">
                  League of Legends 공식 유니버스
                </a>
              </dd>
            </div>
          </dl>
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
