import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { cacheGet } from '../config/redis';
import { UnauthorizedError } from '../utils/app-error';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  tokenVersion: number;
  jti?: string;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Authentication token is required');
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    if (decoded.jti) {
      const revoked = await cacheGet<boolean>(`auth:revoked:${decoded.jti}`);
      if (revoked) {
        throw new UnauthorizedError('Token has been revoked');
      }
    }

    const admin = await prisma.admin.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (!admin || !admin.isActive) {
      throw new UnauthorizedError('Administrator account not found or inactive');
    }

    if (admin.tokenVersion !== decoded.tokenVersion) {
      throw new UnauthorizedError('Session invalidated; please log in again');
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      tokenVersion: admin.tokenVersion,
      jti: decoded.jti,
    };

    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}
