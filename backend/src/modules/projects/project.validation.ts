import { ProjectStatus } from '@prisma/client';
import { z } from 'zod';

const rolesPreprocessor = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return val;
}, z.array(z.string().min(1).max(50)).min(1, 'At least one role is required'));

export const createProjectSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(3000),
  peopleRequired: z.coerce.number().int().min(1).max(20),
  rolesRequired: rolesPreprocessor,
  contactEmail: z.string().email('Valid contactEmail is required'),
  contactPhone: z.string().max(30).optional(),
});

export const updateProjectStatusSchema = z.object({
  status: z.nativeEnum(ProjectStatus),
});

export const projectIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listProjectsQuerySchema = z.object({
  role: z.string().max(50).optional(),
  q: z.string().max(100).optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
