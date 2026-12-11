/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * No `npm run dev`, atende /api/foto com o MESMO handler que roda na Vercel (api/foto.ts),
 * lendo a chave do .env.local. Assim não precisa de "vercel dev". A chave fica só no servidor.
 */
function apiFotoNoDev(): Plugin {
  return {
    name: 'api-foto-no-dev',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, '');
      // Uma variável já definida no terminal tem prioridade sobre o arquivo.
      if (process.env.UNSPLASH_ACCESS_KEY === undefined && env.UNSPLASH_ACCESS_KEY) {
        process.env.UNSPLASH_ACCESS_KEY = env.UNSPLASH_ACCESS_KEY;
      }
      server.middlewares.use('/api/foto', (req, res, next) => {
        server
          .ssrLoadModule('/api/foto.ts')
          .then((modulo) => (modulo.default as (a: typeof req, b: typeof res) => Promise<void>)(req, res))
          .catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), apiFotoNoDev()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'api/**/*.test.ts'],
    setupFiles: ['src/test-setup.ts'],
  },
});
