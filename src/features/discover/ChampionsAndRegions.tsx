import { useMemo, useState, type CSSProperties } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchBar } from '@/components/ui/SearchBar';
import { LoadMoreButton } from '@/components/ui/LoadMoreButton';
import { cn } from '@/lib/cn';
import { matchesQuery } from '@/lib/champions';
import { championIcon } from '@/lib/ddragon';
import { REGIONS, REGION_CHAMPIONS, championRegions } from '@/lib/regions';

const PAGE = 32;

interface Props {
  onOpenChampion: (id: string) => void;
}

/**
 * "CHAMPIONS & REGIONS": every champion the Universe places in one of the twelve regions,
 * filterable by region and searchable by name. A portrait opens the champion's official story.
 */
export function ChampionsAndRegions({ onOpenChampion }: Props) {
  const [region, setRegion] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);

  const results = useMemo(
    () =>
      REGION_CHAMPIONS.filter(
        (c) => (region === 'all' || championRegions(c.id).some((r) => r.id === region)) && matchesQuery(c, query),
      ),
    [region, query],
  );

  const choose = (id: string) => {
    setRegion(id);
    setVisible(PAGE);
  };

  return (
    <>
      <div className="mb-6 flex flex-col gap-4">
        <SearchBar
          value={query}
          onChange={(v) => {
            setQuery(v);
            setVisible(PAGE);
          }}
          label="챔피언 검색"
          placeholder="챔피언 이름, 칭호, 초성 검색"
          resultCount={results.length}
          className="md:max-w-sm"
        />
        <div role="radiogroup" aria-label="지역 필터" className="flex flex-wrap gap-2">
          {[{ id: 'all', name: '전체', color: undefined as string | undefined }, ...REGIONS].map((r) => {
            const active = region === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => choose(r.id)}
                style={{ '--region': r.color ?? 'rgb(var(--color-primary))' } as CSSProperties}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-caption transition-colors',
                  active
                    ? 'border-[var(--region)] bg-[color-mix(in_srgb,var(--region)_18%,transparent)] text-text'
                    : 'border-border bg-bg/40 text-text-secondary hover:border-border-strong hover:text-text',
                )}
              >
                {r.color && <span className="h-2 w-2 rotate-45" style={{ background: r.color }} />}
                {r.name}
              </button>
            );
          })}
        </div>
      </div>

      {results.length > 0 ? (
        <>
          <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
            {results.slice(0, visible).map((c) => {
              const home = championRegions(c.id)[0];
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onOpenChampion(c.id)}
                    aria-label={`${c.name} 배경 스토리`}
                    style={{ '--region': home?.color } as CSSProperties}
                    className="group flex w-full flex-col items-center gap-1.5"
                  >
                    <span className="relative block w-full">
                      <img
                        src={championIcon(c.id)}
                        alt=""
                        loading="lazy"
                        className="aspect-square w-full rounded-md border-2 border-border object-cover transition-[border-color,transform] duration-base group-hover:-translate-y-0.5 group-hover:border-[var(--region)]"
                      />
                      <span
                        aria-hidden
                        className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border border-bg"
                        style={{ background: home?.color }}
                      />
                    </span>
                    <span className="line-clamp-2 w-full break-keep text-center text-[13px] leading-tight text-text-secondary group-hover:text-text">
                      {c.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <LoadMoreButton
            shown={Math.min(visible, results.length)}
            total={results.length}
            label="챔피언 더 보기"
            onClick={() => setVisible((v) => v + PAGE)}
          />
        </>
      ) : (
        <EmptyState title="조건에 맞는 챔피언이 없어요" description="다른 이름으로 검색하거나 지역 필터를 바꿔 보세요." />
      )}
    </>
  );
}
