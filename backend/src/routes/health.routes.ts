import { Router, type Request, type Response } from 'express';
import { env } from '../config/env';
import type { ApiSuccessResponse, HealthData } from '../types/api';

const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response<ApiSuccessResponse<HealthData>>) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'conversational-data-analyst-backend',
      environment: env.NODE_ENV,
      aiMode: env.AI_MODE,
      timestamp: new Date().toISOString(),
    },
  });
});

export { healthRouter };

