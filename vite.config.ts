import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Local dev only: serves the AI DRAFT LAB analysis endpoint at /riotverse/api/draft-analysis
 * using ANTHROPIC_API_KEY from .env.local (never bundled into the client).
 */
function draftAnalysisDevApi(apiKey: string | undefined): Plugin {
  return {
    name: 'riotverse-draft-analysis-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/riotverse/api/draft-analysis', async (req, res) => {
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

// GitHub Pages serves the site at https://azbz0987.github.io/riotverse/
// The base must match the repository name exactly (case-sensitive).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: '/riotverse/',
    plugins: [react(), draftAnalysisDevApi(env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
