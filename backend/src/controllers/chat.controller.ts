import type { NextFunction, Request, Response } from 'express';
import { analyzeQuestion } from '../services/analystService';
import type { AnalystResponseData } from '../types/analyst';
import type { ApiSuccessResponse } from '../types/api';
import { chatRequestSchema } from '../validators/chatValidator';

export function createChatController(dbPath?: string) {
  return function postChat(
    req: Request,
    res: Response<ApiSuccessResponse<AnalystResponseData>>,
    next: NextFunction,
  ): void {
    try {
      const parsed = chatRequestSchema.parse(req.body);
      const data = analyzeQuestion(parsed.question, dbPath);
      res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  };
}

