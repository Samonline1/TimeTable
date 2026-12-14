import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { createPostRateLimiter } from '../../middleware/post-rate-limiter';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { projectController } from './project.controller';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  updateProjectStatusSchema,
} from './project.validation';

const router = Router();

router.get(
  '/',
  validateRequest({ query: listProjectsQuerySchema }),
  asyncHandler(projectController.list.bind(projectController))
);

router.get(
  '/:id',
  validateRequest({ params: projectIdParamSchema }),
  asyncHandler(projectController.getById.bind(projectController))
);

router.post(
  '/',
  createPostRateLimiter('projects', 3),
  validateRequest({ body: createProjectSchema }),
  asyncHandler(projectController.create.bind(projectController))
);

router.patch(
  '/:id/status',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: projectIdParamSchema, body: updateProjectStatusSchema }),
  asyncHandler(projectController.updateStatus.bind(projectController))
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ params: projectIdParamSchema }),
  asyncHandler(projectController.remove.bind(projectController))
);

export const projectRoutes = router;
