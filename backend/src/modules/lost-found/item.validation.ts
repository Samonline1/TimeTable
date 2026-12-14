import { LostFoundStatus, LostFoundType } from '@prisma/client';
import { z } from 'zod';

export const createItemSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(3000),
  category: z.string().min(2).max(60),
  type: z.nativeEnum(LostFoundType),
  imageUrl: z.string().url('imageUrl must be a valid URL').optional().or(z.literal('')),
  location: z.string().min(2).max(160),
  contactEmail: z.string().email('Valid contactEmail is required'),
  contactPhone: z.string().max(30).optional(),
  claimInstructions: z.string().min(5).max(1000),
});

export const updateItemStatusSchema = z.object({
  status: z.nativeEnum(LostFoundStatus),
});

export const itemIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listItemsQuerySchema = z.object({
  type: z.nativeEnum(LostFoundType).optional(),
  category: z.string().max(60).optional(),
  location: z.string().max(160).optional(),
  status: z.nativeEnum(LostFoundStatus).optional(),
  q: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
