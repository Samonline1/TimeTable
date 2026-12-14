import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { timetableService } from './timetable.service';

export class TimetableController {
  async courses(req: Request, res: Response): Promise<void> {
    const session = typeof req.query.session === 'string' ? req.query.session : undefined;
    const data = await timetableService.getCoursesTree(session);
    sendSuccess(res, 'Course catalog retrieved successfully', data);
  }

  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof timetableService.list>[0];
    const result = await timetableService.list(query);
    sendSuccess(res, 'Timetable retrieved successfully', result.items, 200, result.meta);
  }

  async todayStats(req: Request, res: Response): Promise<void> {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const stats = await timetableService.getTodayStats(date);
    sendSuccess(res, "Today's exam stats retrieved successfully", stats);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const entry = await timetableService.getById(String(req.params.id));
    sendSuccess(res, 'Timetable entry retrieved successfully', entry);
  }

  async create(req: Request, res: Response): Promise<void> {
    const entry = await timetableService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Timetable entry created successfully', entry, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const entry = await timetableService.update(String(req.params.id), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Timetable entry updated successfully', entry);
  }

  async publish(req: Request, res: Response): Promise<void> {
    const entry = await timetableService.publish(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Timetable entry published successfully', entry);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await timetableService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Timetable entry deleted successfully', null);
  }
}

export const timetableController = new TimetableController();
