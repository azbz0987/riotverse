import { ArrowUpDown, RotateCcw } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ChampionCard } from '@/components/champion/ChampionCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterTab, type FilterOption } from '@/components/ui/FilterTab';
import { PositionIcon } from '@/components/ui/PositionIcon';
import { LoadMoreButton } from '@/components/ui/LoadMoreButton';
import { SearchBar } from '@/components/ui/SearchBar';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Select } from '@/components/ui/Select';
import { useChampionFilters } from '@/features/champions/useChampionFilters';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useCardGridColumns } from '@/hooks/useMediaQuery';
import { CHAMPIONS, DATA_VERSION, SORT_OPTIONS, countByRole, queryChampions, type RoleFilter } from '@/lib/champions';
import { ROLES, ROLE_LABEL, type Role } from '@/types/champion';

/** Phone labels for the longest positions, so the 3-column filter grid fits. */
const ROLE_FILTER_SHORT: Partial<Record<Role, string>> = { jungle: 'JUG', support: 'SUP' };

/** Cards in the first rows load eagerly; the rest lazy-load as you scroll. */
const EAGER_CARDS = 10;
/** About this many cards per "더 보기" step, rounded to whole grid rows (5 cols → 15, 4 → 16, 3 → 15, 2 → 16). */
const TARGET_PAGE_SIZE = 15;
/** Remembers how many pages were opened, so coming back from a detail page restores the list and scroll. */
const PAGES_KEY = 'riotverse:champions:pages';

function readPages(filterKey: string): number {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PAGES_KEY) ?? 'null') as { key: string; pages: number } | null;
    return saved?.key === filterKey && saved.pages > 0 ? saved.pages : 1;
  } catch {
    return 1;
  }
}

export function ChampionsPage() {
  useDocumentTitle('Champions');
  const { query, role, sort, setQuery, setRole, setSort, reset, isFiltered } = useChampionFilters();

  // Keep typing responsive: the grid re-renders with the deferred value.
  const deferredQuery = useDeferredValue(query);

  const results = useMemo(
    () => queryChampions(CHAMPIONS, { query: deferredQuery, role, sort }),
    [deferredQuery, role, sort],
  );

  // Paging: whole rows of ~15 cards; resets when the search / filter / sort changes.
  const columns = useCardGridColumns();
  const pageSize = columns * Math.max(1, Math.round(TARGET_PAGE_SIZE / columns));
  const filterKey = `${deferredQuery}|${role}|${sort}`;
  const [paging, setPaging] = useState(() => ({ key: filterKey, pages: readPages(filterKey) }));
  const pages = paging.key === filterKey ? paging.pages : 1;
  const shown = results.slice(0, pages * pageSize);

  useEffect(() => {
    try {
      sessionStorage.setItem(PAGES_KEY, JSON.stringify({ key: filterKey, pages }));
    } catch {
      // Storage blocked: paging still works, it just is not restored.
    }
  }, [filterKey, pages]);

  const roleOptions = useMemo<FilterOption<RoleFilter>[]>(() => {
    const counts = countByRole(CHAMPIONS, deferredQuery);
    return [
      { value: 'all', label: 'ALL', count: counts.all },
      ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r], shortLabel: ROLE_FILTER_SHORT[r], icon: <PositionIcon role={r} />, count: counts[r] })),
    ];
  }, [deferredQuery]);

  return (
    <div className="pb-section">
      {/* Title */}
      <header className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(var(--color-primary)/0.12),transparent_60%)]"
        />
        <div className="container-page relative py-14 md:py-20">
          <SectionTitle
            as="h1"
            size="lg"
            eyebrow="Runeterra Roster"
            title="Champions"
            description={`룬테라의 운명을 쥔 ${CHAMPIONS.length}명의 챔피언`}
          />
        </div>
      </header>

      {/* Toolbar: sticky on tablet and up so filters stay reachable while scrolling */}
      <div className="border-b border-border bg-bg/85 backdrop-blur-xl md:sticky md:top-header md:z-10">
        <div className="container-page flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:gap-4">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="챔피언 이름, 칭호, 초성 검색"
            label="챔피언 검색"
            resultCount={results.length}
            className="lg:max-w-[18rem] xl:max-w-sm"
          />
          <FilterTab label="포지션 필터" options={roleOptions} value={role} onChange={setRole} />
        </div>
      </div>

      {/* Results */}
      <section aria-labelledby="champion-list-title" className="container-page pt-6 md:pt-8">
        <h2 id="champion-list-title" className="sr-only">
          챔피언 목록
        </h2>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1">
            <p className="whitespace-nowrap text-body-sm text-text-secondary">
              <span className="text-data font-semibold text-text">{results.length}</span>명의 챔피언
            </p>
            {isFiltered && (
              <Button variant="ghost" size="sm" leftIcon={<RotateCcw />} onClick={reset} className="px-2.5">
                초기화
              </Button>
            )}
          </div>
          <Select
            label="정렬"
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            icon={<ArrowUpDown />}
            className="w-[9.75rem] shrink-0 md:w-44"
          />
        </div>

        {results.length > 0 ? (
          <>
            <ul className="grid-cards">
              {shown.map((champion, i) => (
                <li key={champion.id}>
                  <ChampionCard
                    champion={champion}
                    priority={i < EAGER_CARDS}
                  />
                </li>
              ))}
            </ul>
            <LoadMoreButton
              shown={shown.length}
              total={results.length}
              label="챔피언 더 보기"
              onClick={() => setPaging({ key: filterKey, pages: pages + 1 })}
            />
          </>
        ) : (
          <EmptyState
            title="조건에 맞는 챔피언 없음"
            description="검색어 변경 또는 포지션 필터 초기화"
            action={
              <Button variant="secondary" size="sm" leftIcon={<RotateCcw />} onClick={reset}>
                필터 초기화
              </Button>
            }
          />
        )}

        <p className="mt-10 text-caption text-text-muted">
          챔피언 데이터: Riot Games Data Dragon <span className="text-data">{DATA_VERSION}</span> · 포지션은 RIOTVERSE가
          정리한 주 포지션 기준
        </p>
      </section>
    </div>
  );
}
