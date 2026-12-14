import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { notificationsService } from './notifications.service';

export class NotificationsController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof notificationsService.list>[0];
    const result = await notificationsService.list(query);
    sendSuccess(res, 'Notifications retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const item = await notificationsService.getById(String(req.params.id));
    sendSuccess(res, 'Notification retrieved successfully', item);
  }

  async create(req: Request, res: Response): Promise<void> {
    const item = await notificationsService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Notification published successfully', item, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const item = await notificationsService.update(String(req.params.id), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Notification updated successfully', item);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await notificationsService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Notification deleted successfully', null);
  }
}

export const notificationsController = new NotificationsController();
