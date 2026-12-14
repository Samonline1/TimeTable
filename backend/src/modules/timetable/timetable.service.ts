import { Prisma, TimetableStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';
import { parseTimeToMinutes } from './timetable.schema';

export class TimetableService {
  private inferShift(startTime: string): 'M' | 'E' {
    const mins = parseTimeToMinutes(startTime) ?? 0;
    return mins < 12 * 60 ? 'M' : 'E';
  }

  private async resolveSession(sessionKey?: string) {
    if (sessionKey) {
      return prisma.academicSession.findFirst({
        where: { OR: [{ id: sessionKey }, { code: sessionKey }] },
      });
    }
    return prisma.academicSession.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
    });
  }

  async getCoursesTree(sessionKey?: string) {
    const cacheKey = `timetable:courses:${sessionKey ?? 'default'}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const session = await this.resolveSession(sessionKey);
    const programs = await prisma.program.findMany({
      orderBy: { code: 'asc' },
      include: {
        branches: {
          orderBy: { code: 'asc' },
          include: {
            semesters: {
              orderBy: { code: 'asc' },
            },
          },
        },
      },
    });

    const result = {
      session: session
        ? {
            id: session.id,
            code: session.code,
            title: session.title,
            academicYear: session.academicYear,
            semesterType: session.semesterType,
            isCurrent: session.isCurrent,
          }
        : null,
      courses: programs.map((p) => ({
        id: p.code,
        name: p.name,
        branches: p.branches.map((b) => ({
          id: b.code,
          name: b.name,
          semesters: b.semesters.map((s) => ({
            id: s.code,
            label: s.label,
          })),
        })),
      })),
    };

    await cacheSet(cacheKey, result);
    return result;
  }

  async list(query: {
    session?: string;
    sessionId?: string;
    program?: string;
    branch?: string;
    semester?: string;
    status?: TimetableStatus;
    examDate?: string;
    page: number;
    limit: number;
  }) {
    const sessionKey = query.sessionId ?? query.session;
    const cacheKey = `timetable:${sessionKey ?? 'default'}:${query.program ?? 'all'}:${query.branch ?? 'all'}:${query.semester ?? 'all'}:${query.status ?? 'PUBLISHED'}:${query.examDate ?? 'all'}:${query.page}:${query.limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const session = await this.resolveSession(sessionKey);
    if (sessionKey && !session) {
      throw new NotFoundError(`Academic session '${sessionKey}' not found`);
    }

    const where: Prisma.TimetableEntryWhereInput = {
      ...(session ? { sessionId: session.id } : {}),
      ...(query.program ? { program: { code: query.program } } : {}),
      ...(query.branch ? { branch: { code: query.branch } } : {}),
      ...(query.semester ? { semester: { code: query.semester } } : {}),
      ...(query.status ? { status: query.status } : { status: TimetableStatus.PUBLISHED }),
      ...(query.examDate ? { examDate: new Date(`${query.examDate}T00:00:00.000Z`) } : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.timetableEntry.count({ where }),
      prisma.timetableEntry.findMany({
        where,
        orderBy: [{ examDate: 'asc' }, { startTime: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          session: { select: { id: true, code: true, title: true, academicYear: true } },
          program: { select: { id: true, code: true, name: true } },
          branch: { select: { id: true, code: true, name: true } },
          semester: { select: { id: true, code: true, label: true } },
        },
      }),
    ]);

    const items = rows.map((r) => ({
      id: r.id,
      session: r.session,
      program: r.program,
      branch: r.branch,
      semester: r.semester,
      code: r.subjectCode,
      name: r.subjectName,
      Date: r.examDate.toISOString().slice(0, 10),
      startTime: r.startTime,
      endTime: r.endTime,
      shift: r.shift,
      examType: r.examType,
      notes: r.notes,
      status: r.status,
      publishedAt: r.publishedAt,
    }));

    const result = {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };
    await cacheSet(cacheKey, result);
    return result;
  }

  async getTodayStats(dateOverride?: string) {
    const todayStr = dateOverride || new Date().toISOString().slice(0, 10);
    const cacheKey = `timetable:stats:today:${todayStr}`;
    const cached = await cacheGet<{
      date: string;
      totalExams: number;
      morningExams: number;
      eveningExams: number;
      computedAt: string;
    }>(cacheKey);
    if (cached) return cached;

    const targetDate = new Date(`${todayStr}T00:00:00.000Z`);

    let stat = await prisma.dailyExamStat.findUnique({
      where: { examDate: targetDate },
    });

    if (!stat) {
      stat = await this.recomputeDailyStat(todayStr);
    }

    const result = {
      date: todayStr,
      totalExams: stat.totalExams,
      morningExams: stat.morningExams,
      eveningExams: stat.eveningExams,
      computedAt: stat.computedAt.toISOString(),
    };

    // Cache until end of current UTC/local day (max 12h)
    await cacheSet(cacheKey, result, 3600);
    return result;
  }

  async recomputeDailyStat(dateStr = new Date().toISOString().slice(0, 10)) {
    const targetDate = new Date(`${dateStr}T00:00:00.000Z`);

    const [totalExams, morningExams, eveningExams] = await Promise.all([
      prisma.timetableEntry.count({
        where: { examDate: targetDate, status: TimetableStatus.PUBLISHED },
      }),
      prisma.timetableEntry.count({
        where: { examDate: targetDate, status: TimetableStatus.PUBLISHED, shift: 'M' },
      }),
      prisma.timetableEntry.count({
        where: { examDate: targetDate, status: TimetableStatus.PUBLISHED, shift: 'E' },
      }),
    ]);

    const stat = await prisma.dailyExamStat.upsert({
      where: { examDate: targetDate },
      update: { totalExams, morningExams, eveningExams, computedAt: new Date() },
      create: { examDate: targetDate, totalExams, morningExams, eveningExams },
    });

    await cacheDelPattern('timetable:stats:*');
    return stat;
  }

  async getById(id: string) {
    const entry = await prisma.timetableEntry.findUnique({
      where: { id },
      include: {
        session: { select: { id: true, code: true, title: true } },
        program: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, code: true, name: true } },
        semester: { select: { id: true, code: true, label: true } },
      },
    });
    if (!entry) {
      throw new NotFoundError('Timetable entry not found');
    }
    return entry;
  }

  async create(
    data: {
      sessionId: string;
      programCode: string;
      programName?: string;
      branchCode: string;
      branchName?: string;
      semesterCode: string;
      subjectCode: string;
      subjectName: string;
      examDate: string;
      startTime: string;
      endTime: string;
      shift?: 'M' | 'E';
      examType: string;
      notes?: string;
      status: TimetableStatus;
    },
    actor: { id: string; email: string; ip?: string }
  ) {
    const session = await prisma.academicSession.findFirst({
      where: { OR: [{ id: data.sessionId }, { code: data.sessionId }] },
    });
    if (!session) {
      throw new NotFoundError('Academic session not found');
    }

    const examDate = new Date(`${data.examDate}T00:00:00.000Z`);
    if (examDate < session.startDate || examDate > session.endDate) {
      throw new BadRequestError('examDate falls outside the academic session date range', [
        { field: 'examDate', message: `Must be between ${session.startDate.toISOString().slice(0, 10)} and ${session.endDate.toISOString().slice(0, 10)}` },
      ]);
    }

    const shift = data.shift ?? this.inferShift(data.startTime);

    const entry = await prisma.$transaction(async (tx) => {
      const program = await tx.program.upsert({
        where: { code: data.programCode.trim().toLowerCase() },
        update: {},
        create: {
          code: data.programCode.trim().toLowerCase(),
          name: data.programName?.trim() || data.programCode.trim().toUpperCase(),
        },
      });

      const branch = await tx.branch.upsert({
        where: { programId_code: { programId: program.id, code: data.branchCode.trim().toLowerCase() } },
        update: {},
        create: {
          programId: program.id,
          code: data.branchCode.trim().toLowerCase(),
          name: data.branchName?.trim() || data.branchCode.trim().toUpperCase(),
        },
      });

      const semester = await tx.semester.upsert({
        where: { branchId_code: { branchId: branch.id, code: data.semesterCode.trim() } },
        update: {},
        create: {
          branchId: branch.id,
          code: data.semesterCode.trim(),
          label: `Semester ${data.semesterCode.trim()}`,
        },
      });

      const subject = await tx.subject.upsert({
        where: { code_name: { code: data.subjectCode.trim(), name: data.subjectName.trim() } },
        update: {},
        create: { code: data.subjectCode.trim(), name: data.subjectName.trim() },
      });

      const duplicate = await tx.timetableEntry.findUnique({
        where: {
          sessionId_programId_branchId_semesterId_subjectCode_subjectName_examDate: {
            sessionId: session.id,
            programId: program.id,
            branchId: branch.id,
            semesterId: semester.id,
            subjectCode: subject.code,
            subjectName: subject.name,
            examDate,
          },
        },
      });
      if (duplicate) {
        throw new ConflictError('Duplicate timetable entry for this session, branch, semester, subject, and date');
      }

      return tx.timetableEntry.create({
        data: {
          sessionId: session.id,
          programId: program.id,
          branchId: branch.id,
          semesterId: semester.id,
          subjectId: subject.id,
          subjectCode: subject.code,
          subjectName: subject.name,
          examDate,
          startTime: data.startTime.trim(),
          endTime: data.endTime.trim(),
          shift,
          examType: data.examType.trim(),
          notes: data.notes?.trim() ?? null,
          status: data.status,
          publishedAt: data.status === TimetableStatus.PUBLISHED ? new Date() : null,
        },
      });
    });

    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'TIMETABLE_CREATED',
      entityType: 'TimetableEntry',
      entityId: entry.id,
      metadata: { subjectCode: entry.subjectCode, examDate: data.examDate, status: entry.status },
      ipAddress: actor.ip,
    });

    return entry;
  }

  async update(
    id: string,
    data: Partial<{
      subjectCode: string;
      subjectName: string;
      examDate: string;
      startTime: string;
      endTime: string;
      shift: 'M' | 'E';
      examType: string;
      notes: string | null;
      status: TimetableStatus;
    }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.timetableEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Timetable entry not found');
    }

    const nextStart = data.startTime ?? existing.startTime;
    const nextEnd = data.endTime ?? existing.endTime;
    const startMins = parseTimeToMinutes(nextStart);
    const endMins = parseTimeToMinutes(nextEnd);
    if (startMins === null || endMins === null || endMins <= startMins) {
      throw new BadRequestError('endTime must be after startTime', [
        { field: 'endTime', message: 'Invalid time range' },
      ]);
    }

    const updated = await prisma.timetableEntry.update({
      where: { id },
      data: {
        ...(data.subjectCode !== undefined ? { subjectCode: data.subjectCode.trim() } : {}),
        ...(data.subjectName !== undefined ? { subjectName: data.subjectName.trim() } : {}),
        ...(data.examDate !== undefined ? { examDate: new Date(`${data.examDate}T00:00:00.000Z`) } : {}),
        ...(data.startTime !== undefined ? { startTime: data.startTime.trim() } : {}),
        ...(data.endTime !== undefined ? { endTime: data.endTime.trim() } : {}),
        ...(data.shift !== undefined ? { shift: data.shift } : {}),
        ...(data.examType !== undefined ? { examType: data.examType.trim() } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.status !== undefined
          ? {
              status: data.status,
              ...(data.status === TimetableStatus.PUBLISHED && !existing.publishedAt
                ? { publishedAt: new Date() }
                : {}),
            }
          : {}),
      },
    });

    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: existing.status === TimetableStatus.PUBLISHED ? 'PUBLISHED_TIMETABLE_MODIFIED' : 'TIMETABLE_UPDATED',
      entityType: 'TimetableEntry',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async publish(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.timetableEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Timetable entry not found');
    }

    const published = await prisma.timetableEntry.update({
      where: { id },
      data: { status: TimetableStatus.PUBLISHED, publishedAt: new Date() },
    });

    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'TIMETABLE_PUBLISHED',
      entityType: 'TimetableEntry',
      entityId: published.id,
      ipAddress: actor.ip,
    });

    return published;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.timetableEntry.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Timetable entry not found');
    }

    await prisma.timetableEntry.delete({ where: { id } });
    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'TIMETABLE_DELETED',
      entityType: 'TimetableEntry',
      entityId: id,
      metadata: { subjectCode: existing.subjectCode },
      ipAddress: actor.ip,
    });
  }
}

export const timetableService = new TimetableService();
