import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { getChampion } from '@/lib/champions';
import { championIcon } from '@/lib/ddragon';
import { cn } from '@/lib/cn';
import { TEAM_LABEL, type DraftStep } from '../draft';
import type { Recommendation } from '../engine';
import { TEAM_STYLE } from '../teamStyle';
import { POSITION_SHORT } from './TeamPanel';

interface RecommendationsProps {
  step: DraftStep | undefined;
  items: Recommendation[];
  disabled: boolean;
  onSelect: (id: string) => void;
}

export function Recommendations({ step, items, disabled, onSelect }: RecommendationsProps) {
  const s = step ? TEAM_STYLE[step.team] : null;

  return (
    <section aria-labelledby="draft-reco-title" className="flex flex-col gap-3 rounded-lg border border-border bg-surface/60 p-4 md:p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 id="draft-reco-title" className="flex items-center gap-2 font-display text-heading-sm uppercase tracking-[0.1em] text-text">
          <Sparkles aria-hidden className="h-4 w-4 text-primary" /> AI Pick
        </h2>
        {step && s && (
          <span className={cn('text-caption font-semibold', s.text)}>
            {TEAM_LABEL[step.team]} {step.kind === 'ban' ? '밴 추천' : '픽 추천'}
          </span>
        )}
      </header>

      {!step ? (
        <p className="text-body-sm text-text-muted">밴픽 완료 · AI 분석으로 두 조합을 비교할 수 있어요</p>
      ) : !items.length ? (
        <p className="text-body-sm text-text-muted">추천할 챔피언이 없어요</p>
      ) : (
        <ol className="flex flex-col gap-2.5">
            {items.map((r, i) => {
              const c = getChampion(r.id);
              return (
                <motion.li
                  key={`${r.id}-${step.team}-${step.kind}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                  className="rounded-md border border-border bg-bg-deep/70 p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display text-heading-sm text-primary">{i + 1}</span>
                    <img src={championIcon(r.id)} alt="" className="h-11 w-11 rounded-md border border-border-strong object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-sm font-semibold text-text">{c?.name}</p>
                      <p className="text-caption text-text-muted">
                        {POSITION_SHORT[r.role]} · 조합 완성도{' '}
                        <span className={cn('text-data font-semibold', r.impact >= 0 ? 'text-success' : 'text-danger')}>
                          {r.impact >= 0 ? '+' : ''}
                          {r.impact}
                        </span>
                        {step.kind === 'ban' && ' (상대 기준)'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelect(r.id)}
                      className={cn(
                        'h-9 shrink-0 rounded-md border px-3 text-caption font-semibold transition-colors duration-base disabled:cursor-not-allowed disabled:opacity-40',
                        s ? cn(s.border, s.text, 'hover:bg-surface-raised') : '',
                      )}
                    >
                      {step.kind === 'ban' ? '밴' : '선택'}
                    </button>
                  </div>
                  <ul className="mt-2.5 flex flex-col gap-1 border-t border-border/60 pt-2.5">
                    {r.reasons.map((reason) => (
                      <li key={reason} className="flex gap-2 text-caption text-text-secondary">
                        <span aria-hidden className="mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-primary" />
                        {reason}
                      </li>
                    ))}
                    <li className="flex gap-2 text-caption text-text-secondary">
                      <span aria-hidden className={cn('mt-[0.55em] h-1 w-1 shrink-0 rounded-full', s?.dot)} />
                      <span>
                        <span className="text-text-muted">상성 </span>
                        {r.vsEnemy}
                      </span>
                    </li>
                  </ul>
                </motion.li>
              );
            })}
        </ol>
      )}
    </section>
  );
}
