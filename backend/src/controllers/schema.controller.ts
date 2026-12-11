import type { NextFunction, Request, Response } from 'express';
import { getSchemaOverview } from '../services/schemaService';
import type { SchemaResponseData } from '../types/analyst';
import type { ApiSuccessResponse } from '../types/api';

export function createSchemaController(dbPath?: string) {
  return function getSchema(
    _req: Request,
    res: Response<ApiSuccessResponse<SchemaResponseData>>,
    next: NextFunction,
  ): void {
    try {
      const data = getSchemaOverview(dbPath);
      res.status(200).json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  };
}

