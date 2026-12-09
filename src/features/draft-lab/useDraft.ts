import { useCallback, useMemo, useReducer } from 'react';
import { getChampion } from '@/lib/champions';
import { ROLES, type Role } from '@/types/champion';
import { DRAFT_ORDER, currentStep, isComplete, teamsOf, unavailableIds, type DraftState, type Team } from './draft';

type Action =
  | { type: 'select'; id: string | null }
  | { type: 'undo'; until?: Team }
  | { type: 'reset' }
  | { type: 'role'; team: Team; slot: number; role: Role };

const EMPTY: DraftState = { actions: [], roles: { blue: Array(5).fill(null), red: Array(5).fill(null) } };

/** First position the champion plays that the team has not filled yet; otherwise any open one. */
function autoRole(state: DraftState, team: Team, id: string): Role {
  const taken = new Set(teamsOf(state)[team].picks.filter(Boolean).map((p) => p!.role));
  const open = ROLES.filter((r) => !taken.has(r));
  return getChampion(id)?.roles.find((r) => open.includes(r)) ?? open[0] ?? 'top';
}

function reducer(state: DraftState, action: Action): DraftState {
  switch (action.type) {
    case 'select': {
      const step = currentStep(state);
      if (!step) return state;
      if (action.id && unavailableIds(state).has(action.id)) return state; // already banned or picked
      if (step.kind === 'pick' && !action.id) return state; // only bans can be skipped
      const roles = { blue: [...state.roles.blue], red: [...state.roles.red] };
      if (step.kind === 'pick' && action.id) roles[step.team][step.slot] = autoRole(state, step.team, action.id);
      return { actions: [...state.actions, action.id], roles };
    }
    case 'undo': {
      if (!state.actions.length) return state;
      let n = state.actions.length - 1;
      // With the AI playing one side, step back to the user's own last action.
      if (action.until) while (n > 0 && DRAFT_ORDER[n]?.team !== action.until) n -= 1;
      const roles = { blue: [...state.roles.blue], red: [...state.roles.red] };
      for (let i = n; i < state.actions.length; i++) {
        const s = DRAFT_ORDER[i];
        if (s?.kind === 'pick') roles[s.team][s.slot] = null;
      }
      return { actions: state.actions.slice(0, n), roles };
    }
    case 'reset':
      return EMPTY;
    case 'role': {
      // Reassigning a position swaps it with the teammate who had it.
      const list = [...state.roles[action.team]];
      const prev = list[action.slot];
      const other = list.findIndex((r, i) => i !== action.slot && r === action.role);
      if (other >= 0) list[other] = prev ?? null;
      list[action.slot] = action.role;
      return { ...state, roles: { ...state.roles, [action.team]: list } };
    }
  }
}

export function useDraft() {
  const [state, dispatch] = useReducer(reducer, EMPTY);
  return {
    state,
    teams: useMemo(() => teamsOf(state), [state]),
    step: currentStep(state),
    stepIndex: state.actions.length,
    complete: isComplete(state),
    unavailable: useMemo(() => unavailableIds(state), [state]),
    select: useCallback((id: string | null) => dispatch({ type: 'select', id }), []),
    undo: useCallback((until?: Team) => dispatch({ type: 'undo', until }), []),
    reset: useCallback(() => dispatch({ type: 'reset' }), []),
    setRole: useCallback((team: Team, slot: number, role: Role) => dispatch({ type: 'role', team, slot, role }), []),
  };
}
