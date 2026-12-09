import { motion } from 'framer-motion';
import { Ban } from 'lucide-react';
import { championIcon, splashArt } from '@/lib/ddragon';
import { getChampion } from '@/lib/champions';
import { cn } from '@/lib/cn';
import { ROLES, type Role } from '@/types/champion';
import { TEAM_LABEL, type DraftStep, type Team, type TeamDraft } from '../draft';
import { TEAM_STYLE } from '../teamStyle';

interface TeamPanelProps {
  team: Team;
  draft: TeamDraft;
  step: DraftStep | undefined;
  /** Shown next to the team name when the AI plays this side. */
  aiControlled?: boolean;
  onRoleChange: (slot: number, role: Role) => void;
}

export const POSITION_SHORT: Record<Role, string> = { top: '탑', jungle: '정글', mid: '미드', adc: '원딜', support: '서포터' };

export function TeamPanel({ team, draft, step, aiControlled, onRoleChange }: TeamPanelProps) {
  const s = TEAM_STYLE[team];
  const active = step?.team === team;
  const mirrored = team === 'red';

  return (
    <section
      aria-label={`${TEAM_LABEL[team]} 밴픽`}
      className={cn(
        'relative w-full overflow-hidden rounded-lg border bg-surface/60 p-2.5 transition-shadow duration-base sm:p-4 md:p-5',
        active ? cn(s.border, s.glow) : 'border-border',
      )}
    >
      <div aria-hidden className={cn('pointer-events-none absolute inset-x-0 top-0 h-24 opacity-70', s.wash)} />

      <header className={cn('relative flex items-center justify-between gap-3', mirrored && 'lg:flex-row-reverse')}>
        <div className={cn('flex items-center gap-2', mirrored && 'lg:flex-row-reverse')}>
          <span className={cn('h-2.5 w-2.5 rounded-full', s.dot)} />
          <h2 className={cn('whitespace-nowrap font-display text-[14px] uppercase tracking-[0.1em] sm:text-heading-sm sm:tracking-[0.12em]', s.text)}>{team === 'blue' ? 'Blue Team' : 'Red Team'}</h2>
          {aiControlled && <span className="rounded-full border border-border-strong px-2 py-0.5 text-caption text-text-secondary">AI</span>}
        </div>
        {active && (
          <span className={cn('hidden whitespace-nowrap text-caption font-semibold sm:inline lg:hidden xl:inline', s.text)}>
            {step?.kind === 'ban' ? '밴 차례' : '픽 차례'}
          </span>
        )}
      </header>

      {/* Bans */}
      <ol aria-label={`${TEAM_LABEL[team]} 밴`} className={cn('relative mt-3 flex gap-1 sm:mt-4 sm:gap-1.5 md:gap-2', mirrored && 'lg:flex-row-reverse')}>
        {draft.bans.map((id, i) => {
          const current = active && step?.kind === 'ban' && step.slot === i;
          return (
            <li
              key={i}
              aria-label={id ? `밴 ${i + 1}: ${getChampion(id)?.name}` : `밴 ${i + 1}: 비어 있음`}
              className={cn(
                'relative aspect-square flex-1 overflow-hidden rounded-md border bg-bg-deep',
                current ? cn(s.border, s.glowSm) : 'border-border',
              )}
            >
              {id ? (
                <>
                  <img src={championIcon(id)} alt="" className="h-full w-full scale-110 object-cover opacity-60 grayscale" />
                  <span aria-hidden className="absolute inset-0 bg-[linear-gradient(135deg,transparent_46%,rgb(var(--color-danger)/0.9)_48%,rgb(var(--color-danger)/0.9)_52%,transparent_54%)]" />
                </>
              ) : (
                <Ban aria-hidden className={cn('absolute inset-0 m-auto h-4 w-4', current ? s.text : 'text-border-strong')} />
              )}
            </li>
          );
        })}
      </ol>

      {/* Picks */}
      <ol aria-label={`${TEAM_LABEL[team]} 픽`} className="relative mt-3 flex flex-col gap-1.5 sm:mt-4 sm:gap-2">
        {draft.picks.map((pick, i) => {
          const current = active && step?.kind === 'pick' && step.slot === i;
          const champ = pick ? getChampion(pick.id) : undefined;
          return (
            <li
              key={i}
              className={cn(
                'group relative flex h-[3.375rem] items-center gap-2 overflow-hidden rounded-md border bg-bg-deep/80 pr-1.5 sm:h-16 sm:gap-3 sm:pr-2 md:h-[4.5rem]',
                mirrored && 'lg:flex-row-reverse lg:pl-2 lg:pr-0',
                current ? cn(s.border, s.glowSm) : pick ? s.borderSoft : 'border-border',
              )}
            >
              {pick && champ ? (
                <>
                  <motion.img
                    key={pick.id}
                    initial={{ opacity: 0, scale: 1.15 }}
                    animate={{ opacity: 0.35, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    src={splashArt(pick.id)}
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_25%]"
                  />
                  <div aria-hidden className={cn('pointer-events-none absolute inset-0', mirrored ? 'bg-gradient-to-r lg:bg-gradient-to-l' : 'bg-gradient-to-r', 'from-bg-deep via-bg-deep/70 to-transparent')} />
                  <img
                    src={championIcon(pick.id)}
                    alt=""
                    className={cn('relative h-full w-12 shrink-0 object-cover sm:w-16 md:w-[4.5rem]', s.ring)}
                  />
                  <div className={cn('relative min-w-0 flex-1', mirrored && 'lg:text-right')}>
                    <p className="break-keep text-[12px] font-semibold leading-[1.1] text-text max-sm:line-clamp-2 sm:truncate sm:text-body-sm sm:leading-tight">{champ.name}</p>
                    <label className="sr-only" htmlFor={`${team}-role-${i}`}>
                      {champ.name} 포지션
                    </label>
                    <select
                      id={`${team}-role-${i}`}
                      value={pick.role}
                      onChange={(e) => onRoleChange(i, e.target.value as Role)}
                      className={cn('mt-0.5 cursor-pointer rounded bg-transparent text-caption max-sm:mt-0 max-sm:h-5 max-sm:py-0 max-sm:leading-none font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent', s.text)}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r} className="bg-surface text-text">
                          {POSITION_SHORT[r]}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <span className={cn('flex h-full w-12 shrink-0 items-center justify-center border-r border-border/60 font-display text-heading-sm sm:w-16 md:w-[4.5rem]', mirrored && 'lg:border-l lg:border-r-0', current ? s.text : 'text-border-strong')}>
                    {i + 1}
                  </span>
                  <span className={cn('truncate text-caption sm:text-body-sm', current ? s.text : 'text-text-muted', mirrored && 'lg:flex-1 lg:text-right')}>
                    {current ? '선택 중' : `픽 ${i + 1}`}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

