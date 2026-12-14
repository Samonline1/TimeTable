import { Router } from 'express';
import { createPostRateLimiter } from '../../middleware/post-rate-limiter';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { analysisController } from './analysis.controller';
import { analyzeJobSchema } from './analysis.validator';

const router = Router();

router.get('/stats', asyncHandler(analysisController.stats.bind(analysisController)));

router.post(
  '/',
  createPostRateLimiter('trust-hire', 10),
  validateRequest({ body: analyzeJobSchema }),
  asyncHandler(analysisController.analyze.bind(analysisController))
);

export const analysisRoutes = router;
