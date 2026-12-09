/**
 * Cloudflare Worker entry for the AI DRAFT LAB analysis endpoint.
 *
 * Deploy (once): npx wrangler deploy server/worker.ts --name riotverse-draft --compatibility-date 2026-12-01
 * Secret:        npx wrangler secret put ANTHROPIC_API_KEY
 * Then build the site with VITE_DRAFT_API_URL=https://riotverse-draft.<account>.workers.dev
 */
import { handleDraftAnalysis, type DraftAnalysisEnv } from './draftAnalysis';

interface Env extends DraftAnalysisEnv {
  /** Comma-separated origins allowed to call the endpoint. */
  ALLOWED_ORIGINS?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? 'https://azbz0987.github.io').split(',').map((s) => s.trim());
    const cors: Record<string, string> = allowed.includes(origin)
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' }
      : {};
    return handleDraftAnalysis(request, env, cors);
  },
};
