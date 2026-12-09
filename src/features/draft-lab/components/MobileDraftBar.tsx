import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp } from 'lucide-react';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { cn } from '@/lib/cn';
import { championIcon } from '@/lib/ddragon';
import { DRAFT_ORDER, TEAM_LABEL, type DraftStep, type Team, type TeamDraft } from '../draft';
import { TEAM_STYLE } from '../teamStyle';

interface MobileDraftBarProps {
  show: boolean;
  teams: Record<Team, TeamDraft>;
  step: DraftStep | undefined;
  stepIndex: number;
  aiTurn: boolean;
  /** Scrolls back to the full board. */
  onJump: () => void;
}

/**
 * Below lg the board and the champion grid are stacked, so picking scrolls the board away.
 * This compact summary sticks under the header while the board is out of view:
 * whose turn it is, both teams' bans and picks, and a tap target back to the board.
 */
export function MobileDraftBar({ show, teams, step, stepIndex, aiTurn, onJump }: MobileDraftBarProps) {
  const s = step ? TEAM_STYLE[step.team] : null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: '-100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE_CINEMATIC }}
          className="fixed inset-x-0 top-header z-20 border-b border-border bg-bg/95 backdrop-blur-xl lg:hidden"
        >
          <button type="button" onClick={onJump} aria-label="밴픽 보드로 이동" className="container-page block w-full py-2.5 text-left">
            <span className="flex items-center justify-between gap-3">
              <span aria-live="polite" className={cn('truncate text-body-sm font-semibold', s ? s.text : 'text-primary')}>
                {step ? `${TEAM_LABEL[step.team]} ${step.kind === 'ban' ? '밴' : '픽'} 차례${aiTurn ? ' · AI 선택 중' : ''}` : '밴픽 완료'}
              </span>
              <span className="flex shrink-0 items-center gap-1.5 text-caption text-text-muted">
                <span className="text-data">
                  {Math.min(stepIndex + 1, DRAFT_ORDER.length)} / {DRAFT_ORDER.length}
                </span>
                <ChevronUp className="h-4 w-4" />
              </span>
            </span>
            <span className="mt-2 flex items-center justify-between gap-2">
              <TeamRow team="blue" draft={teams.blue} step={step} />
              <span className="font-display text-caption text-text-muted">VS</span>
              <TeamRow team="red" draft={teams.red} step={step} mirror />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function TeamRow({ team, draft, step, mirror }: { team: Team; draft: TeamDraft; step: DraftStep | undefined; mirror?: boolean }) {
  const st = TEAM_STYLE[team];
  const mine = step?.team === team;
  return (
    <span className={cn('flex min-w-0 flex-col gap-1', mirror && 'items-end')}>
      {/* Bans: small and greyed */}
      <span className={cn('flex gap-[3px]', mirror && 'flex-row-reverse')}>
        {draft.bans.map((id, i) => {
          const current = mine && step?.kind === 'ban' && step.slot === i;
          return (
            <span
              key={i}
              className={cn(
                'h-3.5 w-3.5 overflow-hidden rounded-[2px] border bg-surface',
                current ? cn(st.border, st.glowSm) : 'border-border',
              )}
            >
              {id && <img src={championIcon(id)} alt="" className="h-full w-full scale-110 object-cover opacity-60 grayscale" />}
            </span>
          );
        })}
      </span>
      {/* Picks */}
      <span className={cn('flex gap-[3px]', mirror && 'flex-row-reverse')}>
        {draft.picks.map((pick, i) => {
          const current = mine && step?.kind === 'pick' && step.slot === i;
          return (
            <span
              key={i}
              className={cn(
                'h-[26px] w-[26px] overflow-hidden rounded-sm border bg-surface',
                current ? cn(st.border, st.glowSm) : pick ? st.borderSoft : 'border-border',
              )}
            >
              {pick && <img src={championIcon(pick.id)} alt="" className="h-full w-full scale-110 object-cover" />}
            </span>
          );
        })}
      </span>
    </span>
  );
}
