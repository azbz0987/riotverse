import type { Role } from '@/types/champion';

export type Team = 'blue' | 'red';
export type ActionKind = 'ban' | 'pick';

export interface DraftStep {
  team: Team;
  kind: ActionKind;
  /** Slot index within that team's bans or picks (0–4). */
  slot: number;
  /** Phase label shown in the progress bar. */
  phase: '밴 1' | '픽 1' | '밴 2' | '픽 2';
}

const s = (team: Team, kind: ActionKind, slot: number, phase: DraftStep['phase']): DraftStep => ({ team, kind, slot, phase });

/**
 * Tournament draft order (20 actions), as used in LoL esports:
 * Ban 1  B R B R B R
 * Pick 1 B · R R · B B · R
 * Ban 2  R B R B
 * Pick 2 R · B B · R
 */
export const DRAFT_ORDER: DraftStep[] = [
  s('blue', 'ban', 0, '밴 1'), s('red', 'ban', 0, '밴 1'),
  s('blue', 'ban', 1, '밴 1'), s('red', 'ban', 1, '밴 1'),
  s('blue', 'ban', 2, '밴 1'), s('red', 'ban', 2, '밴 1'),
  s('blue', 'pick', 0, '픽 1'),
  s('red', 'pick', 0, '픽 1'), s('red', 'pick', 1, '픽 1'),
  s('blue', 'pick', 1, '픽 1'), s('blue', 'pick', 2, '픽 1'),
  s('red', 'pick', 2, '픽 1'),
  s('red', 'ban', 3, '밴 2'), s('blue', 'ban', 3, '밴 2'),
  s('red', 'ban', 4, '밴 2'), s('blue', 'ban', 4, '밴 2'),
  s('red', 'pick', 3, '픽 2'),
  s('blue', 'pick', 3, '픽 2'), s('blue', 'pick', 4, '픽 2'),
  s('red', 'pick', 4, '픽 2'),
];

export interface Pick {
  id: string;
  role: Role;
}

export interface TeamDraft {
  bans: (string | null)[];
  picks: (Pick | null)[];
}

export interface DraftState {
  /** Champion ids chosen so far, in DRAFT_ORDER order. null = ban skipped. */
  actions: (string | null)[];
  /** Position per pick slot, so a user's reassignment survives undo of later steps. */
  roles: Record<Team, (Role | null)[]>;
}

export const TEAM_LABEL: Record<Team, string> = { blue: '블루팀', red: '레드팀' };
export const other = (t: Team): Team => (t === 'blue' ? 'red' : 'blue');

export function teamsOf(state: DraftState): Record<Team, TeamDraft> {
  const out: Record<Team, TeamDraft> = {
    blue: { bans: Array(5).fill(null), picks: Array(5).fill(null) },
    red: { bans: Array(5).fill(null), picks: Array(5).fill(null) },
  };
  state.actions.forEach((id, i) => {
    const step = DRAFT_ORDER[i];
    if (!step) return;
    if (step.kind === 'ban') out[step.team].bans[step.slot] = id;
    else if (id) out[step.team].picks[step.slot] = { id, role: state.roles[step.team][step.slot] ?? 'top' };
  });
  return out;
}

export const unavailableIds = (state: DraftState) => new Set(state.actions.filter((a): a is string => !!a));
export const currentStep = (state: DraftState): DraftStep | undefined => DRAFT_ORDER[state.actions.length];
export const isComplete = (state: DraftState) => state.actions.length >= DRAFT_ORDER.length;
