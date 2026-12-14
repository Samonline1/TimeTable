import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { timetableController } from './timetable.controller';
import {
  createTimetableSchema,
  listTimetablesQuerySchema,
  timetableIdParamSchema,
  updateTimetableSchema,
} from './timetable.schema';

const router = Router();

router.get('/courses', asyncHandler(timetableController.courses.bind(timetableController)));
router.get('/stats/today', asyncHandler(timetableController.todayStats.bind(timetableController)));

router.get(
  '/',
  validateRequest({ query: listTimetablesQuerySchema }),
  asyncHandler(timetableController.list.bind(timetableController))
);

router.get(
  '/:id',
  validateRequest({ params: timetableIdParamSchema }),
  asyncHandler(timetableController.getById.bind(timetableController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ body: createTimetableSchema }),
  asyncHandler(timetableController.create.bind(timetableController))
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ params: timetableIdParamSchema, body: updateTimetableSchema }),
  asyncHandler(timetableController.update.bind(timetableController))
);

router.post(
  '/:id/publish',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: timetableIdParamSchema }),
  asyncHandler(timetableController.publish.bind(timetableController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: timetableIdParamSchema }),
  asyncHandler(timetableController.remove.bind(timetableController))
);

export const timetableRoutes = router;
