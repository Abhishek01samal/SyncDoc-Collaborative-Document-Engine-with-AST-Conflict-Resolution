import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config';
import { documentsRouter } from './routes/documents';

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'syncdoc-backend' });
  });

  app.use('/api/documents', documentsRouter);

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const status = message.includes('not found') ? 404 : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: message });
  });

  return app;
}
