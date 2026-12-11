import { z } from 'zod';

export const chatRequestSchema = z.object({
  question: z
    .string({
      error: (issue) =>
        issue.input === undefined ? 'Question is required' : 'Question must be a string',
    })
    .trim()
    .min(3, 'Question must be at least 3 characters long')
    .max(500, 'Question must not exceed 500 characters'),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;

