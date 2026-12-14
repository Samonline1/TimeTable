import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { buildingsService } from './buildings.service';

export class BuildingsController {
  async list(req: Request, res: Response): Promise<void> {
    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const result = await buildingsService.list(page, limit);
    sendSuccess(res, 'Buildings retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const building = await buildingsService.getById(String(req.params.id));
    sendSuccess(res, 'Building retrieved successfully', building);
  }

  async create(req: Request, res: Response): Promise<void> {
    const building = await buildingsService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Building created successfully', building, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const building = await buildingsService.update(String(req.params.id), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Building updated successfully', building);
  }

  async remove(req: Request, res: Response): Promise<void> {
    const result = await buildingsService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Building deleted successfully', result);
  }
}

export const buildingsController = new BuildingsController();
