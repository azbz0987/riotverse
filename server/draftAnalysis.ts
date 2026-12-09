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

const SYSTEM_EN = `You are a League of Legends draft analyst writing the commentary for a draft simulator. Write in English.

Input: for each team, the five champions with position, Riot class tags and kit traits (0-10, extracted by rules from Riot Data Dragon stats and ability text, with the abilities their crowd control comes from), team totals, a phase power estimate, lane matchups and the simulator's own rule-based notes.

Write like a caster explaining the draft:
- Every list item is ONE complete sentence of 10 to 24 words that names the champions involved and explains why (e.g. "Ornn and Nautilus chain their knock-ups, so Jinx gets free time to clean up teamfights").
- strengths, weaknesses, synergy, counters and winConditions: 2 to 4 items each. counters = what this team should exploit or fear in the enemy draft.
- lanes: one sentence per lane in laneMatchups, naming both champions.
- phaseNotes: exactly early, mid and late. favored MUST equal phaseLeader for that phase; explain it in one sentence.
- verdict: 2 sentences comparing the drafts, mentioning the score gap.
- Never mention win rates, pick or ban rates, tiers or patch statistics: that data does not exist here. Never invent exact ability numbers.
- Use ONLY the champion names given in the input; never mention any other champion.
- No period at the end of a list item; the verdict may use one period between its two sentences. Answer with JSON only.`;

/** Free Cloudflare Workers AI model with JSON mode (10,000 Neurons/day on the Free plan). */
const WORKERS_AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export interface DraftAnalysisEnv {
  /** Claude (paid). Used first when set. */
  ANTHROPIC_API_KEY?: string;
  /** Cloudflare Workers AI binding (free tier). Used when there is no Anthropic key. */
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

function promptInput(body: AnalysisRequest) {
  return {
    dataVersion: body.dataVersion,
    bans: body.bans,
    teams: body.teams,
    scores: { blue: body.local.teams.blue.score, red: body.local.teams.red.score },
    draftText: body.local,
  };
}

/** English champion name from the Data Dragon id ("LeeSin" → "Lee Sin"); the site's data only has Korean names. */
const NAME_OVERRIDES: Record<string, string> = {
  MonkeyKing: 'Wukong', Kaisa: "Kai'Sa", Khazix: "Kha'Zix", Chogath: "Cho'Gath", Velkoz: "Vel'Koz", Belveth: "Bel'Veth",
  KogMaw: "Kog'Maw", RekSai: "Rek'Sai", KSante: "K'Sante", Nunu: 'Nunu & Willump', DrMundo: 'Dr. Mundo', JarvanIV: 'Jarvan IV',
  Renata: 'Renata Glasc', Leblanc: 'LeBlanc', FiddleSticks: 'Fiddlesticks',
};
const englishName = (id: string) => NAME_OVERRIDES[id] ?? id.replace(/([a-z])([A-Z])/g, '$1 $2');

/** Compact, model-friendly view of the draft (smaller open models follow this better than the raw analysis). */
function compactInput(body: AnalysisRequest) {
  const nameOf = new Map([...body.teams.blue, ...body.teams.red].map((c) => [c.id, englishName(c.id)]));
  const team = (t: 'blue' | 'red') => {
    const r = body.local.teams[t];
    return {
      score: r.score,
      champions: body.teams[t].map((c) => {
        const { evidence, phase: _phase, apShare: _ap, ...traits } = c.traits as Record<string, unknown> & { evidence?: { hardCC?: string[] } };
        return { name: englishName(c.id), position: c.role, classes: c.tags, ...traits, hardCrowdControl: evidence?.hardCC ?? [] };
      }),
      totals: r.metrics,
      phasePower: r.phases,
      ruleNotes: { strengths: r.strengths, weaknesses: r.weaknesses, synergy: r.synergy, counters: r.counters, winConditions: r.winConditions },
    };
  };
  return {
    blue: team('blue'),
    red: team('red'),
    phaseLeader: Object.fromEntries(body.local.phaseNotes.map((p) => [p.phase, p.favored])),
    laneMatchups: body.local.lanes.map((l) => ({ position: l.role, blue: nameOf.get(l.blue) ?? l.blue, red: nameOf.get(l.red) ?? l.red, ruleNote: l.note })),
  };
}

async function withClaude(body: AnalysisRequest, apiKey: string): Promise<AiNarrative | Response> {
  const client = new Anthropic({ apiKey });
  try {
    const message = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: betaZodOutputFormat(Narrative) },
      system: SYSTEM,
      messages: [{ role: 'user', content: `밴픽 데이터:
${JSON.stringify(promptInput(body))}` }],
    });
    if (message.stop_reason === 'refusal' || !message.parsed_output) return json({ error: 'no_analysis' }, 502);
    return message.parsed_output;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return json({ error: 'ai_auth_failed' }, 503);
    if (error instanceof Anthropic.RateLimitError) return json({ error: 'ai_rate_limited' }, 429);
    if (error instanceof Anthropic.APIError) return json({ error: 'ai_error', status: error.status }, 502);
    return json({ error: 'ai_unreachable' }, 502);
  }
}

async function withWorkersAi(body: AnalysisRequest, ai: NonNullable<DraftAnalysisEnv['AI']>): Promise<AiNarrative | Response> {
  try {
    const result = (await ai.run(WORKERS_AI_MODEL, {
      messages: [
        { role: 'system', content: SYSTEM_EN },
        { role: 'user', content: `Draft data:
${JSON.stringify(compactInput(body))}` },
      ],
      response_format: { type: 'json_schema', json_schema: z.toJSONSchema(Narrative) },
      max_tokens: 3000,
    })) as { response?: unknown };
    const raw = typeof result?.response === 'string' ? JSON.parse(result.response) : result?.response;
    const parsed = Narrative.safeParse(raw);
    return parsed.success ? parsed.data : json({ error: 'no_analysis' }, 502);
  } catch {
    // Daily free allocation used up, JSON mode not met, or the model is unavailable.
    return json({ error: 'ai_unavailable' }, 502);
  }
}

export async function handleDraftAnalysis(request: Request, env: DraftAnalysisEnv, cors: Record<string, string> = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);
  if (!env.ANTHROPIC_API_KEY && !env.AI) return json({ error: 'ai_not_configured' }, 503, cors);

  let body: AnalysisRequest;
  try {
    body = (await request.json()) as AnalysisRequest;
  } catch {
    return json({ error: 'invalid_json' }, 400, cors);
  }
  if (!body?.teams?.blue?.length || !body?.teams?.red?.length) return json({ error: 'incomplete_draft' }, 400, cors);

  const provider = env.ANTHROPIC_API_KEY ? 'Claude Opus 5.5' : 'Llama 3.3 70B · Cloudflare Workers AI';
  const out = env.ANTHROPIC_API_KEY ? await withClaude(body, env.ANTHROPIC_API_KEY) : await withWorkersAi(body, env.AI!);
  if (out instanceof Response) {
    cors && Object.entries(cors).forEach(([k, v]) => out.headers.set(k, v));
    return out;
  }
  return json({ ...out, provider }, 200, cors);
}
