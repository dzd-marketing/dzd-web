import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');

    // DEV ONLY — when PREVIEW_SL=1 the dev server serves the Sri Lankan
    // Audience preview harness at "/" (sl-preview.html) so it can be opened
    // inside a sandboxed live-preview iframe without a logged-in account.
    // Never affects `vite build` (only index.html is bundled).
    const slPreviewRoot = env.PREVIEW_SL === '1';

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        // Allow the Arena/e2b live-preview host (*.e2b.app) in dev
        allowedHosts: ['.e2b.app'],
      },
      plugins: [
        react(),
        ...(slPreviewRoot
          ? [{
              name: 'sl-preview-root',
              configureServer(server: any) {
                server.middlewares.use((req: any, _res: any, next: any) => {
                  if (req.url === '/' || req.url === '') req.url = '/sl-preview.html';
                  next();
                });
              },
            }]
          : []),
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
