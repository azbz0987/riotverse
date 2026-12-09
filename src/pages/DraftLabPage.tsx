import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, RotateCcw, SkipForward, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DATA_VERSION } from '@/lib/champions';
import { cn } from '@/lib/cn';
import type { DraftAnalysis } from '@/features/draft-lab/analysisTypes';
import { analyzeWithAi, type AnalysisSource } from '@/features/draft-lab/api';
import { AnalysisPanel } from '@/features/draft-lab/components/AnalysisPanel';
import { ChampionPicker } from '@/features/draft-lab/components/ChampionPicker';
import { MobileDraftBar } from '@/features/draft-lab/components/MobileDraftBar';
import { Recommendations } from '@/features/draft-lab/components/Recommendations';
import { TeamPanel } from '@/features/draft-lab/components/TeamPanel';
import { DRAFT_ORDER, TEAM_LABEL, type Pick, type Team } from '@/features/draft-lab/draft';
import { analyzeDraft, recommend } from '@/features/draft-lab/engine';
import { TEAM_STYLE } from '@/features/draft-lab/teamStyle';
import { useDraft } from '@/features/draft-lab/useDraft';

const AI_DELAY_MS = 700;

export function DraftLabPage() {
  useDocumentTitle('AI Draft Lab');
  const draft = useDraft();
  const { state, teams, step, stepIndex, complete, unavailable, select, undo, reset, setRole } = draft;

  const [aiRed, setAiRed] = useState(false);
  const [result, setResult] = useState<{ analysis: DraftAnalysis; source: AnalysisSource } | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLElement>(null);
  const teamsRef = useRef<HTMLDivElement>(null);
  const [boardHidden, setBoardHidden] = useState(false);

  // Below lg: the summary bar appears once the team panels have scrolled up out of view.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = teamsRef.current;
      if (!el) return;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 60;
      setBoardHidden(el.getBoundingClientRect().bottom < header + 8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const aiTurn = aiRed && step?.team === 'red';
  const recos = useMemo(() => (step ? recommend(state, step.team) : []), [state, step]);

  // Any change to the board makes a previous analysis stale.
  useEffect(() => {
    abortRef.current?.abort();
    setResult(null);
    setLoading(false);
  }, [state]);

  // AI plays the red side: takes its top recommendation after a short beat.
  useEffect(() => {
    if (!aiTurn || !recos[0]) return;
    const t = window.setTimeout(() => select(recos[0]!.id), AI_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [aiTurn, recos, select]);

  const picksOf = (t: Team) => teams[t].picks.filter((p): p is Pick => !!p).map((p) => p.id);

  async function runAnalysis() {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    const local = analyzeDraft(state);
    try {
      const out = await analyzeWithAi(state, local, ctrl.signal);
      setResult(out);
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch {
      // aborted: the draft changed while waiting
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  const s = step ? TEAM_STYLE[step.team] : null;

  return (
    <div className="pb-section">
      {/* Title */}
      <header className="relative overflow-hidden border-b border-border">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgb(var(--color-info)/0.16),transparent_55%),radial-gradient(ellipse_at_85%_0%,rgb(var(--color-danger)/0.14),transparent_55%)]" />
        <div className="container-page relative py-14 md:py-20">
          <p className="eyebrow">
            Draft Simulator
          </p>
          <h1 className="mt-3 font-display text-display-lg uppercase text-text">AI Draft Lab</h1>
          <p className="mt-2 font-display text-heading-md uppercase tracking-[0.2em] text-primary">Build Your Perfect Team</p>
          <p className="mt-4 max-w-2xl text-body-lg text-text-secondary">
            실제 대회 순서로 완성하는 양 팀의 밴픽, 그리고 AI가 짚어 내는 두 조합의 시너지와 상성
          </p>
        </div>
      </header>

      {/* Progress + controls */}
      <div className="border-b border-border bg-bg/85 backdrop-blur-xl md:sticky md:top-header md:z-10">
        <div className="container-page flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p aria-live="polite" className={cn('text-body-sm font-semibold', s ? s.text : 'text-primary')}>
                {step ? `${step.phase} · ${TEAM_LABEL[step.team]} ${step.kind === 'ban' ? '밴' : '픽'}${aiTurn ? ' (AI 선택 중)' : ''}` : '밴픽 완료'}
              </p>
              <span className="text-data text-caption text-text-muted">
                {Math.min(stepIndex + 1, DRAFT_ORDER.length)} / {DRAFT_ORDER.length}
              </span>
            </div>
            <ol aria-hidden className="mt-2 flex gap-[3px]">
              {DRAFT_ORDER.map((d, i) => (
                <li
                  key={i}
                  className={cn(
                    'h-1.5 flex-1 rounded-full transition-colors duration-base',
                    i < stepIndex ? (d.team === 'blue' ? 'bg-info/70' : 'bg-danger/70') : i === stepIndex ? (d.team === 'blue' ? 'bg-info' : 'bg-danger') : 'bg-surface-overlay',
                    d.kind === 'ban' && 'opacity-60',
                  )}
                />
              ))}
            </ol>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-caption text-text-secondary hover:border-border-strong">
              <input type="checkbox" checked={aiRed} onChange={(e) => setAiRed(e.target.checked)} className="h-3.5 w-3.5 accent-[rgb(var(--color-danger))]" />
              레드팀 AI 대전
            </label>
            <Button variant="ghost" size="sm" leftIcon={<RotateCcw />} onClick={reset} disabled={!stepIndex} className="px-2.5">
              초기화
            </Button>
          </div>
        </div>
      </div>

      <MobileDraftBar
        show={boardHidden}
        teams={teams}
        step={step}
        stepIndex={stepIndex}
        aiTurn={aiTurn}
        onJump={() => boardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        onSkipBan={() => select(null)}
        onUndo={() => undo(aiRed ? 'blue' : undefined)}
      />

      {/* Board */}
      <section ref={boardRef} aria-label="밴픽 보드" className="scroll-mt-[calc(var(--header-height)+1rem)] md:scroll-mt-[calc(var(--header-height)+5.5rem)] container-page grid grid-cols-2 gap-2.5 pt-6 md:gap-5 md:pt-8 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_minmax(0,15rem)] xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)_minmax(0,19rem)]">
        <div ref={teamsRef} className="flex min-w-0 lg:order-none">
          <TeamPanel team="blue" draft={teams.blue} step={step} onRoleChange={(i, r) => setRole('blue', i, r)} />
        </div>
        <div className="order-last col-span-2 lg:relative lg:order-none lg:col-span-1">
          <div className="flex flex-col gap-3 lg:absolute lg:inset-0">
            {/* Turn + quick actions, right above the grid where the user is choosing */}
            <div className="flex min-h-9 flex-wrap items-center justify-end gap-2 border-b border-border pb-3 lg:justify-between">
              {/* Turn label: desktop only (phones see it in the progress bar and the sticky summary bar) */}
              <p className={cn('hidden text-body-sm font-semibold lg:block', s ? s.text : 'text-primary')}>
                {step ? `${TEAM_LABEL[step.team]} ${step.kind === 'ban' ? '밴' : '픽'} 차례${aiTurn ? ' · AI 선택 중' : ''}` : '밴픽 완료'}
              </p>
              <div className="flex items-center gap-2">
                {step?.kind === 'ban' && !aiTurn && (
                  <Button variant="ghost" size="sm" leftIcon={<SkipForward />} onClick={() => select(null)} className="px-2.5">
                    밴 없음
                  </Button>
                )}
                <Button variant="ghost" size="sm" leftIcon={<Undo2 />} onClick={() => undo(aiRed ? 'blue' : undefined)} disabled={!stepIndex} className="px-2.5">
                  선택 취소
                </Button>
              </div>
            </div>
            <ChampionPicker step={step} teams={teams} unavailable={unavailable} disabled={!step || aiTurn} onSelect={select} />
          </div>
        </div>
        <div className="flex min-w-0 lg:order-none">
          <TeamPanel team="red" draft={teams.red} step={step} aiControlled={aiRed} onRoleChange={(i, r) => setRole('red', i, r)} />
        </div>
      </section>

      {/* AI picks + analysis trigger */}
      <section className="container-page mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Recommendations step={step} items={recos} disabled={!step || aiTurn} onSelect={select} />

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface/60 p-4 md:p-5">
          <h2 className="border-b border-border pb-3 font-display text-heading-sm uppercase tracking-[0.1em] text-text">AI Analysis</h2>
          <p className="text-body-sm text-text-secondary">
            {complete ? '양 팀 조합 완성' : `밴픽 ${DRAFT_ORDER.length - stepIndex}단계 남음`}
          </p>
          <button
            type="button"
            onClick={runAnalysis}
            disabled={!complete || loading}
            className={cn(buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true }), 'disabled:cursor-not-allowed disabled:opacity-40')}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? '분석 중' : result ? '다시 분석' : 'AI 분석 실행'}
          </button>
          {loading && <p aria-live="polite" className="text-caption text-text-muted">무료 AI 모델 해설 작성 중 · 10~30초</p>}
        </div>
      </section>

      {/* Results */}
      <div ref={resultRef} className="container-page scroll-mt-[calc(var(--header-height)+5.5rem)] pt-10 md:pt-14">
        <AnimatePresence mode="wait">
          {result && (
            <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <AnalysisPanel analysis={result.analysis} source={result.source} picks={{ blue: picksOf('blue'), red: picksOf('red') }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="container-page pt-10 text-caption text-text-muted">
        챔피언 데이터: Riot Games Data Dragon <span className="text-data">{DATA_VERSION}</span> · 밴픽 순서: LoL e스포츠 토너먼트 드래프트
      </p>
    </div>
  );
}
