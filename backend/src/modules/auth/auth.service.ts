import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { cacheSet } from '../../config/redis';
import { UnauthorizedError } from '../../utils/app-error';
import { recordAuditLog } from '../audit/audit.service';
import { LoginInput } from './auth.schema';

export class AuthService {
  async login(input: LoginInput, ipAddress?: string) {
    const admin = await prisma.admin.findUnique({
      where: { email: input.email.toLowerCase().trim() },
    });

    if (!admin || !admin.isActive) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await bcrypt.compare(input.password, admin.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const jti = crypto.randomUUID();

    const token = jwt.sign(
      {
        sub: admin.id,
        email: admin.email,
        role: admin.role,
        tokenVersion: admin.tokenVersion,
        jti,
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN } as SignOptions
    );

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'ADMIN_LOGIN',
      entityType: 'Admin',
      entityId: admin.id,
      ipAddress,
    });

    return {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: env.JWT_EXPIRES_IN,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    };
  }

  async logout(adminId: string, adminEmail: string, jti?: string, ipAddress?: string) {
    await prisma.admin.update({
      where: { id: adminId },
      data: { tokenVersion: { increment: 1 } },
    });

    if (jti) {
      await cacheSet(`auth:revoked:${jti}`, true, 86400);
    }

    await recordAuditLog({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN_LOGOUT',
      entityType: 'Admin',
      entityId: adminId,
      ipAddress,
    });
  }

  async getMe(adminId: string) {
    const admin = await prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!admin) {
      throw new UnauthorizedError('Administrator not found');
    }

    return admin;
  }
}

export const authService = new AuthService();
