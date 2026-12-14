import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { projectService } from './project.service';

export class ProjectController {
  async list(req: Request, res: Response): Promise<void> {
    const query = req.query as unknown as Parameters<typeof projectService.list>[0];
    const result = await projectService.list(query);
    sendSuccess(res, 'Project listings retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const project = await projectService.getById(String(req.params.id));
    sendSuccess(res, 'Project listing retrieved successfully', project);
  }

  async create(req: Request, res: Response): Promise<void> {
    const project = await projectService.create(req.body);
    sendSuccess(res, 'Project listing created successfully', project, 201);
  }

  async updateStatus(req: Request, res: Response): Promise<void> {
    const project = await projectService.updateStatus(
      String(req.params.id),
      req.body.status,
      { id: req.admin!.id, email: req.admin!.email, ip: req.ip }
    );
    sendSuccess(res, 'Project status updated successfully', project);
  }

  async remove(req: Request, res: Response): Promise<void> {
    await projectService.remove(String(req.params.id), {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Project listing deleted successfully', null);
  }
}

export const projectController = new ProjectController();
