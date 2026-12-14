import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { sessionsService } from './sessions.service';

export class SessionsController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof sessionsService.list>[0];
    const result = await sessionsService.list(query);
    sendSuccess(res, 'Academic sessions retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const session = await sessionsService.getById(String(req.params.sessionId));
    sendSuccess(res, 'Academic session retrieved successfully', session);
  }

  async create(req: Request, res: Response): Promise<void> {
    const session = await sessionsService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Academic session created successfully', session, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const session = await sessionsService.update(String(req.params.sessionId), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Academic session updated successfully', session);
  }

  async clearTimetables(req: Request, res: Response): Promise<void> {
    const result = await sessionsService.clearTimetables(String(req.params.sessionId), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Session timetables cleared successfully', result);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await sessionsService.remove(String(req.params.sessionId), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Academic session deleted successfully', null);
  }
}

export const sessionsController = new SessionsController();
