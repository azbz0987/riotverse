import { ArrowLeft, ArrowUpRight, ChevronDown, Play } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { championPath, getChampion } from '@/lib/champions';
import { championIcon, splashArt } from '@/lib/ddragon';
import {
  UNIVERSE_API,
  championRegions,
  conflictsOf,
  eventsOf,
  getRegion,
  regionChampions,
  universeChampionSlug,
} from '@/lib/regions';
import { DIFFICULTY_LABEL, ROLE_LABEL } from '@/types/champion';
import type { Region } from '@/types/region';
import { Expandable } from './Expandable';
import { QuoteBlock } from './QuoteBlock';

export type ArchiveTarget = { type: 'region'; id: string } | { type: 'champion'; id: string };

interface ArchiveModalProps {
  /** The stack of opened entries; the last one is shown. */
  stack: ArchiveTarget[];
  onPush: (target: ArchiveTarget) => void;
  onBack: () => void;
  onClose: () => void;
  /** Jump to a page section (and close the modal), e.g. a conflict or timeline event. */
  onJump: (section: 'factions' | 'timeline', id: string) => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * One modal for the archive: a region page or a champion story. Entries open on top of
 * each other (region → champion → their region …) with a back button. Esc, the close
 * button and a click outside close it (shared Modal).
 */
export function ArchiveModal({ stack, onPush, onBack, onClose, onJump }: ArchiveModalProps) {
  const current = stack.at(-1);
  const previous = stack.at(-2);
  const title =
    current?.type === 'region' ? (getRegion(current.id)?.name ?? '지역') : (getChampion(current?.id)?.name ?? '챔피언');
  const backLabel = previous
    ? previous.type === 'region'
      ? getRegion(previous.id)?.name
      : getChampion(previous.id)?.name
    : undefined;

  return (
    <Modal open={Boolean(current)} onClose={onClose} title={title} hideTitle size="lg">
      {current && (
        <div key={`${current.type}:${current.id}`}>
          {backLabel && (
            <button
              type="button"
              onClick={onBack}
              className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-text/20 bg-bg/60 px-3 py-2 text-caption text-text backdrop-blur-md hover:border-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
            </button>
          )}
          {current.type === 'region' ? (
            <RegionView regionId={current.id} onPush={onPush} onJump={onJump} />
          ) : (
            <ChampionView championId={current.id} onPush={onPush} />
          )}
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------------------

function Section({ title, children, color }: { title: string; children: ReactNode; color?: string }) {
  return (
    <section className="border-t border-border px-5 py-6 md:px-8">
      <h3 className="eyebrow mb-4" style={{ color }}>
        {title}
      </h3>
      {children}
    </section>
  );
}

const GALLERY_PREVIEW = 4;

function RegionView({
  regionId,
  onPush,
  onJump,
}: {
  regionId: string;
  onPush: (t: ArchiveTarget) => void;
  onJump: ArchiveModalProps['onJump'];
}) {
  const region = getRegion(regionId);
  if (!region) return null;
  const champions = regionChampions(region);
  const conflicts = conflictsOf(region.id);
  const events = eventsOf(region.id);
  const related = [...new Set(conflicts.flatMap((c) => c.regions))].filter((id) => id !== region.id);
  const records = region.gallery.filter((g) => g.title || g.description);
  const style = { '--region': region.color } as CSSProperties;

  return (
    <div style={style}>
      <RegionBanner region={region} />

      <Section title="소개 · 특징" color={region.color}>
        <Expandable
          className="space-y-4 text-body text-text-secondary"
          preview={region.overview.slice(0, 2).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          rest={region.overview.slice(2).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          hasMore={region.overview.length > 2}
          moreLabel="전체 소개 보기"
        />
        <a
          href={region.universeUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1 text-[13px] text-text-muted hover:text-accent"
        >
          출처: League of Legends 공식 유니버스 <ArrowUpRight className="h-3 w-3" />
        </a>
      </Section>

      {region.factions.length > 0 && (
        <Section title="정치 구조 · 주요 세력" color={region.color}>
          <ul className="grid gap-4 md:grid-cols-2">
            {region.factions.map((f) => (
              <li key={f.name} className="rounded-md border border-border bg-bg/40 p-4">
                <p className="mb-2 text-heading-sm text-text">{f.name}</p>
                <QuoteBlock quote={f.quote} color={region.color} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(conflicts.length > 0 || events.length > 0) && (
        <Section title="역사 · 주요 사건" color={region.color}>
          <ul className="flex flex-wrap gap-2">
            {events.map(({ era, event }) => (
              <li key={event.id}>
                <button type="button" onClick={() => onJump('timeline', event.id)} className={CHIP}>
                  <span className="text-text-muted">{era.era}</span> {event.title}
                </button>
              </li>
            ))}
            {conflicts.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onJump('factions', c.id)} className={CHIP}>
                  <span className="text-text-muted">갈등</span> {c.title}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {records.length > 0 && (
        <Section title="문화 · 분위기 — 공식 기록" color={region.color}>
          <Expandable
            preview={<RecordGrid records={records.slice(0, GALLERY_PREVIEW)} />}
            rest={<RecordGrid records={records.slice(GALLERY_PREVIEW)} className="mt-4" />}
            hasMore={records.length > GALLERY_PREVIEW}
            moreLabel={`기록 ${records.length - GALLERY_PREVIEW}개 더 보기`}
          />
        </Section>
      )}

      <Section title={`소속 챔피언 ${champions.length}`} color={region.color}>
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
          {champions.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onPush({ type: 'champion', id: c.id })}
                className="group flex w-full flex-col items-center gap-1.5"
                aria-label={`${c.name} 배경 스토리`}
              >
                <img
                  src={championIcon(c.id)}
                  alt=""
                  loading="lazy"
                  className="aspect-square w-full rounded-md border-2 border-transparent object-cover transition-colors group-hover:border-[var(--region)]"
                />
                <span className="line-clamp-2 break-keep text-center text-[13px] leading-tight text-text-secondary group-hover:text-text">{c.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {region.videos.length > 0 && (
        <Section title="공식 영상" color={region.color}>
          <ul className="grid gap-4 md:grid-cols-2">
            {region.videos.map((v) => (
              <li key={v.url}>
                <a href={v.url} target="_blank" rel="noreferrer" className="group flex gap-3">
                  {v.image && (
                    <span className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-md">
                      <img src={v.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-bg/30">
                        <Play className="h-5 w-5 fill-current text-text" />
                      </span>
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block text-body-sm font-semibold text-text group-hover:text-[var(--region)]">{v.title}</span>
                    {v.description && <span className="mt-1 line-clamp-2 block text-caption text-text-muted">{v.description}</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {related.length > 0 && (
        <Section title="관련 지역" color={region.color}>
          <RegionChips ids={related} onPush={onPush} />
        </Section>
      )}
    </div>
  );
}

function RegionBanner({ region }: { region: Region }) {
  return (
    <div className="relative isolate flex aspect-[16/8] min-h-[220px] items-end overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
        {region.video && !prefersReducedMotion() ? (
          <video autoPlay muted loop playsInline poster={region.image ?? undefined} className="h-full w-full object-cover">
            <source src={region.video} type="video/webm" />
          </video>
        ) : (
          region.image && <img src={region.image} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="w-full px-5 pb-5 md:px-8 md:pb-7">
        <p className="eyebrow" style={{ color: region.color }}>
          Region
        </p>
        <h2 className="mt-1 font-display text-display-md uppercase text-text drop-shadow-[0_4px_20px_rgb(0_0_0/0.7)]">
          {region.nameEn}
        </h2>
        <p className="text-heading-sm" style={{ color: region.color }}>
          {region.name}
        </p>
      </div>
    </div>
  );
}

function RecordGrid({ records, className }: { records: Region['gallery']; className?: string }) {
  if (records.length === 0) return null;
  return (
    <ul className={`grid gap-4 md:grid-cols-2 ${className ?? ''}`}>
      {records.map((g, i) => (
        <RecordCard key={i} record={g} />
      ))}
    </ul>
  );
}

/** One official record. Long descriptions start clamped to four lines with a toggle to read the rest. */
function RecordCard({ record: g }: { record: Region['gallery'][number] }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  // Only offer the toggle when the text is actually cut off (depends on width and font).
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const check = () => !open && setClamped(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  return (
    <li className="flex flex-col overflow-hidden rounded-md border border-border bg-bg/40">
      <img src={g.image} alt={g.title ?? ''} loading="lazy" className="aspect-video w-full object-cover" />
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {g.title && <p className="text-body-sm font-semibold text-text">{g.title}</p>}
        {g.description && (
          <p ref={textRef} className={cn('text-caption text-text-secondary', !open && 'line-clamp-4')}>
            {g.description}
          </p>
        )}
        {(clamped || open) && (
          <div className="mt-auto flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="inline-flex items-center gap-1 text-caption font-medium text-text-secondary transition-colors hover:text-text"
            >
              {open ? '접기' : '더 보기'}
              <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function RegionChips({ ids, onPush }: { ids: string[]; onPush: (t: ArchiveTarget) => void }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const r = getRegion(id);
        if (!r) return null;
        return (
          <li key={id}>
            <button type="button" onClick={() => onPush({ type: 'region', id })} className={CHIP}>
              <span className="h-2 w-2 rotate-45" style={{ background: r.color }} />
              {r.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const CHIP =
  'inline-flex items-center gap-1.5 rounded-sm border border-border bg-bg/40 px-2.5 py-1 text-caption text-text-secondary transition-colors hover:border-border-strong hover:text-text';

// ---------------------------------------------------------------------------

type Biography = { status: 'loading' } | { status: 'ready'; paragraphs: string[]; url: string } | { status: 'error' };

/** Official full biography from the LoL Universe (fetched on demand; CORS-enabled API). */
function useBiography(championId: string): Biography {
  const [bio, setBio] = useState<Biography>({ status: 'loading' });
  useEffect(() => {
    let cancelled = false;
    setBio({ status: 'loading' });
    const slug = universeChampionSlug(championId);
    fetch(`${UNIVERSE_API}/champions/${slug}/index.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j: { champion?: { biography?: { full?: string } } }) => {
        const html = j.champion?.biography?.full ?? '';
        const paragraphs = html
          .split(/<\/p>/i)
          .map((p) => p.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
          .filter(Boolean);
        if (!cancelled)
          setBio(
            paragraphs.length
              ? { status: 'ready', paragraphs, url: `https://universe.leagueoflegends.com/ko_KR/story/champion/${slug}/` }
              : { status: 'error' },
          );
      })
      .catch(() => !cancelled && setBio({ status: 'error' }));
    return () => {
      cancelled = true;
    };
  }, [championId]);
  return bio;
}

function ChampionView({ championId, onPush }: { championId: string; onPush: (t: ArchiveTarget) => void }) {
  const champion = getChampion(championId);
  const bio = useBiography(championId);
  if (!champion) return null;
  const regions = championRegions(champion.id);
  const color = regions[0]?.color;

  return (
    <div style={{ '--region': color } as CSSProperties}>
      <div className="relative isolate flex aspect-[16/8] min-h-[220px] items-end overflow-hidden">
        <img
          src={splashArt(champion.id)}
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[center_20%] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
        />
        <div className="w-full px-5 pb-5 md:px-8 md:pb-7">
          <p className="eyebrow" style={{ color }}>
            {champion.title}
          </p>
          <h2 className="mt-1 text-display-sm font-bold text-text drop-shadow-[0_4px_20px_rgb(0_0_0/0.7)] md:text-heading-lg">
            {champion.name}
          </h2>
          <p className="mt-1 text-caption text-text-secondary">
            {champion.roles.map((r) => ROLE_LABEL[r]).join(' · ')} · 난이도 {DIFFICULTY_LABEL[champion.difficulty]}
          </p>
        </div>
      </div>

      <Section title="소속 지역" color={color}>
        {regions.length ? <RegionChips ids={regions.map((r) => r.id)} onPush={onPush} /> : <p className="text-caption text-text-muted">공식 유니버스에 소속 지역 정보가 없어요.</p>}
      </Section>

      <Section title="배경 스토리" color={color}>
        {bio.status === 'loading' && <p className="text-body-sm text-text-muted">공식 스토리를 불러오는 중…</p>}
        {bio.status === 'error' && (
          <p className="text-body-sm text-text-muted">공식 스토리를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
        )}
        {bio.status === 'ready' && (
          <>
            <Expandable
              className="space-y-4 text-body text-text-secondary"
              preview={bio.paragraphs.slice(0, 2).map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
              rest={bio.paragraphs.slice(2).map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
              hasMore={bio.paragraphs.length > 2}
              moreLabel="전체 스토리 보기"
            />
            <a
              href={bio.url}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-[13px] text-text-muted hover:text-accent"
            >
              출처: League of Legends 공식 유니버스 · 챔피언 전기 <ArrowUpRight className="h-3 w-3" />
            </a>
          </>
        )}
      </Section>

      <div className="border-t border-border px-5 py-5 md:px-8">
        <Link to={championPath(champion.id)} className={`${CHIP} text-primary hover:text-primary`}>
          {champion.name} 챔피언 상세 페이지 <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
