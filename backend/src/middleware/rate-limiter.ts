import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { env } from '../config/env';
import { getRedisClient } from '../config/redis';

export function createRateLimiter(options?: { windowMs?: number; max?: number; prefix?: string }) {
  const windowMs = options?.windowMs ?? env.RATE_LIMIT_WINDOW_MS;
  const max = options?.max ?? env.RATE_LIMIT_MAX;
  const prefix = options?.prefix ?? 'rl:global:';

  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again later.',
    },
    store: (() => {
      const client = getRedisClient();
      if (!client) return undefined;
      return new RedisStore({
        prefix,
        sendCommand: (...args: string[]) =>
          (client.call as (...a: string[]) => Promise<unknown>)(...args) as Promise<never>,
      });
    })(),
  });
}

export const globalRateLimiter = createRateLimiter();

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  prefix: 'rl:auth:',
});
