import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createChatRouter } from './routes/chat.routes';
import { healthRouter } from './routes/health.routes';
import { createSchemaRouter } from './routes/schema.routes';

export interface AppOptions {
  dbPath?: string;
}

export function createApp(options: AppOptions = {}): express.Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '16kb' }));

  app.use('/api', healthRouter);
  app.use('/api', createSchemaRouter(options.dbPath));
  app.use('/api', createChatRouter(options.dbPath));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
