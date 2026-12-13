import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { createApiApp, startTelegramBotPolling } from './server/app.js';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = createApiApp();
  const distPath = path.resolve(process.cwd(), 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' &&
      fs.existsSync(path.join(distPath, 'index.html')));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
    if (process.env.ENABLE_BOT_POLLING === 'true') {
      startTelegramBotPolling(process.env.TELEGRAM_WEBAPP_URL || '');
    }
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
}

startServer();
