import { AdminRole } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { BUILDER_LINK_SETTING_KEY, getSettingValue } from '../../middleware/feature-flag';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { NotFoundError } from '../../utils/app-error';
import { sendSuccess } from '../../utils/response';

const contactBodySchema = z.object({
  role: z.string().min(2).max(120),
  department: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(40).optional().or(z.literal('')),
  availability: z.string().max(120).optional().or(z.literal('')),
  notes: z.string().max(500).optional().or(z.literal('')),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

const contactUpdateSchema = contactBodySchema.partial();

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const items = await prisma.helpContact.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    sendSuccess(res, 'Contacts retrieved successfully', items);
  })
);

router.get(
  '/builder-link',
  asyncHandler(async (_req, res) => {
    const url = await getSettingValue(BUILDER_LINK_SETTING_KEY);
    sendSuccess(res, 'Builder link retrieved successfully', { url });
  })
);

router.post(
  '/',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: contactBodySchema }),
  asyncHandler(async (req, res) => {
    const created = await prisma.helpContact.create({
      data: {
        role: req.body.role.trim(),
        department: req.body.department.trim(),
        email: req.body.email?.trim() || null,
        phone: req.body.phone?.trim() || null,
        availability: req.body.availability?.trim() || null,
        notes: req.body.notes?.trim() || null,
        sortOrder: req.body.sortOrder ?? 0,
      },
    });
    sendSuccess(res, 'Contact created successfully', created, 201);
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  validateRequest({ body: contactUpdateSchema }),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.helpContact.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Contact not found');

    const updated = await prisma.helpContact.update({
      where: { id },
      data: {
        ...(req.body.role !== undefined ? { role: req.body.role.trim() } : {}),
        ...(req.body.department !== undefined ? { department: req.body.department.trim() } : {}),
        ...(req.body.email !== undefined ? { email: req.body.email.trim() || null } : {}),
        ...(req.body.phone !== undefined ? { phone: req.body.phone.trim() || null } : {}),
        ...(req.body.availability !== undefined
          ? { availability: req.body.availability.trim() || null }
          : {}),
        ...(req.body.notes !== undefined ? { notes: req.body.notes.trim() || null } : {}),
        ...(req.body.sortOrder !== undefined ? { sortOrder: req.body.sortOrder } : {}),
      },
    });
    sendSuccess(res, 'Contact updated successfully', updated);
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize(AdminRole.SUPER_ADMIN, AdminRole.ADMIN),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await prisma.helpContact.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Contact not found');
    await prisma.helpContact.delete({ where: { id } });
    sendSuccess(res, 'Contact deleted successfully', { deletedId: id });
  })
);

export const contactRoutes = router;
