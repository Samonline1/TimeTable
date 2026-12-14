import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import {
  isFeatureEnabled,
  requireFeatureEnabled,
  ROOM_LOCATOR_SETTING_KEY,
} from '../../middleware/feature-flag';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { sendSuccess } from '../../utils/response';
import { roomsController } from './rooms.controller';
import {
  createAllocationSchema,
  createRoomSchema,
  listRoomsQuerySchema,
  roomIdParamSchema,
  searchRollQuerySchema,
  updateRoomSchema,
} from './rooms.schema';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const roomLockGuard = requireFeatureEnabled(ROOM_LOCATOR_SETTING_KEY, 'Room Locator');

router.get(
  '/status',
  asyncHandler(async (_req, res) => {
    const roomLocatorEnabled = await isFeatureEnabled(ROOM_LOCATOR_SETTING_KEY);
    sendSuccess(res, 'Room Locator status retrieved', { roomLocatorEnabled });
  })
);

router.get(
  '/',
  roomLockGuard,
  validateRequest({ query: listRoomsQuerySchema }),
  asyncHandler(roomsController.list.bind(roomsController))
);

router.get(
  '/search-roll',
  roomLockGuard,
  validateRequest({ query: searchRollQuerySchema }),
  asyncHandler(roomsController.searchByRoll.bind(roomsController))
);

router.post(
  '/allocations/csv',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  upload.single('file'),
  asyncHandler(roomsController.importAllocationsCsv.bind(roomsController))
);

router.post(
  '/allocations',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: createAllocationSchema }),
  asyncHandler(roomsController.upsertAllocation.bind(roomsController))
);

router.delete(
  '/allocations/:allocationId',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  asyncHandler(roomsController.deleteAllocation.bind(roomsController))
);

router.get(
  '/:id/allocations',
  roomLockGuard,
  validateRequest({ params: roomIdParamSchema }),
  asyncHandler(roomsController.listAllocations.bind(roomsController))
);

router.get(
  '/:id',
  roomLockGuard,
  validateRequest({ params: roomIdParamSchema }),
  asyncHandler(roomsController.getById.bind(roomsController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: createRoomSchema }),
  asyncHandler(roomsController.create.bind(roomsController))
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: roomIdParamSchema, body: updateRoomSchema }),
  asyncHandler(roomsController.update.bind(roomsController))
);

export const roomRoutes = router;
