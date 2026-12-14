import Redis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

let redisClient: Redis | null = null;
let redisAvailable = false;

if (env.REDIS_URL) {
  redisClient = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    retryStrategy(times) {
      if (times > 5) return null;
      return Math.min(times * 500, 3000);
    },
  });

  redisClient.on('ready', () => {
    redisAvailable = true;
    logger.info('Redis connected and ready');
  });

  redisClient.on('error', (err) => {
    redisAvailable = false;
    logger.warn({ err: err.message }, 'Redis error — falling back to PostgreSQL');
  });

  redisClient.on('close', () => {
    redisAvailable = false;
  });
}

export async function initRedis(): Promise<void> {
  if (!redisClient) {
    logger.info('REDIS_URL not configured — running without Redis cache');
    return;
  }
  try {
    await redisClient.connect();
  } catch (err) {
    redisAvailable = false;
    logger.warn({ err: (err as Error).message }, 'Could not connect to Redis at startup; continuing with PostgreSQL fallback');
  }
}

export function getRedisClient(): Redis | null {
  return redisClient && redisAvailable ? redisClient : null;
}

export function isRedisReady(): boolean {
  return Boolean(redisClient && redisAvailable);
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const raw = await client.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch (err) {
    logger.warn({ key, err: (err as Error).message }, 'Redis GET failed; falling back');
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = env.REDIS_DEFAULT_TTL_SECONDS): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    logger.warn({ key, err: (err as Error).message }, 'Redis SET failed');
  }
}

export async function cacheDelPattern(pattern: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    const stream = client.scanStream({ match: pattern, count: 100 });
    const keys: string[] = [];
    for await (const resultKeys of stream) {
      for (const k of resultKeys as string[]) {
        keys.push(k);
      }
    }
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch (err) {
    logger.warn({ pattern, err: (err as Error).message }, 'Redis pattern invalidation failed');
  }
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit().catch(() => undefined);
  }
}
