import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { jobsService } from './jobs.service';

export class JobsController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof jobsService.list>[0];
    const result = await jobsService.list(query);
    sendSuccess(res, 'Job postings retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const job = await jobsService.getById(String(req.params.id));
    sendSuccess(res, 'Job posting retrieved successfully', job);
  }

  async create(req: Request, res: Response): Promise<void> {
    const job = await jobsService.create(req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Job posting created and published immediately', job, 201);
  }

  async update(req: Request, res: Response): Promise<void> {
    const job = await jobsService.update(String(req.params.id), req.body, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Job posting updated successfully', job);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await jobsService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Job posting deleted successfully', null);
  }
}

export const jobsController = new JobsController();
