import { useDeferredValue, useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { FilterTab, type FilterOption } from '@/components/ui/FilterTab';
import { PositionIcon } from '@/components/ui/PositionIcon';
import { SearchBar } from '@/components/ui/SearchBar';
import { CHAMPIONS, queryChampions, type RoleFilter } from '@/lib/champions';
import { championIcon } from '@/lib/ddragon';
import { cn } from '@/lib/cn';
import { ROLES } from '@/types/champion';
import type { DraftStep, TeamDraft, Team } from '../draft';
import { TEAM_STYLE } from '../teamStyle';
import { POSITION_SHORT } from './TeamPanel';

interface ChampionPickerProps {
  step: DraftStep | undefined;
  teams: Record<Team, TeamDraft>;
  unavailable: Set<string>;
  disabled: boolean;
  onSelect: (id: string) => void;
}

const ROLE_OPTIONS: FilterOption<RoleFilter>[] = [
  { value: 'all', label: '전체' },
  ...ROLES.map((r) => ({ value: r as RoleFilter, label: POSITION_SHORT[r], icon: <PositionIcon role={r} /> })),
];

export function ChampionPicker({ step, teams, unavailable, disabled, onSelect }: ChampionPickerProps) {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<RoleFilter>('all');
  const deferred = useDeferredValue(query);
  const results = useMemo(() => queryChampions(CHAMPIONS, { query: deferred, role, sort: 'name' }), [deferred, role]);

  /** "BAN" / "BLUE" / "RED" tag for champions already used in the draft. */
  const usedAs = useMemo(() => {
    const m = new Map<string, 'ban' | Team>();
    (['blue', 'red'] as const).forEach((t) => {
      teams[t].bans.forEach((id) => id && m.set(id, 'ban'));
      teams[t].picks.forEach((p) => p && m.set(p.id, t));
    });
    return m;
  }, [teams]);

  const accent = step ? TEAM_STYLE[step.team] : null;

  return (
    <section aria-label="챔피언 선택" className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-3">
        <SearchBar value={query} onChange={setQuery} placeholder="챔피언 이름, 초성 검색" label="챔피언 검색" resultCount={results.length} />
        <FilterTab label="포지션 필터" options={ROLE_OPTIONS} value={role} onChange={setRole} />
      </div>

      {results.length ? (
        <ul className="grid max-h-[26rem] grid-cols-4 content-start gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-6 md:max-h-[30rem] md:grid-cols-7 lg:max-h-none lg:min-h-0 lg:flex-1 lg:grid-cols-5 xl:grid-cols-7">
          {results.map((c) => {
            const used = usedAs.get(c.id);
            const blocked = unavailable.has(c.id) || disabled;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() => onSelect(c.id)}
                  aria-label={`${c.name}${used ? (used === 'ban' ? ' (밴됨)' : ' (선택됨)') : ''}`}
                  className={cn(
                    'group flex w-full flex-col items-center gap-1 rounded-md p-1 text-center transition-colors duration-base',
                    blocked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-raised focus-visible:bg-surface-raised',
                  )}
                >
                  <span
                    className={cn(
                      'relative block aspect-square w-full overflow-hidden rounded-md border transition-[border-color,box-shadow] duration-base',
                      used ? 'border-border' : 'border-border-strong/60',
                      !blocked && accent && cn('group-hover:shadow-[0_0_14px_rgb(var(--glow-rgb)/0.55)]', step!.team === 'blue' ? 'group-hover:border-info [--glow-rgb:var(--color-info)]' : 'group-hover:border-danger [--glow-rgb:var(--color-danger)]'),
                    )}
                  >
                    <img
                      src={championIcon(c.id)}
                      alt=""
                      loading="lazy"
                      className={cn(
                        'h-full w-full scale-[1.08] object-cover transition-transform duration-slow ease-cinematic',
                        !blocked && 'group-hover:scale-[1.22]',
                        used && 'opacity-35 grayscale',
                      )}
                    />
                    {used && (
                      <span
                        className={cn(
                          'absolute inset-x-0 bottom-0 py-0.5 text-[11px] font-bold tracking-wider',
                          used === 'ban' ? 'bg-danger/80 text-text' : used === 'blue' ? 'bg-info/80 text-text-inverse' : 'bg-danger/80 text-text',
                        )}
                      >
                        {used === 'ban' ? 'BAN' : used === 'blue' ? 'BLUE' : 'RED'}
                      </span>
                    )}
                  </span>
                  <span className={cn('w-full break-keep text-[12px] leading-tight max-sm:line-clamp-2 sm:line-clamp-1 sm:text-[13px]', used ? 'text-text-muted' : 'text-text-secondary group-hover:text-text')}>
                    {c.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="찾는 챔피언 없음" description="검색어 또는 포지션 필터 변경" />
      )}
    </section>
  );
}
