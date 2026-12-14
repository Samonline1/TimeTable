import { LostFoundStatus, LostFoundType, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class ItemService {
  async list(query: {
    type?: LostFoundType;
    category?: string;
    location?: string;
    status?: LostFoundStatus;
    q?: string;
    page: number;
    limit: number;
  }) {
    const where: Prisma.LostFoundItemWhereInput = {
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: { equals: query.category.trim(), mode: 'insensitive' } } : {}),
      ...(query.location ? { location: { contains: query.location.trim(), mode: 'insensitive' } } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
              { location: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.lostFoundItem.count({ where }),
      prisma.lostFoundItem.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };
  }

  async getById(id: string) {
    const item = await prisma.lostFoundItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundError('Lost & Found item not found');
    return item;
  }

  async create(data: {
    title: string;
    description: string;
    category: string;
    type: LostFoundType;
    imageUrl?: string;
    location: string;
    contactEmail: string;
    contactPhone?: string;
    claimInstructions: string;
  }) {
    return prisma.lostFoundItem.create({
      data: {
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category.trim(),
        type: data.type,
        imageUrl: data.imageUrl?.trim() || null,
        location: data.location.trim(),
        contactEmail: data.contactEmail.trim(),
        contactPhone: data.contactPhone?.trim() || null,
        claimInstructions: data.claimInstructions.trim(),
        status: LostFoundStatus.OPEN,
      },
    });
  }

  async updateStatus(
    id: string,
    status: LostFoundStatus,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.lostFoundItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Lost & Found item not found');

    const updated = await prisma.lostFoundItem.update({
      where: { id },
      data: { status },
    });

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'LOST_FOUND_STATUS_UPDATED',
      entityType: 'LostFoundItem',
      entityId: id,
      metadata: { status },
      ipAddress: actor.ip,
    });

    return updated;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.lostFoundItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Lost & Found item not found');

    await prisma.lostFoundItem.delete({ where: { id } });

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'LOST_FOUND_DELETED',
      entityType: 'LostFoundItem',
      entityId: id,
      metadata: { title: existing.title },
      ipAddress: actor.ip,
    });
  }
}

export const itemService = new ItemService();
