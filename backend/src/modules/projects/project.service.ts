import { Prisma, ProjectStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';

export class ProjectService {
  async list(query: {
    role?: string;
    q?: string;
    status?: ProjectStatus;
    page: number;
    limit: number;
  }) {
    const where: Prisma.ProjectListingWhereInput = {
      status: query.status ?? ProjectStatus.ACTIVE,
      ...(query.role ? { rolesRequired: { has: query.role.trim() } } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.projectListing.count({ where }),
      prisma.projectListing.findMany({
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
    const project = await prisma.projectListing.findUnique({ where: { id } });
    if (!project) throw new NotFoundError('Project listing not found');
    return project;
  }

  async create(data: {
    title: string;
    description: string;
    peopleRequired: number;
    rolesRequired: string[];
    contactEmail: string;
    contactPhone?: string;
  }) {
    return prisma.projectListing.create({
      data: {
        title: data.title.trim(),
        description: data.description.trim(),
        peopleRequired: data.peopleRequired,
        rolesRequired: data.rolesRequired,
        contactEmail: data.contactEmail.trim(),
        contactPhone: data.contactPhone?.trim() || null,
        status: ProjectStatus.ACTIVE,
      },
    });
  }

  async updateStatus(
    id: string,
    status: ProjectStatus,
    actor: { id: string; email: string; ip?: string }
  ) {
    const existing = await prisma.projectListing.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Project listing not found');

    const updated = await prisma.projectListing.update({
      where: { id },
      data: { status },
    });

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'PROJECT_STATUS_UPDATED',
      entityType: 'ProjectListing',
      entityId: id,
      metadata: { status },
      ipAddress: actor.ip,
    });

    return updated;
  }

  async remove(id: string, actor: { id: string; email: string; ip?: string }) {
    const existing = await prisma.projectListing.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Project listing not found');

    await prisma.projectListing.delete({ where: { id } });

    await recordAuditLog({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'PROJECT_DELETED',
      entityType: 'ProjectListing',
      entityId: id,
      metadata: { title: existing.title },
      ipAddress: actor.ip,
    });
  }
}

export const projectService = new ProjectService();
