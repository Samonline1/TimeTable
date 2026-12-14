import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { validateRequest } from '../../middleware/validate-request';
import { asyncHandler } from '../../utils/async-handler';
import { sendSuccess } from '../../utils/response';

const createAssignmentSubmissionSchema = z.object({
  studentName: z.string().trim().min(1).max(160),
  rollNumber: z.string().trim().min(1).max(80),
  mode: z.string().trim().max(40).optional(),
  title: z.string().trim().max(200).optional().nullable(),
  subject: z.string().trim().max(200).optional().nullable(),
  codeType: z.string().trim().max(40).optional().nullable(),
  codeValue: z.string().trim().max(80).optional().nullable(),
  course: z.string().trim().max(160).optional().nullable(),
  submittedToName: z.string().trim().max(160).optional().nullable(),
  submittedToDesignation: z.string().trim().max(160).optional().nullable(),
  session: z.string().trim().max(60).optional().nullable(),
});

const router = Router();

router.post(
  '/',
  validateRequest({ body: createAssignmentSubmissionSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof createAssignmentSubmissionSchema>;
    const submission = await prisma.assignmentSubmission.create({
      data: {
        studentName: body.studentName,
        rollNumber: body.rollNumber,
        mode: body.mode || 'CUSTOM',
        title: body.title ?? null,
        subject: body.subject ?? null,
        codeType: body.codeType ?? null,
        codeValue: body.codeValue ?? null,
        course: body.course ?? null,
        submittedToName: body.submittedToName ?? null,
        submittedToDesignation: body.submittedToDesignation ?? null,
        session: body.session ?? null,
      },
    });
    sendSuccess(res, 'Assignment details saved', submission, 201);
  })
);

export const assignmentRoutes = router;
