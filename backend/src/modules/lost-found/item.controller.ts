import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { itemService } from './item.service';

export class ItemController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof itemService.list>[0];
    const result = await itemService.list(query);
    sendSuccess(res, 'Lost & Found items retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const item = await itemService.getById(String(req.params.id));
    sendSuccess(res, 'Lost & Found item retrieved successfully', item);
  }

  async create(req: Request, res: Response): Promise<void> {
    const item = await itemService.create(req.body);
    sendSuccess(res, 'Lost & Found report submitted successfully', item, 201);
  }

  async updateStatus(req: Request, res: Response): Promise<void> {
    const item = await itemService.updateStatus(
      String(req.params.id),
      req.body.status,
      { id: req.admin!.id, email: req.admin!.email, ip: req.ip }
    );
    sendSuccess(res, 'Item status updated successfully', item);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await itemService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Lost & Found item deleted successfully', null);
  }
}

export const itemController = new ItemController();
