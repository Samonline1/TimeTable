import { TimetableStatus } from '@prisma/client';
import { z } from 'zod';

const timeRegex = /^(\d{1,2}:\d{2}(\s?(AM|PM))?)$/i;

export function parseTimeToMinutes(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3]?.toUpperCase();

  if (minutes < 0 || minutes > 59) return null;

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return hours * 60 + minutes;
}

export const createTimetableSchema = z
  .object({
    sessionId: z.string().min(1),
    programCode: z.string().min(1),
    programName: z.string().min(1).optional(),
    branchCode: z.string().min(1),
    branchName: z.string().min(1).optional(),
    semesterCode: z.string().min(1),
    subjectCode: z.string().min(1).max(100),
    subjectName: z.string().min(1).max(300),
    examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'examDate must be YYYY-MM-DD'),
    startTime: z.string().regex(timeRegex, 'Invalid startTime format'),
    endTime: z.string().regex(timeRegex, 'Invalid endTime format'),
    shift: z.enum(['M', 'E']).optional(),
    examType: z.string().min(1).max(50).default('REGULAR'),
    notes: z.string().max(500).optional(),
    status: z.nativeEnum(TimetableStatus).default(TimetableStatus.DRAFT),
  })
  .refine(
    (d) => {
      const start = parseTimeToMinutes(d.startTime);
      const end = parseTimeToMinutes(d.endTime);
      return start !== null && end !== null && end > start;
    },
    { message: 'endTime must be after startTime', path: ['endTime'] }
  );

export const updateTimetableSchema = z
  .object({
    subjectCode: z.string().min(1).max(100).optional(),
    subjectName: z.string().min(1).max(300).optional(),
    examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'examDate must be YYYY-MM-DD').optional(),
    startTime: z.string().regex(timeRegex, 'Invalid startTime format').optional(),
    endTime: z.string().regex(timeRegex, 'Invalid endTime format').optional(),
    shift: z.enum(['M', 'E']).optional(),
    examType: z.string().min(1).max(50).optional(),
    notes: z.string().max(500).nullable().optional(),
    status: z.nativeEnum(TimetableStatus).optional(),
  })
  .refine(
    (d) => {
      if (d.startTime && d.endTime) {
        const start = parseTimeToMinutes(d.startTime);
        const end = parseTimeToMinutes(d.endTime);
        return start !== null && end !== null && end > start;
      }
      return true;
    },
    { message: 'endTime must be after startTime', path: ['endTime'] }
  );

export const listTimetablesQuerySchema = z.object({
  session: z.string().optional(),
  sessionId: z.string().optional(),
  program: z.string().optional(),
  branch: z.string().optional(),
  semester: z.string().optional(),
  status: z.nativeEnum(TimetableStatus).optional(),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(50),
});

export const timetableIdParamSchema = z.object({
  id: z.string().min(1),
});
