import { JobStatus, JobType } from '@prisma/client';
import { z } from 'zod';

const tagsPreprocessor = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return val;
}, z.array(z.string().min(1).max(40)).default([]));

const booleanPreprocessor = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true' || val === '1' || val.toLowerCase() === 'on';
  }
  return val;
}, z.boolean());

export const createJobSchema = z.object({
  title: z.string().min(3).max(200),
  company: z.string().min(2).max(150),
  role: z.string().min(2).max(150),
  location: z.string().min(2).max(150),
  jobType: z.nativeEnum(JobType).default(JobType.FULL_TIME),
  eligibility: z.string().max(500).optional(),
  salary: z.string().max(100).optional(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'deadline must be YYYY-MM-DD')
    .optional(),
  applyUrl: z.string().url('applyUrl must be a valid URL'),
  description: z.string().min(10).max(5000),
  tags: tagsPreprocessor,
  isPinned: booleanPreprocessor.default(false),
  isUrgent: booleanPreprocessor.default(false),
  status: z.nativeEnum(JobStatus).default(JobStatus.PUBLISHED),
});

export const updateJobSchema = createJobSchema.partial();

export const jobIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listJobsQuerySchema = z.object({
  jobType: z.nativeEnum(JobType).optional(),
  status: z.nativeEnum(JobStatus).optional(),
  isUrgent: z.enum(['true', 'false']).optional(),
  q: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
