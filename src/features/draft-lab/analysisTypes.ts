/**
 * Shapes shared by the in-browser analysis engine and the server-side AI endpoint.
 * Kept free of browser / Vite imports so server/ can import it too.
 */

export type TeamKey = 'blue' | 'red';
export type RoleKey = 'top' | 'jungle' | 'mid' | 'adc' | 'support';

/** Team-level kit indicators, 0–10 (damage split in %). */
export interface TeamMetrics {
  ad: number;
  ap: number;
  tank: number;
  cc: number;
  engage: number;
  poke: number;
  mobility: number;
  utility: number;
  burst: number;
}

export interface ScorePart {
  key: 'damage' | 'frontline' | 'cc' | 'engage' | 'threat' | 'utility' | 'scaling';
  label: string;
  value: number;
  max: number;
}

export interface TeamReport {
  /** Composition completeness 0–100 (rule-based, not a win probability). */
  score: number;
  breakdown: ScorePart[];
  metrics: TeamMetrics;
  phases: { early: number; mid: number; late: number };
  strengths: string[];
  weaknesses: string[];
  synergy: string[];
  counters: string[];
  winConditions: string[];
}

export interface LaneNote {
  role: RoleKey;
  blue: string;
  red: string;
  note: string;
}

export interface PhaseNote {
  phase: 'early' | 'mid' | 'late';
  favored: TeamKey | 'even';
  note: string;
}

export interface DraftAnalysis {
  source: 'ai' | 'local';
  teams: Record<TeamKey, TeamReport>;
  lanes: LaneNote[];
  phaseNotes: PhaseNote[];
  verdict: string;
}

/** What the browser sends to POST /api/draft-analysis. */
export interface AnalysisRequest {
  dataVersion: string;
  bans: Record<TeamKey, string[]>;
  teams: Record<TeamKey, { id: string; name: string; role: RoleKey; tags: string[]; traits: Record<string, unknown> }[]>;
  /** The local engine's result: scores stay as computed, the AI rewrites the text. */
  local: DraftAnalysis;
}

/** Text the AI returns; merged over the local analysis. */
export interface AiNarrative {
  teams: Record<TeamKey, Pick<TeamReport, 'strengths' | 'weaknesses' | 'synergy' | 'counters' | 'winConditions'>>;
  lanes: { role: RoleKey; note: string }[];
  phaseNotes: PhaseNote[];
  verdict: string;
  /** Model that wrote the text, e.g. "Llama 3.3 70B · Cloudflare Workers AI". */
  provider?: string;
}
