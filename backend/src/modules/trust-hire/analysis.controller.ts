import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { sendSuccess } from '../../utils/response';
import { analysisService } from './analysis.service';

export class AnalysisController {
  async stats(_req: Request, res: Response): Promise<void> {
    const [totalCount, byDescriptionCount, byUrlCount] = await Promise.all([
      prisma.analyzedJob.count(),
      prisma.analyzedJob.count({ where: { inputType: 'description' } }),
      prisma.analyzedJob.count({ where: { inputType: 'url' } }),
    ]);

    sendSuccess(res, 'TrustHire stats retrieved', {
      totalCount,
      byDescriptionCount,
      byUrlCount,
    });
  }

  async analyze(req: Request, res: Response): Promise<void> {
    const result = await analysisService.analyze(req.body);
    res.status(200).json(result);
  }
}

export const analysisController = new AnalysisController();
