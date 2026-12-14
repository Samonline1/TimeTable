import { AdminRole, LostFoundStatus, LostFoundType, ProjectStatus } from '@prisma/client';
import { Request, Response, Router } from 'express';
import { prisma } from '../../config/database';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import {
  BUILDER_LINK_SETTING_KEY,
  getSettingValue,
  isFeatureEnabled,
  ROOM_LOCATOR_SETTING_KEY,
  setFeatureEnabled,
  setSettingValue,
} from '../../middleware/feature-flag';
import { asyncHandler } from '../../utils/async-handler';
import { BadRequestError } from '../../utils/app-error';
import { sendSuccess } from '../../utils/response';
import { buildingsService } from '../buildings/buildings.service';
import { itemService } from '../lost-found/item.service';
import { projectService } from '../projects/project.service';
import { roomsService } from '../rooms/rooms.service';

const router = Router();

router.use(authenticate, authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN));

router.get(
  '/dashboard',
  asyncHandler(async (_req: Request, res: Response) => {
    const [
      totalProjects,
      activeProjects,
      totalLost,
      totalFound,
      resolvedItems,
      recentProjects,
      recentItems,
    ] = await Promise.all([
      prisma.projectListing.count(),
      prisma.projectListing.count({ where: { status: ProjectStatus.ACTIVE } }),
      prisma.lostFoundItem.count({ where: { type: LostFoundType.LOST } }),
      prisma.lostFoundItem.count({ where: { type: LostFoundType.FOUND } }),
      prisma.lostFoundItem.count({ where: { status: LostFoundStatus.RESOLVED } }),
      prisma.projectListing.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.lostFoundItem.findMany({ orderBy: { createdAt: 'desc' }, take: 5 }),
    ]);

    sendSuccess(res, 'Admin dashboard stats retrieved', {
      stats: {
        totalProjects,
        activeProjects,
        totalLostReports: totalLost,
        totalFoundReports: totalFound,
        resolvedItems,
      },
      recentProjects,
      recentItems,
    });
  })
);

router.get(
  '/projects',
  asyncHandler(async (_req: Request, res: Response) => {
    const projects = await prisma.projectListing.findMany({ orderBy: { createdAt: 'desc' } });
    sendSuccess(res, 'All projects retrieved', projects);
  })
);

router.get(
  '/items',
  asyncHandler(async (_req: Request, res: Response) => {
    const items = await prisma.lostFoundItem.findMany({ orderBy: { createdAt: 'desc' } });
    sendSuccess(res, 'All lost & found items retrieved', items);
  })
);

router.get(
  '/trust-hire',
  asyncHandler(async (_req: Request, res: Response) => {
    const jobs = await prisma.analyzedJob.findMany({
      orderBy: [{ searchCount: 'desc' }, { createdAt: 'desc' }],
      include: {
        company: true,
        analyses: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    sendSuccess(res, 'All TrustHire analyses retrieved', jobs);
  })
);

router.get(
  '/assignments',
  asyncHandler(async (_req: Request, res: Response) => {
    const submissions = await prisma.assignmentSubmission.findMany({
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, 'Assignment submissions retrieved', submissions);
  })
);

router.delete(
  '/assignments/:id',
  asyncHandler(async (req: Request, res: Response) => {
    await prisma.assignmentSubmission.delete({
      where: { id: String(req.params.id) },
    });
    sendSuccess(res, 'Assignment submission deleted', null);
  })
);

router.get(
  '/buildings',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await buildingsService.list(1, 100);
    sendSuccess(res, 'Buildings retrieved for admin', result.items, 200, result.meta);
  })
);

router.get(
  '/rooms',
  asyncHandler(async (_req: Request, res: Response) => {
    const result = await roomsService.list({ page: 1, limit: 100 });
    sendSuccess(res, 'Rooms retrieved for admin', result.items, 200, result.meta);
  })
);

router.get(
  '/settings/room-locator',
  asyncHandler(async (_req: Request, res: Response) => {
    const enabled = await isFeatureEnabled(ROOM_LOCATOR_SETTING_KEY);
    sendSuccess(res, 'Room Locator setting retrieved', { enabled });
  })
);

router.patch(
  '/settings/room-locator',
  asyncHandler(async (req: Request, res: Response) => {
    const { enabled } = req.body as { enabled?: unknown };
    if (typeof enabled !== 'boolean') {
      throw new BadRequestError('enabled must be a boolean');
    }
    const updated = await setFeatureEnabled(ROOM_LOCATOR_SETTING_KEY, enabled);
    sendSuccess(res, `Room Locator ${updated ? 'unlocked' : 'locked'} successfully`, {
      enabled: updated,
    });
  })
);

router.get(
  '/settings/builder-link',
  asyncHandler(async (_req: Request, res: Response) => {
    const url = await getSettingValue(BUILDER_LINK_SETTING_KEY);
    sendSuccess(res, 'Builder link setting retrieved', { url });
  })
);

router.patch(
  '/settings/builder-link',
  asyncHandler(async (req: Request, res: Response) => {
    const raw = (req.body as { url?: unknown })?.url;
    if (raw !== undefined && raw !== null && typeof raw !== 'string') {
      throw new BadRequestError('url must be a string');
    }
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (trimmed) {
      let parsed: URL;
      try {
        parsed = new URL(trimmed);
      } catch {
        throw new BadRequestError('Please enter a valid URL starting with https:// or http://');
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new BadRequestError('Only http:// or https:// URLs are allowed');
      }
    }
    const updated = await setSettingValue(BUILDER_LINK_SETTING_KEY, trimmed || null);
    sendSuccess(res, updated ? 'Builder redirect link updated.' : 'Builder redirect link cleared.', {
      url: updated,
    });
  })
);

router.delete(
  '/projects/:id',
  asyncHandler(async (req: Request, res: Response) => {
    await projectService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Project deleted', null);
  })
);

router.delete(
  '/items/:id',
  asyncHandler(async (req: Request, res: Response) => {
    await itemService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Item deleted', null);
  })
);

export const adminRoutes = router;
