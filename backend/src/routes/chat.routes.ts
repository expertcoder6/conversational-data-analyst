import { Router } from 'express';
import { createChatController } from '../controllers/chat.controller';

export function createChatRouter(dbPath?: string): Router {
  const router = Router();
  router.post('/chat', createChatController(dbPath));
  return router;
}

