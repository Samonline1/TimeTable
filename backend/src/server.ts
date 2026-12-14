import { createApp } from './app';
import { prisma } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { closeRedis, initRedis } from './config/redis';
import { timetableService } from './modules/timetable/timetable.service';

function scheduleMidnightExamStatsJob(): () => void {
  let dailyInterval: ReturnType<typeof setInterval> | null = null;

  const runJob = async () => {
    try {
      const latest = await prisma.timetableEntry.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: { examDate: 'desc' },
        select: { examDate: true },
      });
      const todayStr = new Date().toISOString().slice(0, 10);
      if (latest && todayStr <= latest.examDate.toISOString().slice(0, 10)) {
        await timetableService.recomputeDailyStat(todayStr);
        logger.info({ date: todayStr }, 'Daily exam stat refreshed');
      }
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Midnight daily exam stat refresh skipped');
    }
  };

  void runJob();

  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 1, 0, 0);
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  const initialTimer = setTimeout(() => {
    void runJob();
    dailyInterval = setInterval(() => void runJob(), 24 * 60 * 60 * 1000);
  }, msUntilMidnight);

  return () => {
    clearTimeout(initialTimer);
    if (dailyInterval) clearInterval(dailyInterval);
  };
}

async function bootstrap() {
  await initRedis();

  const app = createApp();
  const stopStatsJob = scheduleMidnightExamStatsJob();

  const server = app.listen(env.PORT, () => {
    logger.info(`🚀 ${env.APP_NAME} listening on port ${env.PORT} (${env.NODE_ENV})`);
    logger.info(`📘 Swagger docs available at http://localhost:${env.PORT}/api-docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully...');
    stopStatsJob();
    server.close(async () => {
      await closeRedis();
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
