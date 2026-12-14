import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { prisma } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { isRedisReady } from './config/redis';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { globalRateLimiter } from './middleware/rate-limiter';
import { sessionRoutes } from './modules/academic-sessions/sessions.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { buildingRoutes } from './modules/buildings/buildings.routes';
import { csvImportRoutes } from './modules/csv-import/csv-import.routes';
import { jobRoutes } from './modules/jobs/jobs.routes';
import { roomRoutes } from './modules/rooms/rooms.routes';
import { timetableRoutes } from './modules/timetable/timetable.routes';
import { analysisRoutes } from './modules/trust-hire/analysis.routes';
import { notificationRoutes } from './modules/notifications/notifications.routes';
import { projectRoutes } from './modules/projects/project.routes';
import { itemRoutes } from './modules/lost-found/item.routes';
import { adminRoutes } from './modules/admin/admin.routes';
import { assignmentRoutes } from './modules/assignments/assignments.routes';
import { contactRoutes } from './modules/contacts/contacts.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS origin '${origin}' not allowed`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp({ logger }));
  }

  app.use(globalRateLimiter);

  app.get('/health', async (_req, res) => {
    let dbOk = false;
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbOk = true;
    } catch {
      dbOk = false;
    }

    res.status(dbOk ? 200 : 503).json({
      success: dbOk,
      message: dbOk ? 'stu01 API is healthy' : 'Database connection unavailable',
      data: {
        app: env.APP_NAME,
        environment: env.NODE_ENV,
        database: dbOk ? 'connected' : 'disconnected',
        redis: isRedisReady() ? 'connected' : 'fallback',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  const prefix = env.API_PREFIX;
  app.use(`${prefix}/auth`, authRoutes);
  app.use(`${prefix}/sessions`, sessionRoutes);
  app.use(`${prefix}/timetables`, timetableRoutes);
  app.use(`${prefix}/imports`, csvImportRoutes);
  app.use(`${prefix}/buildings`, buildingRoutes);
  app.use(`${prefix}/rooms`, roomRoutes);
  app.use(`${prefix}/contacts`, contactRoutes);
  app.use(`${prefix}/jobs`, jobRoutes);
  // Paused: practice-resources will be enabled later
  // app.use(`${prefix}/resources`, resourceRoutes);
  app.use(`${prefix}/analyze`, analysisRoutes);
  app.use(`${prefix}/notifications`, notificationRoutes);
  app.use(`${prefix}/projects`, projectRoutes);
  app.use(`${prefix}/items`, itemRoutes);
  app.use(`${prefix}/assignments`, assignmentRoutes);
  app.use(`${prefix}/admin`, adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
