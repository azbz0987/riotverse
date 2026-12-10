import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Local dev only: serves the AI DRAFT LAB analysis endpoint at <base>api/draft-analysis
 * using ANTHROPIC_API_KEY from .env.local (never bundled into the client).
 */
function draftAnalysisDevApi(base: string, apiKey: string | undefined): Plugin {
  return {
    name: 'riotverse-draft-analysis-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(`${base}api/draft-analysis`, async (req, res) => {
        const { handleDraftAnalysis } = (await server.ssrLoadModule('/server/draftAnalysis.ts')) as typeof import('./server/draftAnalysis');
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const request = new Request('http://localhost/api/draft-analysis', {
          method: req.method,
          headers: { 'content-type': 'application/json' },
          body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
        });
        const response = await handleDraftAnalysis(request, { ANTHROPIC_API_KEY: apiKey });
        res.statusCode = response.status;
        response.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await response.text());
      });
    },
  };
}

/**
 * Where the site is served from:
 * - GitHub Pages: https://azbz0987.github.io/riotverse/ (base must match the repository name, case-sensitive)
 * - Vercel: the domain root (Vercel sets VERCEL=1 during its build)
 * BASE_PATH overrides both.
 */
const BASE = process.env.BASE_PATH || (process.env.VERCEL ? '/' : '/riotverse/');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: BASE,
    plugins: [react(), draftAnalysisDevApi(BASE, env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
