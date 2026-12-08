import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchBar } from '@/components/ui/SearchBar';
import { normalize } from '@/lib/champions';
import { REGIONS } from '@/lib/regions';
import { RegionCard } from './RegionCard';

/** "지역별 세계관 탐색": the twelve regions as image cards, searchable by Korean or English name. */
export function RegionsExplorer({ onOpenRegion }: { onOpenRegion: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const q = normalize(query);
    return q ? REGIONS.filter((r) => normalize(`${r.name}|${r.nameEn}|${r.id}`).includes(q)) : REGIONS;
  }, [query]);

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <p className="text-body-sm text-text-secondary">
          <span className="text-data font-semibold text-text">{results.length}</span>개 지역 · 카드를 누르면 지역 아카이브가 열려요.
        </p>
        <SearchBar
          value={query}
          onChange={setQuery}
          label="지역 검색"
          placeholder="지역 이름 검색 (예: 아이오니아, Zaun)"
          resultCount={results.length}
          className="md:max-w-sm"
        />
      </div>
      {results.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4 xl:gap-6">
          {results.map((r) => (
            <li key={r.id}>
              <RegionCard region={r} index={REGIONS.indexOf(r)} active={false} onSelect={onOpenRegion} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="찾는 지역이 없어요" description="한글 또는 영문 지역 이름으로 검색해 보세요." />
      )}
    </>
  );
}
