import { Prisma, RoomStatus } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { BadRequestError, NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class RoomsService {
  async list(query: { buildingId?: string; status?: RoomStatus; page: number; limit: number }) {
    const cacheKey = `rooms:list:${query.buildingId ?? 'all'}:${query.status ?? 'all'}:${query.page}:${query.limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const where: Prisma.RoomWhereInput = {
      ...(query.buildingId ? { buildingId: query.buildingId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.room.count({ where }),
      prisma.room.findMany({
        where,
        orderBy: [{ buildingId: 'asc' }, { roomNumber: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { building: { select: { id: true, code: true, name: true } } },
      }),
    ]);

    const result = {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };
    await cacheSet(cacheKey, result);
    return result;
  }

  async getById(id: string) {
    const cacheKey = `room:${id}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const room = await prisma.room.findUnique({
      where: { id },
      include: { building: true },
    });
    if (!room) throw new NotFoundError('Room not found');

    await cacheSet(cacheKey, room);
    return room;
  }

  async create(
    data: {
      buildingId: string;
      roomNumber: string;
      capacity: number;
      floor?: string;
      imageUrl?: string;
      status: RoomStatus;
    },
    actor: { id: string; email: string; ip?: string }
  ) {
    const building = await prisma.building.findFirst({
      where: { OR: [{ id: data.buildingId }, { code: data.buildingId.toUpperCase() }] },
    });
    if (!building) throw new NotFoundError('Building not found');

    const room = await prisma.room.create({
      data: {
        buildingId: building.id,
        roomNumber: data.roomNumber.trim(),
        capacity: data.capacity,
        floor: data.floor?.trim() ?? null,
        imageUrl: data.imageUrl?.trim() ?? null,
        status: data.status,
      },
    });

    await cacheDelPattern('room:*');
    await cacheDelPattern('rooms:*');
    await cacheDelPattern('building:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'ROOM_CREATED',
      entityType: 'Room',
      entityId: room.id,
      metadata: { buildingCode: building.code, roomNumber: room.roomNumber, capacity: room.capacity },
      ipAddress: actor.ip,
    });

    return room;
  }

  async update(
    id: string,
    data: Partial<{ roomNumber: string; capacity: number; floor?: string; imageUrl?: string; status: RoomStatus }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.room.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Room not found');

    const updated = await prisma.room.update({
      where: { id },
      data: {
        ...(data.roomNumber !== undefined ? { roomNumber: data.roomNumber.trim() } : {}),
        ...(data.capacity !== undefined ? { capacity: data.capacity } : {}),
        ...(data.floor !== undefined ? { floor: data.floor?.trim() ?? null } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl?.trim() ?? null } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });

    await cacheDelPattern('room:*');
    await cacheDelPattern('rooms:*');
    await cacheDelPattern('building:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'ROOM_UPDATED',
      entityType: 'Room',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async searchByRoll(roll: string) {
    const q = roll.trim();
    return prisma.roomSeatAllocation.findMany({
      where: {
        rollNumber: { contains: q, mode: 'insensitive' },
      },
      orderBy: [{ rollNumber: 'asc' }],
      take: 25,
      include: {
        room: {
          include: {
            building: true,
          },
        },
      },
    });
  }

  async listAllocationsByRoom(roomId: string) {
    return prisma.roomSeatAllocation.findMany({
      where: { roomId },
      orderBy: [{ seatNumber: 'asc' }, { rollNumber: 'asc' }],
    });
  }

  async upsertAllocation(data: {
    roomId: string;
    rollNumber: string;
    seatNumber: string;
    examNote?: string;
  }) {
    const room = await prisma.room.findUnique({ where: { id: data.roomId } });
    if (!room) throw new NotFoundError('Room not found');

    const rollNumber = data.rollNumber.trim();
    const seatNumber = data.seatNumber.trim();
    return prisma.roomSeatAllocation.upsert({
      where: {
        roomId_rollNumber: {
          roomId: data.roomId,
          rollNumber,
        },
      },
      update: {
        seatNumber,
        examNote: data.examNote?.trim() || null,
      },
      create: {
        roomId: data.roomId,
        rollNumber,
        seatNumber,
        examNote: data.examNote?.trim() || null,
      },
      include: {
        room: {
          include: { building: { select: { id: true, name: true, code: true } } },
        },
      },
    });
  }

  async deleteAllocation(allocationId: string) {
    const existing = await prisma.roomSeatAllocation.findUnique({ where: { id: allocationId } });
    if (!existing) throw new NotFoundError('Seat allocation not found');
    await prisma.roomSeatAllocation.delete({ where: { id: allocationId } });
    return { deletedId: allocationId };
  }

  async importAllocationsCsv(params: {
    buildingId: string;
    csvBuffer: Buffer;
    confirmUpdate: boolean;
  }) {
    const building = await prisma.building.findUnique({ where: { id: params.buildingId } });
    if (!building) throw new NotFoundError('Building not found');

    const records = parse(params.csvBuffer.toString('utf8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Array<Record<string, string>>;

    if (!records.length) {
      throw new BadRequestError('CSV file has no data rows');
    }

    const normalizedRows = records
      .map((row) => {
        const roomNumber = String(
          row.roomNumber ?? row.room ?? row.room_no ?? row.RoomNumber ?? ''
        ).trim();
        const rollNumber = String(
          row.rollNumber ?? row.roll ?? row.roll_no ?? row.RollNumber ?? ''
        ).trim();
        const seatNumber = String(
          row.seatNumber ?? row.seat ?? row.seat_no ?? row.SeatNumber ?? ''
        ).trim();
        const examNote = String(row.examNote ?? row.note ?? row.ExamNote ?? '').trim();
        return { roomNumber, rollNumber, seatNumber, examNote };
      })
      .filter((r) => r.roomNumber && r.rollNumber && r.seatNumber);

    if (!normalizedRows.length) {
      throw new BadRequestError(
        'CSV must contain roomNumber, rollNumber, and seatNumber columns with valid rows'
      );
    }

    const existingCount = await prisma.roomSeatAllocation.count({
      where: { room: { buildingId: params.buildingId } },
    });

    if (existingCount > 0 && !params.confirmUpdate) {
      return {
        requiresConfirmation: true,
        existingCount,
        rowCount: normalizedRows.length,
        message: `Building "${building.name}" already has ${existingCount} assigned seat(s). Do you want to update them with the new CSV data?`,
      };
    }

    const savedCount = await prisma.$transaction(async (tx) => {
      if (existingCount > 0 && params.confirmUpdate) {
        await tx.roomSeatAllocation.deleteMany({
          where: { room: { buildingId: params.buildingId } },
        });
      }

      const roomMap = new Map<string, string>();
      const existingRooms = await tx.room.findMany({
        where: { buildingId: params.buildingId },
        select: { id: true, roomNumber: true },
      });
      for (const rm of existingRooms) {
        roomMap.set(rm.roomNumber.toLowerCase(), rm.id);
      }

      for (const row of normalizedRows) {
        let roomId = roomMap.get(row.roomNumber.toLowerCase());
        if (!roomId) {
          const createdRoom = await tx.room.create({
            data: {
              buildingId: params.buildingId,
              roomNumber: row.roomNumber,
              capacity: 60,
            },
          });
          roomId = createdRoom.id;
          roomMap.set(row.roomNumber.toLowerCase(), roomId);
        }

        await tx.roomSeatAllocation.upsert({
          where: {
            roomId_rollNumber: {
              roomId,
              rollNumber: row.rollNumber,
            },
          },
          update: {
            seatNumber: row.seatNumber,
            examNote: row.examNote || null,
          },
          create: {
            roomId,
            rollNumber: row.rollNumber,
            seatNumber: row.seatNumber,
            examNote: row.examNote || null,
          },
        });
      }

      return normalizedRows.length;
    });

    await cacheDelPattern('rooms:*');
    await cacheDelPattern('buildings:*');
    await cacheDelPattern('building:*');

    return {
      requiresConfirmation: false,
      savedCount,
      message: `Saved ${savedCount} seat allocation(s) for ${building.name}.`,
    };
  }
}

export const roomsService = new RoomsService();
