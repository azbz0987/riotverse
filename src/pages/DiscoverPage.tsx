import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Reveal } from '@/components/motion/Reveal';
import { ArchiveModal, type ArchiveTarget } from '@/features/discover/ArchiveModal';
import { ChampionsAndRegions } from '@/features/discover/ChampionsAndRegions';
import { DiscoverHero } from '@/features/discover/DiscoverHero';
import { FactionsConflicts } from '@/features/discover/FactionsConflicts';
import { LoreTimeline } from '@/features/discover/LoreTimeline';
import { RegionsExplorer } from '@/features/discover/RegionsExplorer';
import { WorldMap } from '@/features/discover/WorldMap';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CONFLICTS, REGIONS, SOURCES, TIMELINE, getRegion } from '@/lib/regions';

/**
 * DISCOVER — the Runeterra archive: world map, twelve regions, champions, factions & conflicts,
 * and a lore timeline. All lore text comes from official Riot sources (see scripts/build-runeterra.mjs).
 * A region modal can be opened by URL: /discover?region=ionia
 */
export function DiscoverPage() {
  useDocumentTitle('Discover');
  const [params, setParams] = useSearchParams();
  const [stack, setStack] = useState<ArchiveTarget[]>(() => {
    const r = getRegion(params.get('region'));
    return r ? [{ type: 'region', id: r.id }] : [];
  });
  const [conflictId, setConflictId] = useState(CONFLICTS[0]!.id);
  const [eventId, setEventId] = useState(TIMELINE[0]!.events[0]!.id);
  const regionsRef = useRef<HTMLElement>(null);

  // Keep ?region= in step with the region shown in the modal (shareable, survives refresh).
  const top = stack.at(-1);
  useEffect(() => {
    const regionId = top?.type === 'region' ? top.id : null;
    if ((params.get('region') ?? null) === regionId) return;
    setParams(regionId ? { region: regionId } : {}, { replace: true });
  }, [top, params, setParams]);

  const open = useCallback((t: ArchiveTarget) => setStack([t]), []);
  const push = useCallback((t: ArchiveTarget) => setStack((s) => [...s, t]), []);
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const close = useCallback(() => setStack([]), []);
  const openRegion = useCallback((id: string) => open({ type: 'region', id }), [open]);
  const openChampion = useCallback((id: string) => open({ type: 'champion', id }), [open]);

  const jump = useCallback((section: 'factions' | 'timeline', id: string) => {
    setStack([]);
    if (section === 'factions') setConflictId(id);
    else setEventId(id);
    // Wait until the modal has closed and released the page's scroll lock.
    window.setTimeout(
      () => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      300,
    );
  }, []);

  return (
    <div>
      <DiscoverHero onStart={() => document.getElementById('world-map')?.scrollIntoView({ behavior: 'smooth' })} />

      {/* World intro */}
      <section aria-label="세계관 소개" className="container-page section">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">The World</p>
          <h2 className="mt-3 font-display text-display-md uppercase text-text">A World of Many Realms</h2>
          <p className="mt-6 text-body-lg text-text-secondary">
            룬테라는 리그 오브 레전드와 그 세계관 이야기들이 펼쳐지는 세계예요. 이 아카이브의 지역·세력·역사 정보는 Riot
            Games 공식 유니버스와 공식 룬테라 지도를 바탕으로 하고, 모든 인용문에 출처를 표시했어요.
          </p>
        </Reveal>
      </section>

      <Block id="world-map" eyebrow="World Map" title="Map of Runeterra" description="공식 룬테라 지도 위의 핀을 눌러 지역을 살펴보세요.">
        <WorldMap onOpenRegion={openRegion} />
      </Block>

      <section ref={regionsRef} id="regions" className="scroll-mt-header">
        <Block eyebrow="Regions" title="Explore the Regions" description="열두 지역의 공식 소개, 세력, 기록, 챔피언을 살펴보세요.">
          <RegionsExplorer onOpenRegion={openRegion} />
        </Block>
      </section>

      <Block id="champions" eyebrow="Champions & Regions" title="Champions of Runeterra" description="챔피언을 누르면 공식 배경 스토리와 소속 지역을 볼 수 있어요.">
        <ChampionsAndRegions onOpenChampion={openChampion} />
      </Block>

      <Block id="factions" eyebrow="Factions & Conflicts" title="Powers in Conflict" description="공식 자료로 확인되는 세력과 갈등이에요. 지도 위의 선이나 목록을 눌러 보세요.">
        <FactionsConflicts selectedId={conflictId} onSelect={setConflictId} onOpenRegion={openRegion} onOpenChampion={openChampion} />
        <MajorFactions onOpenRegion={openRegion} />
      </Block>

      <Block id="timeline" eyebrow="Lore Timeline" title="Chronicles of Runeterra" description="공식 자료에 나온 시기 표현을 기준으로 정리했어요. 사건을 누르면 근거가 된 원문을 볼 수 있어요.">
        <LoreTimeline selectedId={eventId} onSelect={setEventId} onOpenRegion={openRegion} onOpenChampion={openChampion} />
      </Block>

      <p className="container-page pb-12 text-caption text-text-muted">
        출처 ·{' '}
        <a href={SOURCES.universe} target="_blank" rel="noreferrer" className="hover:text-accent">
          League of Legends 공식 유니버스
        </a>{' '}
        ·{' '}
        <a href={SOURCES.map} target="_blank" rel="noreferrer" className="hover:text-accent">
          공식 룬테라 지도
        </a>{' '}
        · Riot Games Data Dragon
      </p>

      <ArchiveModal stack={stack} onPush={push} onBack={back} onClose={close} onJump={jump} />
    </div>
  );
}

function Block({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-label={title} className="container-page scroll-mt-header pb-section">
      <Reveal>
        <div className="mb-10">
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-3 font-display text-display-md uppercase text-text">{title}</h2>
          <p className="mt-3 text-body-sm text-text-secondary">{description}</p>
        </div>
      </Reveal>
      <Reveal delay={0.1}>{children}</Reveal>
    </section>
  );
}

/** "룬테라의 주요 세력": the groups each region's official text names, grouped by region. */
function MajorFactions({ onOpenRegion }: { onOpenRegion: (id: string) => void }) {
  const withFactions = REGIONS.filter((r) => r.factions.length > 0);
  return (
    <div className="mt-14">
      <p className="eyebrow mb-1">Major Factions</p>
      <p className="mb-5 text-caption text-text-muted">공식 소개에 이름이 나오는 세력이에요. 누르면 해당 지역에서 원문을 볼 수 있어요.</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {withFactions.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onOpenRegion(r.id)}
              className="h-full w-full rounded-md border border-border bg-surface/60 p-4 text-left transition-colors hover:border-border-strong"
            >
              <span className="flex items-center gap-2 text-caption" style={{ color: r.color }}>
                <span className="h-2 w-2 rotate-45" style={{ background: r.color }} />
                {r.name}
              </span>
              <span className="mt-2 block text-body-sm text-text">{r.factions.map((f) => f.name).join(' · ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
