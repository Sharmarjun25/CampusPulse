import { z } from 'zod';

export function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim();
}

export const createFeedbackSchema = z.object({
  subject: z.string().trim().min(2, 'Subject is required').max(120),
  faculty: z.string().trim().min(2, 'Faculty is required').max(120),
  rating: z.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
  comments: z.string().trim().min(10, 'Comments must be at least 10 characters').max(1000),
  studentId: z.string().trim().max(64).optional(),
});

export const updateFeedbackSchema = z
  .object({
    subject: z.string().trim().min(2).max(120).optional(),
    faculty: z.string().trim().min(2).max(120).optional(),
    rating: z.number().int().min(1).max(5).optional(),
    comments: z.string().trim().min(10).max(1000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

