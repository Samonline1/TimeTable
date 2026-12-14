import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { createPostRateLimiter } from '../../middleware/post-rate-limiter';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { itemController } from './item.controller';
import {
  createItemSchema,
  itemIdParamSchema,
  listItemsQuerySchema,
  updateItemStatusSchema,
} from './item.validation';

const router = Router();

router.get(
  '/',
  validateRequest({ query: listItemsQuerySchema }),
  asyncHandler(itemController.list.bind(itemController))
);

router.get(
  '/:id',
  validateRequest({ params: itemIdParamSchema }),
  asyncHandler(itemController.getById.bind(itemController))
);

router.post(
  '/',
  createPostRateLimiter('items', 3),
  validateRequest({ body: createItemSchema }),
  asyncHandler(itemController.create.bind(itemController))
);

router.patch(
  '/:id/status',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: itemIdParamSchema, body: updateItemStatusSchema }),
  asyncHandler(itemController.updateStatus.bind(itemController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: itemIdParamSchema }),
  asyncHandler(itemController.remove.bind(itemController))
);

export const itemRoutes = router;
