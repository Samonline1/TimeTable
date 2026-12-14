import { z } from 'zod';

export const createBuildingSchema = z.object({
  code: z.string().min(1).max(30),
  name: z.string().min(2).max(150),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url('imageUrl must be a valid URL (e.g. Cloudinary URL)').optional(),
  location: z.string().max(200).optional(),
});

export const updateBuildingSchema = createBuildingSchema.partial().omit({ code: true });

export const buildingIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listBuildingsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});
