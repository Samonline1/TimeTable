import { NotificationCategory, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class NotificationsService {
  async list(query: {
    program?: string;
    branch?: string;
    semester?: string;
    category?: NotificationCategory;
    all?: 'true' | 'false';
    page: number;
    limit: number;
  }) {
    const showAll = query.all === 'true' || (!query.program && !query.branch && !query.semester);
    const program = query.program?.trim().toLowerCase();
    const branch = query.branch?.trim().toLowerCase();
    const semester = query.semester?.trim().toLowerCase();

    const cacheKey = `notifications:list:${showAll ? 'all' : `${program ?? ''}:${branch ?? ''}:${semester ?? ''}`}:${query.category ?? 'all'}:${query.page}:${query.limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const baseWhere: Prisma.NotificationWhereInput = {
      isActive: true,
      ...(query.category ? { category: query.category } : {}),
    };

    const allActive = await prisma.notification.findMany({
      where: baseWhere,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });

    const filtered = showAll
      ? allActive
      : allActive.filter((n) => {
          if (n.isGlobal) return true;
          const progMatch =
            n.targetPrograms.length === 0 || (program && n.targetPrograms.includes(program));
          const branchMatch =
            n.targetBranches.length === 0 || (branch && n.targetBranches.includes(branch));
          const semMatch =
            n.targetSemesters.length === 0 || (semester && n.targetSemesters.includes(semester));
          return Boolean(progMatch && branchMatch && semMatch);
        });

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const items = filtered.slice(start, start + query.limit);

    const result = {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };

    await cacheSet(cacheKey, result, 120);
    return result;
  }

  async getById(id: string) {
    const cacheKey = `notifications:detail:${id}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const item = await prisma.notification.findUnique({ where: { id } });
    if (!item) throw new NotFoundError('Notification not found');

    await cacheSet(cacheKey, item, 120);
    return item;
  }

  async create(
    data: {
      title: string;
      message: string;
      category: NotificationCategory;
      source?: string;
      imageUrl?: string;
      targetPrograms: string[];
      targetBranches: string[];
      targetSemesters: string[];
      isGlobal: boolean;
      isActive: boolean;
    },
    actor: { id: string; email: string; ip?: string }
  ) {
    const autoGlobal =
      data.isGlobal ||
      (data.targetPrograms.length === 0 &&
        data.targetBranches.length === 0 &&
        data.targetSemesters.length === 0);

    const notification = await prisma.notification.create({
      data: {
        title: data.title.trim(),
        message: data.message.trim(),
        category: data.category,
        source: data.source?.trim() ?? null,
        imageUrl: data.imageUrl?.trim() ?? null,
        targetPrograms: data.targetPrograms,
        targetBranches: data.targetBranches,
        targetSemesters: data.targetSemesters,
        isGlobal: autoGlobal,
        isActive: data.isActive,
        createdById: actor.id,
      },
    });

    await cacheDelPattern('notifications:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'NOTIFICATION_CREATED',
      entityType: 'Notification',
      entityId: notification.id,
      metadata: { title: notification.title, category: notification.category },
      ipAddress: actor.ip,
    });

    return notification;
  }

  async update(
    id: string,
    data: Partial<{
      title: string;
      message: string;
      category: NotificationCategory;
      source?: string;
      imageUrl?: string;
      targetPrograms: string[];
      targetBranches: string[];
      targetSemesters: string[];
      isGlobal: boolean;
      isActive: boolean;
    }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Notification not found');

    const updated = await prisma.notification.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.message !== undefined ? { message: data.message.trim() } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.source !== undefined ? { source: data.source?.trim() ?? null } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl?.trim() ?? null } : {}),
        ...(data.targetPrograms !== undefined ? { targetPrograms: data.targetPrograms } : {}),
        ...(data.targetBranches !== undefined ? { targetBranches: data.targetBranches } : {}),
        ...(data.targetSemesters !== undefined ? { targetSemesters: data.targetSemesters } : {}),
        ...(data.isGlobal !== undefined ? { isGlobal: data.isGlobal } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });

    await cacheDelPattern('notifications:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'NOTIFICATION_UPDATED',
      entityType: 'Notification',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Notification not found');

    await prisma.notification.delete({ where: { id } });
    await cacheDelPattern('notifications:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'NOTIFICATION_DELETED',
      entityType: 'Notification',
      entityId: id,
      metadata: { title: existing.title },
      ipAddress: actor.ip,
    });
  }
}

export const notificationsService = new NotificationsService();
