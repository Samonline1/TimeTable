import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { notificationsController } from './notifications.controller';
import {
  createNotificationSchema,
  listNotificationsQuerySchema,
  notificationIdParamSchema,
  updateNotificationSchema,
} from './notifications.schema';

const router = Router();

router.get(
  '/',
  validateRequest({ query: listNotificationsQuerySchema }),
  asyncHandler(notificationsController.list.bind(notificationsController))
);

router.get(
  '/:id',
  validateRequest({ params: notificationIdParamSchema }),
  asyncHandler(notificationsController.getById.bind(notificationsController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ body: createNotificationSchema }),
  asyncHandler(notificationsController.create.bind(notificationsController))
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ params: notificationIdParamSchema, body: updateNotificationSchema }),
  asyncHandler(notificationsController.update.bind(notificationsController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: notificationIdParamSchema }),
  asyncHandler(notificationsController.remove.bind(notificationsController))
);

export const notificationRoutes = router;
