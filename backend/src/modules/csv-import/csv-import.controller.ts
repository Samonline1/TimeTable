import { ImportMode } from '@prisma/client';
import { Request, Response } from 'express';
import { BadRequestError } from '../../utils/app-error';
import { sendSuccess } from '../../utils/response';
import { csvImportService } from './csv-import.service';

export class CsvImportController {
  async getTemplate(req: Request, res: Response): Promise<void> {
    const type = req.params.type as 'timetable' | 'buildings' | 'rooms';
    if (!['timetable', 'buildings', 'rooms'].includes(type)) {
      throw new BadRequestError('Template type must be timetable, buildings, or rooms');
    }
    const template = csvImportService.getTemplate(type);
    sendSuccess(res, 'CSV template retrieved successfully', template);
  }

  async validateTimetable(req: Request, res: Response): Promise<void> {
    if (!req.file) throw new BadRequestError('CSV file is required (field name: file)');
    const mode = ((req.body?.mode as string)?.toUpperCase() || 'CREATE') as ImportMode;
    const report = await csvImportService.validateTimetableCsv(req.file, mode, {
      id: req.admin!.id,
      email: req.admin!.email,
    });
    sendSuccess(res, 'Timetable CSV validated', report);
  }

  async commitTimetable(req: Request, res: Response): Promise<void> {
    const { importId } = req.body as { importId?: string };
    if (!importId) throw new BadRequestError('importId is required');
    const summary = await csvImportService.commitTimetableImport(importId, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Timetable CSV committed successfully', summary);
  }

  async validateBuildings(req: Request, res: Response): Promise<void> {
    if (!req.file) throw new BadRequestError('CSV file is required (field name: file)');
    const mode = ((req.body?.mode as string)?.toUpperCase() || 'CREATE') as ImportMode;
    const report = await csvImportService.validateBuildingsCsv(req.file, mode, {
      id: req.admin!.id,
      email: req.admin!.email,
    });
    sendSuccess(res, 'Buildings CSV validated', report);
  }

  async commitBuildings(req: Request, res: Response): Promise<void> {
    const { importId } = req.body as { importId?: string };
    if (!importId) throw new BadRequestError('importId is required');
    const summary = await csvImportService.commitBuildingsImport(importId, {
      id: req.admin!.id,
      email: req.admin!.email,
      ip: req.ip,
    });
    sendSuccess(res, 'Buildings CSV committed successfully', summary);
  }

  async history(req: Request, res: Response): Promise<void> {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const result = await csvImportService.listHistory(page, limit);
    sendSuccess(res, 'Import history retrieved successfully', result.items, 200, result.meta);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const job = await csvImportService.getJobById(String(req.params.importId));
    sendSuccess(res, 'Import job retrieved successfully', job);
  }
}

export const csvImportController = new CsvImportController();
