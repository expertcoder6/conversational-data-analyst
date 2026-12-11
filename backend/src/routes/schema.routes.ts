import { Router } from 'express';
import { createSchemaController } from '../controllers/schema.controller';

export function createSchemaRouter(dbPath?: string): Router {
  const router = Router();
  router.get('/schema', createSchemaController(dbPath));
  return router;
}

