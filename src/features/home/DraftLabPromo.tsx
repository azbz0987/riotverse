import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { Reveal } from '@/components/motion/Reveal';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { getChampion } from '@/lib/champions';
import { championIcon } from '@/lib/ddragon';
import type { Champion } from '@/types/champion';

const pick = (ids: string[]) => ids.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));
/** Example line-ups shown on the board (top → support). */
const BLUE = pick(['Ornn', 'LeeSin', 'Orianna', 'Jinx', 'Nautilus']);
const RED = pick(['Fiora', 'Sejuani', 'Syndra', 'Varus', 'Lulu']);

const FEATURES = [
  { label: '20단계 토너먼트 밴픽', note: '실제 대회와 같은 밴·픽 순서' },
  { label: 'AI Pick Top 3', note: '조합 완성도 기준 추천 챔피언' },
  { label: 'AI 조합 분석', note: '시너지 · 상성 · 라인 맞대결 리포트' },
];

function TeamColumn({ team, champions }: { team: 'blue' | 'red'; champions: Champion[] }) {
  const blue = team === 'blue';
  return (
    <ul className="flex flex-col gap-2.5">
      {champions.map((c, i) => (
        <motion.li
          key={c.id}
          initial={{ opacity: 0, x: blue ? -24 : 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 + i * 0.07, ease: EASE_CINEMATIC }}
          className={`flex items-center gap-2 rounded-md border bg-bg/50 p-1.5 sm:gap-3 sm:p-2 ${blue ? 'border-info/30' : 'flex-row-reverse border-danger/30 text-right'}`}
        >
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-sm sm:h-10 sm:w-10 md:h-12 md:w-12">
            <SafeImage src={championIcon(c.id)} loading="lazy" width={48} height={48} className="absolute inset-0 h-full w-full scale-110 object-cover" />
          </span>
          <span className="min-w-0 truncate text-[13px] text-text sm:text-body-sm">{c.name}</span>
        </motion.li>
      ))}
    </ul>
  );
}

/** Home section that sends visitors to the AI Draft Lab simulator. */
export function DraftLabPromo() {
  return (
    <section className="container-page pt-section">
      <Reveal>
        <div className="relative grid overflow-hidden rounded-lg border border-border bg-surface/60 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgb(var(--color-info)/0.14),transparent_55%),radial-gradient(ellipse_at_100%_0%,rgb(var(--color-danger)/0.12),transparent_55%)]" />

          {/* Copy */}
          <div className="relative flex flex-col justify-center p-6 md:p-10 lg:p-14">
            <p className="eyebrow">AI Draft Lab</p>
            <h2 className="mt-3 font-display text-display-md uppercase text-text">Build Your Perfect Team</h2>
            <p className="mt-4 max-w-md text-body text-text-secondary">실제 대회 순서 그대로 펼치는 밴픽, 그리고 AI가 짚어 내는 두 조합의 시너지와 상성</p>
            <ul className="mt-8 flex flex-col gap-4">
              {FEATURES.map((f) => (
                <li key={f.label} className="border-b border-border pb-4 last:border-b-0 last:pb-0">
                  <p className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-primary">{f.label}</p>
                  <p className="mt-1 text-body-sm text-text-secondary">{f.note}</p>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex justify-end lg:justify-start">
              <ButtonLink to="/draft-lab" variant="secondary" size="lg" rightIcon={<ArrowRight />}>
                Draft Start
              </ButtonLink>
            </div>
          </div>

          {/* Board preview */}
          <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-t border-border px-4 py-6 sm:gap-3 sm:p-6 md:gap-6 md:p-10 lg:border-l lg:border-t-0 lg:p-14">
            <div>
              <p className="mb-3 font-display text-sm uppercase tracking-[0.14em] text-info">Blue Team</p>
              <TeamColumn team="blue" champions={BLUE} />
            </div>
            <span className="font-display text-body text-text-muted sm:text-heading-lg md:text-display-sm">VS</span>
            <div>
              <p className="mb-3 text-right font-display text-sm uppercase tracking-[0.14em] text-danger">Red Team</p>
              <TeamColumn team="red" champions={RED} />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
