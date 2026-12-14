import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/database';
import { ForbiddenError } from '../utils/app-error';

export const ROOM_LOCATOR_SETTING_KEY = 'room_locator_enabled';
export const BUILDER_LINK_SETTING_KEY = 'builder_redirect_url';

export async function getSettingValue(key: string): Promise<string | null> {
  try {
    const setting = await prisma.portalSetting.findUnique({
      where: { key },
      select: { value: true },
    });
    return setting?.value ?? null;
  } catch {
    return null;
  }
}

export async function setSettingValue(key: string, value: string | null): Promise<string | null> {
  const clean = value?.trim() || null;
  const setting = await prisma.portalSetting.upsert({
    where: { key },
    update: { value: clean, enabled: Boolean(clean) },
    create: { key, value: clean, enabled: Boolean(clean) },
  });
  return setting.value ?? null;
}

export async function isFeatureEnabled(key: string): Promise<boolean> {
  try {
    const setting = await prisma.portalSetting.findUnique({
      where: { key },
      select: { enabled: true },
    });
    return Boolean(setting?.enabled);
  } catch {
    return false;
  }
}

export async function setFeatureEnabled(key: string, enabled: boolean): Promise<boolean> {
  const setting = await prisma.portalSetting.upsert({
    where: { key },
    update: { enabled },
    create: { key, enabled },
  });
  return setting.enabled;
}

export function requireFeatureEnabled(key: string, featureName = 'This feature') {
  return async (_req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const enabled = await isFeatureEnabled(key);
      if (!enabled) {
        return next(new ForbiddenError(`${featureName} is currently locked and marked as upcoming.`));
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
