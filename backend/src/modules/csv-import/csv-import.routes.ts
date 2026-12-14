import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import multer from 'multer';
import { env } from '../../config/env';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { BadRequestError } from '../../utils/app-error';
import { asyncHandler } from '../../utils/async-handler';
import { csvImportController } from './csv-import.controller';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_CSV_FILE_SIZE_MB * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.toLowerCase().endsWith('.csv')) {
      cb(null, true);
      return;
    }
    cb(new BadRequestError('Only .csv files are allowed'));
  },
});

const router = Router();

router.get('/templates/:type', asyncHandler(csvImportController.getTemplate.bind(csvImportController)));

router.use(authenticate, authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN));

router.post(
  '/timetable/validate',
  upload.single('file'),
  asyncHandler(csvImportController.validateTimetable.bind(csvImportController))
);
router.post('/timetable/commit', asyncHandler(csvImportController.commitTimetable.bind(csvImportController)));

router.post(
  '/buildings/validate',
  upload.single('file'),
  asyncHandler(csvImportController.validateBuildings.bind(csvImportController))
);
router.post('/buildings/commit', asyncHandler(csvImportController.commitBuildings.bind(csvImportController)));

router.get('/history', asyncHandler(csvImportController.history.bind(csvImportController)));
router.get('/:importId', asyncHandler(csvImportController.getById.bind(csvImportController)));

export const csvImportRoutes = router;
