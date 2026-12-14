import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import {
  requireFeatureEnabled,
  ROOM_LOCATOR_SETTING_KEY,
} from '../../middleware/feature-flag';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { buildingsController } from './buildings.controller';
import {
  buildingIdParamSchema,
  createBuildingSchema,
  listBuildingsQuerySchema,
  updateBuildingSchema,
} from './buildings.schema';

const router = Router();

const roomLockGuard = requireFeatureEnabled(ROOM_LOCATOR_SETTING_KEY, 'Room Locator');

router.get(
  '/',
  roomLockGuard,
  validateRequest({ query: listBuildingsQuerySchema }),
  asyncHandler(buildingsController.list.bind(buildingsController))
);

router.get(
  '/:id',
  roomLockGuard,
  validateRequest({ params: buildingIdParamSchema }),
  asyncHandler(buildingsController.getById.bind(buildingsController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: createBuildingSchema }),
  asyncHandler(buildingsController.create.bind(buildingsController))
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: buildingIdParamSchema, body: updateBuildingSchema }),
  asyncHandler(buildingsController.update.bind(buildingsController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: buildingIdParamSchema }),
  asyncHandler(buildingsController.remove.bind(buildingsController))
);

export const buildingRoutes = router;
