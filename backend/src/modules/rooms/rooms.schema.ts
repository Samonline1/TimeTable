import { RoomStatus } from '@prisma/client';
import { z } from 'zod';

export const createRoomSchema = z.object({
  buildingId: z.string().min(1),
  roomNumber: z.string().min(1).max(30),
  capacity: z.coerce.number().int().positive().max(2000),
  floor: z.string().max(30).optional(),
  imageUrl: z.string().url('imageUrl must be a valid URL').optional(),
  status: z.nativeEnum(RoomStatus).default(RoomStatus.ACTIVE),
});

export const updateRoomSchema = createRoomSchema.partial().omit({ buildingId: true });

export const roomIdParamSchema = z.object({
  id: z.string().min(1),
});

export const listRoomsQuerySchema = z.object({
  buildingId: z.string().optional(),
  status: z.nativeEnum(RoomStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

export const searchRollQuerySchema = z.object({
  roll: z.string().min(1).max(60),
});

export const createAllocationSchema = z.object({
  roomId: z.string().min(1),
  rollNumber: z.string().min(1).max(60),
  seatNumber: z.string().min(1).max(40),
  examNote: z.string().max(200).optional(),
});
