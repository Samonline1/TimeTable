import { SessionStatus } from '@prisma/client';
import { z } from 'zod';

export const createSessionSchema = z
  .object({
    code: z.string().min(2).max(50),
    academicYear: z.string().min(4).max(20).optional().default('2025-2026'),
    semesterType: z.string().min(2).max(20),
    examType: z.string().min(2).max(40).default('END_SEMESTER'),
    title: z.string().min(3).max(200),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD')
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD')
      .optional(),
    status: z.nativeEnum(SessionStatus).default(SessionStatus.PUBLISHED),
    isCurrent: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate);
      }
      return true;
    },
    {
      message: 'endDate must be on or after startDate',
      path: ['endDate'],
    }
  );

export const updateSessionSchema = z
  .object({
    academicYear: z.string().min(4).max(20).optional(),
    semesterType: z.string().min(2).max(20).optional(),
    examType: z.string().min(2).max(40).optional(),
    title: z.string().min(3).max(200).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate must be YYYY-MM-DD').optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate must be YYYY-MM-DD').optional(),
    status: z.nativeEnum(SessionStatus).optional(),
    isCurrent: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate);
      }
      return true;
    },
    { message: 'endDate must be on or after startDate', path: ['endDate'] }
  );

export const listSessionsQuerySchema = z.object({
  status: z.nativeEnum(SessionStatus).optional(),
  academicYear: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().min(1),
});
