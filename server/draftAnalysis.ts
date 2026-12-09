/**
 * Server-side AI analysis for AI DRAFT LAB.
 *
 * The browser never sees the API key: it posts the draft here, this handler
 * calls Claude with ANTHROPIC_API_KEY from the server environment, and returns
 * explanation text that the page merges over its rule-based scores.
 *
 * Runs anywhere that speaks Web-standard Request/Response:
 * - local dev: mounted by the Vite plugin in vite.config.ts (/api/draft-analysis)
 * - production: server/worker.ts (Cloudflare Workers), or wrap it the same way
 *   for Vercel / Netlify functions. GitHub Pages itself cannot run it.
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import type { AiNarrative, AnalysisRequest } from '../src/features/draft-lab/analysisTypes';

const MODEL = 'claude-opus-5-5';

const lines = z.array(z.string()).max(4);
const TeamText = z.object({
  strengths: lines,
  weaknesses: lines,
  synergy: lines,
  counters: lines,
  winConditions: lines,
});
const Narrative = z.object({
  teams: z.object({ blue: TeamText, red: TeamText }),
  lanes: z.array(z.object({ role: z.enum(['top', 'jungle', 'mid', 'adc', 'support']), note: z.string() })),
  phaseNotes: z.array(
    z.object({ phase: z.enum(['early', 'mid', 'late']), favored: z.enum(['blue', 'red', 'even']), note: z.string() }),
  ),
  verdict: z.string(),
});

const SYSTEM = `당신은 리그 오브 레전드 밴픽 분석가입니다. 사용자가 시뮬레이터에서 완성한 양 팀 조합을 한국어로 분석합니다.

입력에는 각 챔피언의 포지션, Riot Data Dragon 클래스 태그, 그리고 Data Dragon 수치와 스킬 설명에서 규칙으로 뽑은 특성(0–10)과 근거 키워드가 있습니다. 시뮬레이터가 계산한 팀 점수와 초안 문장도 함께 옵니다.

지켜야 할 것:
- 승률, 픽률, 밴률, 티어, 패치별 통계 같은 수치는 언급하지 마세요. 그런 데이터는 입력에 없습니다.
- 점수는 바꾸지 말고, 입력된 특성과 챔피언의 스킬 구성에서 설명할 수 있는 내용만 쓰세요.
- 확실하지 않은 스킬 세부 수치(피해량, 지속 시간 등)는 적지 마세요.
- 문장은 짧은 해요체로, 마침표 없이 끝내세요. 항목마다 1~4개, 각 문장은 70자 이내로 쓰세요.
- teams.blue와 teams.red의 counters는 "그 팀이 상대 팀을 상대로" 노릴 점이나 조심할 점입니다.
- lanes는 양 팀이 모두 픽한 포지션만, phaseNotes는 early, mid, late 세 개를 모두 쓰세요.`;

export interface DraftAnalysisEnv {
  ANTHROPIC_API_KEY?: string;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

export async function handleDraftAnalysis(request: Request, env: DraftAnalysisEnv, cors: Record<string, string> = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'ai_not_configured' }, 503, cors);

  let body: AnalysisRequest;
  try {
    body = (await request.json()) as AnalysisRequest;
  } catch {
    return json({ error: 'invalid_json' }, 400, cors);
  }
  if (!body?.teams?.blue?.length || !body?.teams?.red?.length) return json({ error: 'incomplete_draft' }, 400, cors);

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const input = {
    dataVersion: body.dataVersion,
    bans: body.bans,
    teams: body.teams,
    scores: { blue: body.local.teams.blue.score, red: body.local.teams.red.score },
    draftText: body.local,
  };

  try {
    const message = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(Narrative) },
      system: SYSTEM,
      messages: [{ role: 'user', content: `밴픽 데이터:\n${JSON.stringify(input)}` }],
    });
    if (message.stop_reason === 'refusal' || !message.parsed_output) return json({ error: 'no_analysis' }, 502, cors);
    const narrative: AiNarrative = message.parsed_output;
    return json(narrative, 200, cors);
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return json({ error: 'ai_auth_failed' }, 503, cors);
    if (error instanceof Anthropic.RateLimitError) return json({ error: 'ai_rate_limited' }, 429, cors);
    if (error instanceof Anthropic.APIError) return json({ error: 'ai_error', status: error.status }, 502, cors);
    return json({ error: 'ai_unreachable' }, 502, cors);
  }
}
