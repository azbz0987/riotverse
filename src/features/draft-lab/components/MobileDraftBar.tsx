import { AnimatePresence, motion } from 'framer-motion';
import { SkipForward, Undo2 } from 'lucide-react';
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
  onSkipBan: () => void;
  onUndo: () => void;
}

/** Small action used only inside the bar (same ghost look as the page's 밴 없음 / 선택 취소). */
const ACTION =
  'inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-caption font-medium text-text-secondary transition-colors hover:bg-surface-raised hover:text-text disabled:pointer-events-none disabled:opacity-40 [&>svg]:h-3.5 [&>svg]:w-3.5';

/**
 * Below lg the board and the champion grid are stacked, so picking scrolls the board away.
 * This compact bar sticks under the header while the board is out of view and replaces
 * the turn row above the grid (which it covers): whose turn, step, 밴 없음 / 선택 취소,
 * and both teams' bans and picks. Tapping the teams jumps back to the full board.
 * Slots shrink with the screen so nothing is cut on narrow phones.
 */
export function MobileDraftBar({ show, teams, step, stepIndex, aiTurn, onJump, onSkipBan, onUndo }: MobileDraftBarProps) {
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
          <div className="container-page pb-2.5 pt-1.5">
            <div className="flex items-center gap-1">
              <p aria-live="polite" className={cn('min-w-0 flex-1 text-body-sm font-semibold', s ? s.text : 'text-primary')}>
                {step ? `${TEAM_LABEL[step.team]} ${step.kind === 'ban' ? '밴' : '픽'}${aiTurn ? ' · AI' : ' 차례'}` : '밴픽 완료'}
                <span className="ml-1.5 text-data text-caption font-normal text-text-muted">
                  {Math.min(stepIndex + 1, DRAFT_ORDER.length)}/{DRAFT_ORDER.length}
                </span>
              </p>
              {step?.kind === 'ban' && !aiTurn && (
                <button type="button" onClick={onSkipBan} className={ACTION}>
                  <SkipForward aria-hidden />
                  밴 없음
                </button>
              )}
              <button type="button" onClick={onUndo} disabled={!stepIndex} className={ACTION}>
                <Undo2 aria-hidden />
                취소
              </button>
            </div>
            <button type="button" onClick={onJump} aria-label="밴픽 보드로 이동" className="mt-1 flex w-full items-center gap-2">
              <TeamRow team="blue" draft={teams.blue} step={step} />
              <span className="shrink-0 font-display text-caption text-text-muted">VS</span>
              <TeamRow team="red" draft={teams.red} step={step} mirror />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function TeamRow({ team, draft, step, mirror }: { team: Team; draft: TeamDraft; step: DraftStep | undefined; mirror?: boolean }) {
  const st = TEAM_STYLE[team];
  const mine = step?.team === team;
  return (
    <span className={cn('flex min-w-0 flex-1 flex-col gap-1', mirror && 'items-end')}>
      {/* Bans: small and greyed */}
      <span className={cn('flex w-[60%] max-w-[108px] gap-[2px]', mirror && 'flex-row-reverse')}>
        {draft.bans.map((id, i) => {
          const current = mine && step?.kind === 'ban' && step.slot === i;
          return (
            <span
              key={i}
              className={cn(
                'aspect-square min-w-0 flex-1 overflow-hidden rounded-[2px] border bg-surface',
                current ? cn(st.border, st.glowSm) : 'border-border',
              )}
            >
              {id && <img src={championIcon(id)} alt="" className="h-full w-full scale-110 object-cover opacity-60 grayscale" />}
            </span>
          );
        })}
      </span>
      {/* Picks */}
      <span className={cn('flex w-full max-w-[182px] gap-[3px]', mirror && 'flex-row-reverse')}>
        {draft.picks.map((pick, i) => {
          const current = mine && step?.kind === 'pick' && step.slot === i;
          return (
            <span
              key={i}
              className={cn(
                'aspect-square min-w-0 max-w-[34px] flex-1 overflow-hidden rounded-sm border bg-surface',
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
