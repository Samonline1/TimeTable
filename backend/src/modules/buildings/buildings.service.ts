import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class BuildingsService {
  async list(page: number, limit: number) {
    const cacheKey = `buildings:list:${page}:${limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const [total, items] = await Promise.all([
      prisma.building.count(),
      prisma.building.findMany({
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { _count: { select: { rooms: true } } },
      }),
    ]);

    const result = {
      items,
      meta: buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
    };
    await cacheSet(cacheKey, result);
    return result;
  }

  async getById(id: string) {
    const cacheKey = `building:${id}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const building = await prisma.building.findFirst({
      where: { OR: [{ id }, { code: id.toUpperCase() }] },
      include: { rooms: { orderBy: { roomNumber: 'asc' } } },
    });
    if (!building) throw new NotFoundError('Building not found');

    await cacheSet(cacheKey, building);
    return building;
  }

  async create(
    data: { code: string; name: string; description?: string; imageUrl?: string; location?: string },
    actor: { id: string; email: string; ip?: string }
  ) {
    const building = await prisma.building.create({
      data: {
        code: data.code.trim().toUpperCase(),
        name: data.name.trim(),
        description: data.description?.trim() ?? null,
        imageUrl: data.imageUrl?.trim() ?? null,
        location: data.location?.trim() ?? null,
      },
    });

    await cacheDelPattern('building:*');
    await cacheDelPattern('buildings:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'BUILDING_CREATED',
      entityType: 'Building',
      entityId: building.id,
      metadata: { code: building.code, name: building.name },
      ipAddress: actor.ip,
    });

    return building;
  }

  async update(
    id: string,
    data: Partial<{ name: string; description?: string; imageUrl?: string; location?: string }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.building.findFirst({
      where: { OR: [{ id }, { code: id.toUpperCase() }] },
    });
    if (!existing) throw new NotFoundError('Building not found');

    const updated = await prisma.building.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description?.trim() ?? null } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl?.trim() ?? null } : {}),
        ...(data.location !== undefined ? { location: data.location?.trim() ?? null } : {}),
      },
    });

    await cacheDelPattern('building:*');
    await cacheDelPattern('buildings:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'BUILDING_UPDATED',
      entityType: 'Building',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.building.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Building not found');

    await prisma.building.delete({ where: { id } });

    await cacheDelPattern('building:*');
    await cacheDelPattern('buildings:*');
    await cacheDelPattern('rooms:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'BUILDING_DELETED',
      entityType: 'Building',
      entityId: id,
      metadata: { code: existing.code, name: existing.name },
      ipAddress: actor.ip,
    });

    return { deletedId: id };
  }
}

export const buildingsService = new BuildingsService();
