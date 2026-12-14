import { Prisma, SessionStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class SessionsService {
  async list(query: { status?: SessionStatus; academicYear?: string; page: number; limit: number }) {
    const cacheKey = `sessions:list:${query.status ?? 'all'}:${query.academicYear ?? 'all'}:${query.page}:${query.limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const where: Prisma.AcademicSessionWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.academicYear ? { academicYear: query.academicYear } : {}),
    };

    const [total, items] = await Promise.all([
      prisma.academicSession.count({ where }),
      prisma.academicSession.findMany({
        where,
        orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const result = {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };
    await cacheSet(cacheKey, result);
    return result;
  }

  async getById(sessionId: string) {
    const cacheKey = `sessions:detail:${sessionId}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const session = await prisma.academicSession.findFirst({
      where: { OR: [{ id: sessionId }, { code: sessionId }] },
    });

    if (!session) {
      throw new NotFoundError('Academic session not found');
    }

    await cacheSet(cacheKey, session);
    return session;
  }

  async create(
    data: {
      code: string;
      academicYear?: string;
      semesterType: string;
      examType: string;
      title: string;
      startDate?: string;
      endDate?: string;
      status: SessionStatus;
      isCurrent: boolean;
    },
    actor: { id: string; email: string; ip?: string }
  ) {
    const todayIso = new Date().toISOString().slice(0, 10);
    const defaultEndIso = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);
    const startStr = data.startDate || todayIso;
    const endStr = data.endDate || defaultEndIso;

    const session = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicSession.updateMany({ where: { isCurrent: true }, data: { isCurrent: false } });
      }
      return tx.academicSession.create({
        data: {
          code: data.code.trim(),
          academicYear: (data.academicYear || '2025-2026').trim(),
          semesterType: data.semesterType.trim(),
          examType: data.examType.trim(),
          title: data.title.trim(),
          startDate: new Date(`${startStr}T00:00:00.000Z`),
          endDate: new Date(`${endStr}T00:00:00.000Z`),
          status: data.status,
          isCurrent: data.isCurrent,
        },
      });
    });

    await cacheDelPattern('sessions:*');
    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'SESSION_CREATED',
      entityType: 'AcademicSession',
      entityId: session.id,
      metadata: { code: session.code, status: session.status },
      ipAddress: actor.ip,
    });

    return session;
  }

  async update(
    sessionId: string,
    data: Partial<{
      academicYear: string;
      semesterType: string;
      examType: string;
      title: string;
      startDate: string;
      endDate: string;
      status: SessionStatus;
      isCurrent: boolean;
    }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.academicSession.findFirst({
      where: { OR: [{ id: sessionId }, { code: sessionId }] },
    });
    if (!existing) {
      throw new NotFoundError('Academic session not found');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicSession.updateMany({
          where: { isCurrent: true, id: { not: existing.id } },
          data: { isCurrent: false },
        });
      }
      return tx.academicSession.update({
        where: { id: existing.id },
        data: {
          ...(data.academicYear !== undefined ? { academicYear: data.academicYear.trim() } : {}),
          ...(data.semesterType !== undefined ? { semesterType: data.semesterType.trim() } : {}),
          ...(data.examType !== undefined ? { examType: data.examType.trim() } : {}),
          ...(data.title !== undefined ? { title: data.title.trim() } : {}),
          ...(data.startDate !== undefined ? { startDate: new Date(`${data.startDate}T00:00:00.000Z`) } : {}),
          ...(data.endDate !== undefined ? { endDate: new Date(`${data.endDate}T00:00:00.000Z`) } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.isCurrent !== undefined ? { isCurrent: data.isCurrent } : {}),
        },
      });
    });

    await cacheDelPattern('sessions:*');
    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'SESSION_UPDATED',
      entityType: 'AcademicSession',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async clearTimetables(sessionId: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.academicSession.findFirst({
      where: { OR: [{ id: sessionId }, { code: sessionId }] },
    });
    if (!existing) {
      throw new NotFoundError('Academic session not found');
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const res = await tx.timetableEntry.deleteMany({
        where: { sessionId: existing.id },
      });
      await tx.dailyExamStat.deleteMany({});
      return res;
    });

    await cacheDelPattern('sessions:*');
    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'SESSION_TIMETABLES_CLEARED',
      entityType: 'AcademicSession',
      entityId: existing.id,
      metadata: { code: existing.code, deletedCount: deleted.count },
      ipAddress: actor.ip,
    });

    return { deletedCount: deleted.count, code: existing.code };
  }

  async remove(sessionId: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.academicSession.findFirst({
      where: { OR: [{ id: sessionId }, { code: sessionId }] },
    });
    if (!existing) {
      throw new NotFoundError('Academic session not found');
    }

    await prisma.$transaction(async (tx) => {
      await tx.timetableEntry.deleteMany({ where: { sessionId: existing.id } });
      await tx.academicSession.delete({ where: { id: existing.id } });
      await tx.dailyExamStat.deleteMany({});
    });

    await cacheDelPattern('sessions:*');
    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'SESSION_DELETED',
      entityType: 'AcademicSession',
      entityId: existing.id,
      metadata: { code: existing.code },
      ipAddress: actor.ip,
    });
  }
}

export const sessionsService = new SessionsService();
