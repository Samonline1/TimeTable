import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { getRedisClient } from '../config/redis';
import { AppError } from '../utils/app-error';

const memoryPostCounts = new Map<string, { count: number; expiresAt: number }>();

function hashIp(ip: string): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(ip || 'unknown')
    .digest('hex')
    .slice(0, 24);
}

/**
 * Enforces max 3 public submissions per IP per 24 hours per module
 * using Redis INCR + EXPIRE (with in-memory fallback when Redis is unavailable).
 */
export function createPostRateLimiter(
  moduleName: 'projects' | 'items' | 'trust-hire',
  maxPerDay = 3
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const ipHash = hashIp(req.ip || req.socket.remoteAddress || 'unknown');
      const key = `post-limit:${moduleName}:${ipHash}`;
      const redis = getRedisClient();

      if (redis) {
        const count = await redis.incr(key);
        if (count === 1) {
          await redis.expire(key, 86400);
        }
        if (count > maxPerDay) {
          next(
            new AppError(
              `Daily posting limit reached (max ${maxPerDay} submissions per 24 hours). Please try again tomorrow.`,
              429
            )
          );
          return;
        }
        next();
        return;
      }

      const now = Date.now();
      const existing = memoryPostCounts.get(key);
      if (!existing || existing.expiresAt <= now) {
        memoryPostCounts.set(key, { count: 1, expiresAt: now + 86400 * 1000 });
        next();
        return;
      }

      existing.count += 1;
      if (existing.count > maxPerDay) {
        next(
          new AppError(
            `Daily posting limit reached (max ${maxPerDay} submissions per 24 hours). Please try again tomorrow.`,
            429
          )
        );
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
