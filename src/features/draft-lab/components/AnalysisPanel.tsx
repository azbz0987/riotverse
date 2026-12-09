import { motion } from 'framer-motion';
import { Crown, Shield, Swords, Target } from 'lucide-react';
import type { ReactNode } from 'react';
import { getChampion } from '@/lib/champions';
import { championIcon } from '@/lib/ddragon';
import { cn } from '@/lib/cn';
import type { DraftAnalysis, TeamMetrics, TeamReport } from '../analysisTypes';
import type { AnalysisSource } from '../api';
import { TEAM_LABEL, type Team } from '../draft';
import { TEAM_STYLE } from '../teamStyle';
import { POSITION_SHORT } from './TeamPanel';

const rise = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] as const },
});

const METRIC_ROWS: { key: keyof TeamMetrics; label: string }[] = [
  { key: 'tank', label: '탱킹' },
  { key: 'cc', label: 'CC' },
  { key: 'engage', label: '이니시에이팅' },
  { key: 'burst', label: '폭발력' },
  { key: 'poke', label: '포킹' },
  { key: 'mobility', label: '기동성' },
  { key: 'utility', label: '보호·회복' },
];

const PHASE_LABEL = { early: '초반', mid: '중반', late: '후반' } as const;

function Card({ title, icon, children, className, i = 0 }: { title: string; icon?: ReactNode; children: ReactNode; className?: string; i?: number }) {
  return (
    <motion.section {...rise(i)} className={cn('rounded-lg border border-border bg-surface/60 p-4 md:p-6', className)}>
      <h3 className="mb-4 flex items-center gap-2 font-display text-heading-sm uppercase tracking-[0.1em] text-text">
        {icon}
        {title}
      </h3>
      {children}
    </motion.section>
  );
}

function ScoreRing({ team, score }: { team: Team; score: number }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90 md:h-32 md:w-32" aria-hidden>
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgb(var(--color-border))" strokeWidth="6" />
      <motion.circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={`rgb(${TEAM_STYLE[team].rgb})`}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - score / 100) }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        style={{ filter: `drop-shadow(0 0 6px rgb(${TEAM_STYLE[team].rgb} / 0.6))` }}
      />
    </svg>
  );
}

function TeamScore({ team, report, picks, i }: { team: Team; report: TeamReport; picks: string[]; i: number }) {
  const s = TEAM_STYLE[team];
  return (
    <motion.div {...rise(i)} className={cn('relative overflow-hidden rounded-lg border bg-surface/60 p-4 md:p-6', s.borderSoft)}>
      <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-28', s.wash)} />
      <div className="relative flex items-center gap-4 md:gap-6">
        <div className="relative shrink-0">
          <ScoreRing team={team} score={report.score} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-data text-[2rem] font-bold leading-none text-text md:text-[2.25rem]">{report.score}</span>
            <span className="mt-1 text-[11px] text-text-muted">/ 100</span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn('font-display text-heading-sm uppercase tracking-[0.12em]', s.text)}>{team === 'blue' ? 'Blue Team' : 'Red Team'}</p>
          <p className="text-caption text-text-muted">조합 완성도</p>
          <ul className="mt-3 flex gap-1.5">
            {picks.map((id) => (
              <li key={id}>
                <img src={championIcon(id)} alt={getChampion(id)?.name} title={getChampion(id)?.name} className={cn('h-9 w-9 rounded-md border object-cover md:h-10 md:w-10', s.borderSoft)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="relative mt-5 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {report.breakdown.map((b) => (
          <li key={b.key}>
            <div className="flex justify-between text-caption">
              <span className="text-text-secondary">{b.label}</span>
              <span className="text-data text-text-muted">
                {b.value}/{b.max}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-bg-deep">
              <motion.div
                className={cn('h-full rounded-full', s.bar)}
                initial={{ width: 0 }}
                animate={{ width: `${(b.value / b.max) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.3 }}
              />
            </div>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function Bullets({ items, team, empty = '해당하는 내용이 없어요' }: { items: string[]; team?: Team; empty?: string }) {
  if (!items.length) return <p className="text-body-sm text-text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((t) => (
        <li key={t} className="flex gap-2.5 text-body-sm text-text-secondary">
          <span aria-hidden className={cn('mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full', team ? TEAM_STYLE[team].dot : 'bg-primary')} />
          {t}
        </li>
      ))}
    </ul>
  );
}

function TeamColumns({ render }: { render: (team: Team) => ReactNode }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 md:gap-8">
      {(['blue', 'red'] as const).map((t) => (
        <div key={t}>
          <p className={cn('mb-2.5 text-caption font-semibold', TEAM_STYLE[t].text)}>{TEAM_LABEL[t]}</p>
          {render(t)}
        </div>
      ))}
    </div>
  );
}

interface AnalysisPanelProps {
  analysis: DraftAnalysis;
  source: AnalysisSource;
  picks: Record<Team, string[]>;
}

export function AnalysisPanel({ analysis, source, picks }: AnalysisPanelProps) {
  const { blue, red } = analysis.teams;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <motion.div {...rise(0)} className="flex flex-wrap items-center gap-2 text-caption">
        <span
          className={cn(
            'rounded-full border px-2.5 py-1 font-semibold',
            source.kind === 'ai' ? 'border-primary/60 text-primary' : 'border-border-strong text-text-secondary',
          )}
        >
          {source.kind === 'ai' ? `AI 분석 · ${source.provider}` : '테스트용 분석 로직'}
        </span>
        <span className="text-text-muted">
          {source.kind === 'ai'
            ? '점수는 시뮬레이터 규칙으로 계산하고, 해설은 AI가 작성했어요'
            : source.reason === 'not-configured'
              ? 'AI 서버가 연결되지 않아 규칙 기반 분석으로 보여 줘요'
              : 'AI 서버에 연결하지 못해 규칙 기반 분석으로 보여 줘요'}
        </span>
      </motion.div>

      {/* Scores */}
      <div className="grid gap-5 lg:grid-cols-2 md:gap-6">
        <TeamScore team="blue" report={blue} picks={picks.blue} i={1} />
        <TeamScore team="red" report={red} picks={picks.red} i={2} />
      </div>

      {/* Verdict */}
      <motion.section {...rise(3)} className="relative overflow-hidden rounded-lg border border-primary/40 bg-primary-soft/30 p-4 md:p-6">
        <h3 className="flex items-center gap-2 font-display text-heading-sm uppercase tracking-[0.1em] text-primary">
          <Crown aria-hidden className="h-4 w-4" /> 최종 평가
        </h3>
        <p className="mt-2 text-body text-text">{analysis.verdict}</p>
      </motion.section>

      {/* Indicators */}
      <div className="grid gap-5 lg:grid-cols-5 md:gap-6">
        <Card title="조합 지표" icon={<Shield aria-hidden className="h-4 w-4 text-primary" />} className="lg:col-span-3" i={4}>
          {/* AD / AP */}
          <div className="mb-5 flex flex-col gap-3">
            {(['blue', 'red'] as const).map((t) => {
              const m = analysis.teams[t].metrics;
              return (
                <div key={t}>
                  <div className="mb-1 flex justify-between text-caption">
                    <span className={TEAM_STYLE[t].text}>{TEAM_LABEL[t]} 피해 유형</span>
                    <span className="text-data text-text-muted">
                      AD {m.ad}% · AP {m.ap}%
                    </span>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-bg-deep">
                    <motion.div className="h-full bg-[#E8833A]" initial={{ width: 0 }} animate={{ width: `${m.ad}%` }} transition={{ duration: 0.8, delay: 0.4 }} />
                    <motion.div className="h-full bg-[#9B6BF2]" initial={{ width: 0 }} animate={{ width: `${m.ap}%` }} transition={{ duration: 0.8, delay: 0.4 }} />
                  </div>
                </div>
              );
            })}
            <p className="flex gap-4 text-caption text-text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E8833A]" />AD 물리</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#9B6BF2]" />AP 마법</span>
            </p>
          </div>
          {/* Mirrored bars */}
          <ul className="flex flex-col gap-2.5">
            {METRIC_ROWS.map(({ key, label }) => (
              <li key={key} className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-2 md:gap-3">
                <div className="flex items-center justify-end gap-2">
                  <span className="text-data w-7 shrink-0 whitespace-nowrap text-right text-caption text-text-muted">{blue.metrics[key]}</span>
                  <div className="flex h-2 w-full max-w-[12rem] justify-end overflow-hidden rounded-full bg-bg-deep">
                    <motion.div className="h-full rounded-full bg-info" initial={{ width: 0 }} animate={{ width: `${blue.metrics[key] * 10}%` }} transition={{ duration: 0.8, delay: 0.5 }} />
                  </div>
                </div>
                <span className="w-[4.75rem] text-center text-[12px] text-text-secondary sm:w-[5.5rem] sm:text-caption">{label}</span>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-full max-w-[12rem] overflow-hidden rounded-full bg-bg-deep">
                    <motion.div className="h-full rounded-full bg-danger" initial={{ width: 0 }} animate={{ width: `${red.metrics[key] * 10}%` }} transition={{ duration: 0.8, delay: 0.5 }} />
                  </div>
                  <span className="text-data w-7 shrink-0 whitespace-nowrap text-caption text-text-muted">{red.metrics[key]}</span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Phases */}
        <Card title="게임 단계별 유불리" icon={<Target aria-hidden className="h-4 w-4 text-primary" />} className="lg:col-span-2" i={5}>
          <ul className="flex flex-col gap-4">
            {analysis.phaseNotes.map((p) => {
              const b = blue.phases[p.phase];
              const r = red.phases[p.phase];
              const share = b + r ? (b / (b + r)) * 100 : 50;
              return (
                <li key={p.phase}>
                  <div className="mb-1.5 flex items-center justify-between text-caption">
                    <span className="text-data text-info">{b}</span>
                    <span className="font-semibold text-text">{PHASE_LABEL[p.phase]}</span>
                    <span className="text-data text-danger">{r}</span>
                  </div>
                  <div className="relative flex h-2.5 overflow-hidden rounded-full bg-bg-deep">
                    <motion.div className="h-full bg-info" initial={{ width: '50%' }} animate={{ width: `${share}%` }} transition={{ duration: 0.9, delay: 0.5 }} />
                    <div className="h-full flex-1 bg-danger" />
                    <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-text/60" />
                  </div>
                  <p className="mt-1.5 text-caption text-text-secondary">{p.note}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12px] text-text-muted">클래스와 성장 수치로 추정한 힘의 흐름이에요</p>
        </Card>
      </div>

      <Card title="챔피언 시너지" i={6}>
        <TeamColumns render={(t) => <Bullets items={analysis.teams[t].synergy} team={t} />} />
      </Card>

      <Card title="상성 분석" icon={<Swords aria-hidden className="h-4 w-4 text-primary" />} i={7}>
        <TeamColumns render={(t) => <Bullets items={analysis.teams[t].counters} team={t} empty="상대 조합에 대해 두드러지는 상성 요소가 없어요" />} />
        {analysis.lanes.length > 0 && (
          <ul className="mt-6 flex flex-col divide-y divide-border/60 border-t border-border/60">
            {analysis.lanes.map((l) => (
              <li key={l.role} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 py-3 md:grid-cols-[4rem_auto_1fr]">
                <span className="text-caption font-semibold text-text-muted">{POSITION_SHORT[l.role]}</span>
                <span className="flex items-center gap-2 text-body-sm">
                  <img src={championIcon(l.blue)} alt="" className="h-7 w-7 rounded border border-info/50" />
                  <span className="text-text">{getChampion(l.blue)?.name}</span>
                  <span className="text-text-muted">vs</span>
                  <span className="text-text">{getChampion(l.red)?.name}</span>
                  <img src={championIcon(l.red)} alt="" className="h-7 w-7 rounded border border-danger/50" />
                </span>
                <p className="col-span-2 text-caption text-text-secondary md:col-span-1">{l.note}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-5 md:grid-cols-2 md:gap-6">
        {(['blue', 'red'] as const).map((t, n) => (
          <Card key={t} title={`${t === 'blue' ? 'Blue' : 'Red'} · 강점과 약점`} i={8 + n}>
            <p className="mb-2 text-caption font-semibold text-success">강점</p>
            <Bullets items={analysis.teams[t].strengths} team={t} empty="두드러진 강점이 아직 없어요" />
            <p className="mb-2 mt-5 text-caption font-semibold text-danger">약점</p>
            <Bullets items={analysis.teams[t].weaknesses} team={t} empty="눈에 띄는 약점이 없어요" />
          </Card>
        ))}
      </div>

      <Card title="핵심 승리 조건" icon={<Crown aria-hidden className="h-4 w-4 text-primary" />} i={10}>
        <TeamColumns render={(t) => <Bullets items={analysis.teams[t].winConditions} team={t} />} />
      </Card>

      <p className="text-[12px] text-text-muted">
        승률·픽률 같은 통계가 아닌, Riot Data Dragon의 챔피언 정보(클래스, 공식 성향 지표, 기본 능력치, 스킬 설명)로 계산한 조합 분석이에요
      </p>
    </div>
  );
}
