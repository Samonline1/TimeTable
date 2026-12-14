import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { sessionsController } from './sessions.controller';
import {
  createSessionSchema,
  listSessionsQuerySchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from './sessions.schema';

const router = Router();

router.get(
  '/',
  validateRequest({ query: listSessionsQuerySchema }),
  asyncHandler(sessionsController.list.bind(sessionsController))
);

router.get(
  '/:sessionId',
  validateRequest({ params: sessionIdParamSchema }),
  asyncHandler(sessionsController.getById.bind(sessionsController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: createSessionSchema }),
  asyncHandler(sessionsController.create.bind(sessionsController))
);

router.patch(
  '/:sessionId',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: sessionIdParamSchema, body: updateSessionSchema }),
  asyncHandler(sessionsController.update.bind(sessionsController))
);

router.delete(
  '/:sessionId/timetables',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: sessionIdParamSchema }),
  asyncHandler(sessionsController.clearTimetables.bind(sessionsController))
);

router.delete(
  '/:sessionId',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: sessionIdParamSchema }),
  asyncHandler(sessionsController.remove.bind(sessionsController))
);

export const sessionRoutes = router;
