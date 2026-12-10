/**
 * Cloudflare Worker entry for the AI DRAFT LAB analysis endpoint.
 *
 * Deploy:  npx wrangler deploy   (settings in wrangler.toml)
 * Secret:  npx wrangler secret put ANTHROPIC_API_KEY
 * Live at https://riotverse-draft.riotverse.workers.dev — the Pages build points VITE_DRAFT_API_URL there.
 */
import { handleDraftAnalysis, type DraftAnalysisEnv } from './draftAnalysis';

interface Env extends DraftAnalysisEnv {
  /** Comma-separated origins allowed to call the endpoint; "*" matches within one host label (e.g. https://riotverse*.vercel.app). */
  ALLOWED_ORIGINS?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? 'https://azbz0987.github.io').split(',').map((s) => s.trim());
    const matches = (pattern: string) =>
      pattern.includes('*')
        ? new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]*')}$`).test(origin)
        : pattern === origin;
    const cors: Record<string, string> = allowed.some(matches)
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' }
      : {};
    return handleDraftAnalysis(request, env, cors);
  },
};
