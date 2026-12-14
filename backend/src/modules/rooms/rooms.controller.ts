import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { roomsService } from './rooms.service';

export class RoomsController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof roomsService.list>[0];
    const result = await roomsService.list(query);
    sendSuccess(res, 'Rooms retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const room = await roomsService.getById(String(req.params.id));
    sendSuccess(res, 'Room retrieved successfully', room);
  }

  async create(req: Request, res: Response): Promise<void> {
    const room = await roomsService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Room created successfully', room, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const room = await roomsService.update(String(req.params.id), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Room updated successfully', room);
  }

  async searchByRoll(req: Request, res: Response): Promise<void> {
    const roll = String(req.query.roll || '');
    const results = await roomsService.searchByRoll(roll);
    sendSuccess(res, 'Seat allocations retrieved successfully', results);
  }

  async listAllocations(req: Request, res: Response): Promise<void> {
    const items = await roomsService.listAllocationsByRoom(String(req.params.id));
    sendSuccess(res, 'Room seat allocations retrieved successfully', items);
  }

  async upsertAllocation(req: Request, res: Response): Promise<void> {
    const allocation = await roomsService.upsertAllocation(req.body);
    sendSuccess(res, 'Seat allocation saved successfully', allocation, 201);
  }

  async deleteAllocation(req: Request, res: Response): Promise<void> {
    const result = await roomsService.deleteAllocation(String(req.params.allocationId));
    sendSuccess(res, 'Seat allocation deleted successfully', result);
  }

  async importAllocationsCsv(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'CSV file is required' });
      return;
    }
    const buildingId = String(req.body?.buildingId || '').trim();
    if (!buildingId) {
      res.status(400).json({ success: false, message: 'buildingId is required' });
      return;
    }
    const confirmUpdate = String(req.body?.confirmUpdate || 'false').toLowerCase() === 'true';
    const result = await roomsService.importAllocationsCsv({
      buildingId,
      csvBuffer: req.file.buffer,
      confirmUpdate,
    });
    sendSuccess(res, result.message, result, 200);
  }
}

export const roomsController = new RoomsController();
