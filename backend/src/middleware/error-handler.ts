import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { ApiErrorResponse } from '../types/api';
import { AppError } from '../utils/app-error';

export function notFoundHandler(_req: Request, res: Response): void {
  const payload: ApiErrorResponse = {
    success: false,
    message: 'Resource not found',
  };
  res.status(404).json(payload);
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    } satisfies ApiErrorResponse);
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE'
        ? `File too large. Maximum allowed size is ${env.MAX_CSV_FILE_SIZE_MB}MB`
        : err.message,
    } satisfies ApiErrorResponse);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        success: false,
        message: 'A record with the same unique identifier already exists',
      } satisfies ApiErrorResponse);
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        success: false,
        message: 'Requested record was not found',
      } satisfies ApiErrorResponse);
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({
        success: false,
        message: 'Invalid reference: related record does not exist',
      } satisfies ApiErrorResponse);
      return;
    }
  }

  logger.error({ err, path: req.originalUrl, method: req.method }, 'Unhandled server error');

  const payload: ApiErrorResponse = {
    success: false,
    message: 'Something went wrong. Please try again.',
  };

  res.status(500).json(payload);
}
