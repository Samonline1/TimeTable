import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authRateLimiter } from '../../middleware/rate-limiter';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { authController } from './auth.controller';
import { loginSchema } from './auth.schema';

const router = Router();

router.post(
  '/login',
  authRateLimiter,
  validateRequest({ body: loginSchema }),
  asyncHandler(authController.login.bind(authController))
);

router.post(
  '/logout',
  authenticate,
  asyncHandler(authController.logout.bind(authController))
);

router.get(
  '/me',
  authenticate,
  asyncHandler(authController.me.bind(authController))
);

export const authRoutes = router;
