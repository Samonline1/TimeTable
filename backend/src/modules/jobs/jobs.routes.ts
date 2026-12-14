import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { jobsController } from './jobs.controller';
import { createJobSchema, jobIdParamSchema, listJobsQuerySchema, updateJobSchema } from './jobs.schema';

const router = Router();

router.get(
  '/',
  validateRequest({ query: listJobsQuerySchema }),
  asyncHandler(jobsController.list.bind(jobsController))
);

router.get(
  '/:id',
  validateRequest({ params: jobIdParamSchema }),
  asyncHandler(jobsController.getById.bind(jobsController))
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ body: createJobSchema }),
  asyncHandler(jobsController.create.bind(jobsController))
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR),
  validateRequest({ params: jobIdParamSchema, body: updateJobSchema }),
  asyncHandler(jobsController.update.bind(jobsController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: jobIdParamSchema }),
  asyncHandler(jobsController.remove.bind(jobsController))
);

export const jobRoutes = router;
