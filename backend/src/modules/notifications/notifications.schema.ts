import { NotificationCategory } from '@prisma/client';
import { z } from 'zod';

const stringArrayPreprocessor = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  if (Array.isArray(val)) {
    return val.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  }
  return val;
}, z.array(z.string().min(1).max(50)).default([]));

const boolPreprocessor = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val.toLowerCase() === 'true' || val === '1' || val.toLowerCase() === 'on';
  }
  return val;
}, z.boolean());

export const createNotificationSchema = z.object({
  title: z.string().min(3).max(200),
  message: z.string().min(5).max(4000),
  category: z.nativeEnum(NotificationCategory).default(NotificationCategory.GENERAL),
  source: z.string().max(150).optional(),
  imageUrl: z.string().url('imageUrl must be a valid URL').optional(),
  targetPrograms: stringArrayPreprocessor,
  targetBranches: stringArrayPreprocessor,
  targetSemesters: stringArrayPreprocessor,
  isGlobal: boolPreprocessor.default(false),
  isActive: boolPreprocessor.default(true),
});

export const updateNotificationSchema = createNotificationSchema.partial();

export const notificationIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listNotificationsQuerySchema = z.object({
  program: z.string().optional(),
  branch: z.string().optional(),
  semester: z.string().optional(),
  category: z.nativeEnum(NotificationCategory).optional(),
  all: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(30),
});
