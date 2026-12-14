import { JobStatus, JobType, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { cacheDelPattern, cacheGet, cacheSet } from '../../config/redis';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class JobsService {
  async list(query: {
    jobType?: JobType;
    status?: JobStatus;
    isUrgent?: 'true' | 'false';
    q?: string;
    page: number;
    limit: number;
  }) {
    const status = query.status ?? JobStatus.PUBLISHED;
    const cacheKey = `jobs:list:${status}:${query.jobType ?? 'all'}:${query.isUrgent ?? 'all'}:${query.q ?? ''}:${query.page}:${query.limit}`;
    const cached = await cacheGet<{ items: unknown[]; meta: Record<string, unknown> }>(cacheKey);
    if (cached) return cached;

    const where: Prisma.JobPostingWhereInput = {
      status,
      ...(query.jobType ? { jobType: query.jobType } : {}),
      ...(query.isUrgent !== undefined ? { isUrgent: query.isUrgent === 'true' } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { company: { contains: query.q, mode: 'insensitive' } },
              { role: { contains: query.q, mode: 'insensitive' } },
              { location: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.jobPosting.count({ where }),
      prisma.jobPosting.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { isUrgent: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const result = {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total) as unknown as Record<string, unknown>,
    };
    await cacheSet(cacheKey, result, 120);
    return result;
  }

  async getById(id: string) {
    const cacheKey = `jobs:detail:${id}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return cached;

    const job = await prisma.jobPosting.findUnique({ where: { id } });
    if (!job) throw new NotFoundError('Job posting not found');

    await cacheSet(cacheKey, job, 120);
    return job;
  }

  async create(
    data: {
      title: string;
      company: string;
      role: string;
      location: string;
      jobType: JobType;
      eligibility?: string;
      salary?: string;
      deadline?: string;
      applyUrl: string;
      description: string;
      tags: string[];
      isPinned: boolean;
      isUrgent: boolean;
      status: JobStatus;
    },
    actor: { id: string; email: string; ip?: string }
  ) {
    const job = await prisma.jobPosting.create({
      data: {
        title: data.title.trim(),
        company: data.company.trim(),
        role: data.role.trim(),
        location: data.location.trim(),
        jobType: data.jobType,
        eligibility: data.eligibility?.trim() ?? null,
        salary: data.salary?.trim() ?? null,
        deadline: data.deadline ? new Date(`${data.deadline}T00:00:00.000Z`) : null,
        applyUrl: data.applyUrl.trim(),
        description: data.description.trim(),
        tags: data.tags,
        isPinned: data.isPinned,
        isUrgent: data.isUrgent,
        status: data.status,
        publishedAt: data.status === JobStatus.PUBLISHED ? new Date() : null,
        createdById: actor.id,
      },
    });

    await cacheDelPattern('jobs:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'JOB_CREATED',
      entityType: 'JobPosting',
      entityId: job.id,
      metadata: { title: job.title, company: job.company, status: job.status },
      ipAddress: actor.ip,
    });

    return job;
  }

  async update(
    id: string,
    data: Partial<{
      title: string;
      company: string;
      role: string;
      location: string;
      jobType: JobType;
      eligibility: string;
      salary: string;
      deadline: string;
      applyUrl: string;
      description: string;
      tags: string[];
      isPinned: boolean;
      isUrgent: boolean;
      status: JobStatus;
    }>,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.jobPosting.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Job posting not found');

    const updated = await prisma.jobPosting.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title.trim() } : {}),
        ...(data.company !== undefined ? { company: data.company.trim() } : {}),
        ...(data.role !== undefined ? { role: data.role.trim() } : {}),
        ...(data.location !== undefined ? { location: data.location.trim() } : {}),
        ...(data.jobType !== undefined ? { jobType: data.jobType } : {}),
        ...(data.eligibility !== undefined ? { eligibility: data.eligibility.trim() } : {}),
        ...(data.salary !== undefined ? { salary: data.salary.trim() } : {}),
        ...(data.deadline !== undefined ? { deadline: new Date(`${data.deadline}T00:00:00.000Z`) } : {}),
        ...(data.applyUrl !== undefined ? { applyUrl: data.applyUrl.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description.trim() } : {}),
        ...(data.tags !== undefined ? { tags: data.tags } : {}),
        ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
        ...(data.isUrgent !== undefined ? { isUrgent: data.isUrgent } : {}),
        ...(data.status !== undefined
          ? {
              status: data.status,
              ...(data.status === JobStatus.PUBLISHED && !existing.publishedAt
                ? { publishedAt: new Date() }
                : {}),
            }
          : {}),
      },
    });

    await cacheDelPattern('jobs:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'JOB_UPDATED',
      entityType: 'JobPosting',
      entityId: updated.id,
      metadata: data as Record<string, unknown>,
      ipAddress: actor.ip,
    });

    return updated;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.jobPosting.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Job posting not found');

    await prisma.jobPosting.delete({ where: { id } });
    await cacheDelPattern('jobs:*');

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'JOB_DELETED',
      entityType: 'JobPosting',
      entityId: id,
      metadata: { title: existing.title, company: existing.company },
      ipAddress: actor.ip,
    });
  }
}

export const jobsService = new JobsService();
