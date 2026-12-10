import { DATA_VERSION, getChampion } from '@/lib/champions';
import type { AiNarrative, AnalysisRequest, DraftAnalysis } from './analysisTypes';
import { getTraits } from './data/traits';
import { teamsOf, type DraftState, type Pick, type Team } from './draft';

/**
 * Where the server-side analysis lives:
 * - VITE_DRAFT_API_URL when set (e.g. the deployed Cloudflare Worker)
 * - the Vite dev middleware during `npm run dev`
 * - otherwise the public Cloudflare Worker on production builds (GitHub Pages, Vercel), so no
 *   per-host setup is needed; if it fails, the page falls back to the local analysis
 */
const PUBLIC_WORKER = 'https://riotverse-draft.riotverse.workers.dev';
const ENDPOINT: string =
  import.meta.env.VITE_DRAFT_API_URL || (import.meta.env.DEV ? `${import.meta.env.BASE_URL}api/draft-analysis` : PUBLIC_WORKER);

export type AnalysisSource = { kind: 'ai'; provider: string } | { kind: 'local'; reason: 'not-configured' | 'unavailable' };

function buildRequest(state: DraftState, local: DraftAnalysis): AnalysisRequest {
  const teams = teamsOf(state);
  const team = (t: Team) =>
    teams[t].picks
      .filter((p): p is Pick => !!p)
      .map((p) => {
        const { evidence, ...traits } = getTraits(p.id);
        const c = getChampion(p.id);
        return { id: p.id, name: c?.name ?? p.id, role: p.role, tags: c?.tags ?? [], traits: { ...traits, evidence } };
      });
  const bans = (t: Team) => teams[t].bans.filter((b): b is string => !!b).map((id) => getChampion(id)?.name ?? id);
  return { dataVersion: DATA_VERSION, bans: { blue: bans('blue'), red: bans('red') }, teams: { blue: team('blue'), red: team('red') }, local };
}

const isNarrative = (x: unknown): x is AiNarrative => {
  const n = x as AiNarrative;
  return !!n && typeof n.verdict === 'string' && !!n.teams?.blue && !!n.teams?.red && Array.isArray(n.phaseNotes);
};

/** Site style: no period at the end of a sentence. */
const noStop = (t: string) => t.trim().replace(/\.+$/, '');
const tidy = (n: AiNarrative): AiNarrative => {
  const team = (t: AiNarrative['teams']['blue']) => ({
    strengths: t.strengths.map(noStop), weaknesses: t.weaknesses.map(noStop), synergy: t.synergy.map(noStop),
    counters: t.counters.map(noStop), winConditions: t.winConditions.map(noStop),
  });
  return {
    ...n,
    teams: { blue: team(n.teams.blue), red: team(n.teams.red) },
    lanes: n.lanes.map((l) => ({ ...l, note: noStop(l.note) })),
    phaseNotes: n.phaseNotes.map((p) => ({ ...p, note: noStop(p.note) })),
    verdict: noStop(n.verdict),
  };
};

/**
 * Asks the AI endpoint to explain the draft. Scores always come from the local
 * engine; the AI only replaces the text. Any failure falls back to the local text.
 */
export async function analyzeWithAi(state: DraftState, local: DraftAnalysis, signal?: AbortSignal): Promise<{ analysis: DraftAnalysis; source: AnalysisSource }> {
  if (!ENDPOINT) return { analysis: local, source: { kind: 'local', reason: 'not-configured' } };
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(buildRequest(state, local)),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45_000)]) : AbortSignal.timeout(45_000),
    });
    if (res.status === 503) return { analysis: local, source: { kind: 'local', reason: 'not-configured' } };
    if (!res.ok) throw new Error(String(res.status));
    const raw: unknown = await res.json();
    if (!isNarrative(raw)) throw new Error('shape');
    const ai = tidy(raw);
    const merged: DraftAnalysis = {
      ...local,
      source: 'ai',
      teams: {
        blue: { ...local.teams.blue, ...ai.teams.blue },
        red: { ...local.teams.red, ...ai.teams.red },
      },
      lanes: local.lanes.map((l) => ({ ...l, note: ai.lanes.find((a) => a.role === l.role)?.note ?? l.note })),
      phaseNotes: local.phaseNotes.map((p) => ai.phaseNotes.find((a) => a.phase === p.phase) ?? p),
      verdict: ai.verdict,
    };
    return { analysis: merged, source: { kind: 'ai', provider: ai.provider ?? 'AI' } };
  } catch (e) {
    if ((e as Error).name === 'AbortError' && signal?.aborted) throw e;
    return { analysis: local, source: { kind: 'local', reason: 'unavailable' } };
  }
}
