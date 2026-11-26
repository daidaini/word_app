import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
// @ts-expect-error ESM server module has no ambient .d.ts
import { createSqliteApiHandler } from './server/api.mjs';

function sqliteApiPlugin() {
  let sharedHandler: ReturnType<typeof createSqliteApiHandler> | null = null;

  const getHandler = () => {
    if (!sharedHandler) {
      sharedHandler = createSqliteApiHandler();
    }
    return sharedHandler;
  };

  return {
    name: 'sqlite-vocab-api',
    configureServer(server: { middlewares: { use: (fn: unknown) => void }; httpServer?: { once: (ev: string, cb: () => void) => void } | null }) {
      const handler = getHandler();
      server.middlewares.use((req: unknown, res: unknown, next: () => void) => {
        void handler.handleRequest(req, res, next);
      });
      server.httpServer?.once('close', () => {
        sharedHandler?.db.close();
        sharedHandler = null;
      });
    },
    configurePreviewServer(server: { middlewares: { use: (fn: unknown) => void }; httpServer?: { once: (ev: string, cb: () => void) => void } | null }) {
      const handler = getHandler();
      server.middlewares.use((req: unknown, res: unknown, next: () => void) => {
        void handler.handleRequest(req, res, next);
      });
      server.httpServer?.once('close', () => {
        sharedHandler?.db.close();
        sharedHandler = null;
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), sqliteApiPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.mjs'],
  },
});
