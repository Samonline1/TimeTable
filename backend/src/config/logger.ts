import pino from 'pino';
import { env } from './env';

export const logger = pino({
  name: env.APP_NAME,
  level: env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.body.password',
      'req.body.token',
      'password',
      'passwordHash',
      'jwtSecret',
    ],
    remove: true,
  },
});
