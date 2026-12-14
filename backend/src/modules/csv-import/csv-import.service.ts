import { Readable } from 'stream';
import { parse } from 'csv-parse';
import { ImportMode, ImportStatus, ImportType, Prisma, RoomStatus, TimetableStatus } from '@prisma/client';
import { prisma } from '../../config/database';
import { cacheDelPattern } from '../../config/redis';
import { BadRequestError, NotFoundError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/response';
import { recordAuditLog } from '../audit/audit.service';
import { parseTimeToMinutes } from '../timetable/timetable.schema';

export interface CsvRowError {
  row: number;
  field?: string;
  message: string;
}

export interface ValidatedTimetableRow {
  row: number;
  sessionCode: string;
  programCode: string;
  programName: string;
  branchCode: string;
  branchName: string;
  semesterCode: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  startTime: string;
  endTime: string;
  shift: 'M' | 'E';
  examType: string;
  notes?: string;
}

export interface ValidatedBuildingRow {
  row: number;
  code: string;
  name: string;
  description?: string;
  imageUrl?: string;
  location?: string;
}

export interface ValidatedRoomRow {
  row: number;
  buildingCode: string;
  roomNumber: string;
  capacity: number;
  floor?: string;
  imageUrl?: string;
  status: RoomStatus;
}

const TEMPLATES: Record<'timetable' | 'buildings' | 'rooms', { columns: string[]; sample: string }> = {
  timetable: {
    columns: [
      'sessionCode',
      'programCode',
      'programName',
      'branchCode',
      'branchName',
      'semesterCode',
      'subjectCode',
      'subjectName',
      'examDate',
      'startTime',
      'endTime',
      'shift',
      'examType',
      'notes',
    ],
    sample:
      'sessionCode,programCode,programName,branchCode,branchName,semesterCode,subjectCode,subjectName,examDate,startTime,endTime,shift,examType,notes\n2026-27-odd,btech,Bachelor of Technology,cs,Computer Science Engineering,3,BTCS301,Data Structures,2026-11-10,09:30 AM,12:30 PM,M,REGULAR,',
  },
  buildings: {
    columns: ['code', 'name', 'description', 'imageUrl', 'location'],
    sample:
      'code,name,description,imageUrl,location\nBLK-A,Academic Block A,Main Engineering Block,https://res.cloudinary.com/demo/image/upload/block-a.jpg,North Campus',
  },
  rooms: {
    columns: ['buildingCode', 'roomNumber', 'capacity', 'floor', 'imageUrl', 'status'],
    sample:
      'buildingCode,roomNumber,capacity,floor,imageUrl,status\nBLK-A,101,60,1st Floor,,ACTIVE',
  },
};

export class CsvImportService {
  getTemplate(type: 'timetable' | 'buildings' | 'rooms') {
    return TEMPLATES[type];
  }

  private async streamParseCsv(buffer: Buffer): Promise<Record<string, string>[]> {
    return new Promise((resolve, reject) => {
      const records: Record<string, string>[] = [];
      const stream = Readable.from(buffer).pipe(
        parse({
          columns: true,
          skip_empty_lines: true,
          trim: true,
          bom: true,
        })
      );
      stream.on('data', (row: Record<string, string>) => records.push(row));
      stream.on('error', (err) => reject(new BadRequestError(`Malformed CSV file: ${err.message}`)));
      stream.on('end', () => resolve(records));
    });
  }

  async validateTimetableCsv(
    file: Express.Multer.File,
    mode: ImportMode,
    admin: { id: string; email: string }
  ) {
    const rows = await this.streamParseCsv(file.buffer);
    if (rows.length === 0) {
      throw new BadRequestError('CSV file contains no data rows');
    }

    const requiredCols = ['sessionCode', 'programCode', 'branchCode', 'semesterCode', 'subjectCode', 'subjectName', 'examDate', 'startTime', 'endTime'];
    const headers = Object.keys(rows[0]);
    const missingCols = requiredCols.filter((c) => !headers.includes(c));
    if (missingCols.length > 0) {
      throw new BadRequestError(`Missing mandatory CSV columns: ${missingCols.join(', ')}`);
    }

    const sessions = await prisma.academicSession.findMany({
      select: { id: true, code: true, startDate: true, endDate: true },
    });
    const sessionMap = new Map(sessions.map((s) => [s.code, s]));

    const errors: CsvRowError[] = [];
    const validRows: ValidatedTimetableRow[] = [];
    const seenKeys = new Set<string>();

    rows.forEach((raw, idx) => {
      const rowNum = idx + 2;
      const sessionCode = raw.sessionCode?.trim();
      const programCode = raw.programCode?.trim().toLowerCase();
      const branchCode = raw.branchCode?.trim().toLowerCase();
      const semesterCode = raw.semesterCode?.trim();
      const subjectCode = raw.subjectCode?.trim() || '-';
      const subjectName = raw.subjectName?.trim();
      const examDate = raw.examDate?.trim();
      const startTime = raw.startTime?.trim();
      const endTime = raw.endTime?.trim();
      const shift = (raw.shift?.trim().toUpperCase() || '') as 'M' | 'E' | '';

      if (!sessionCode || !sessionMap.has(sessionCode)) {
        errors.push({ row: rowNum, field: 'sessionCode', message: `Unknown academic session '${sessionCode}'` });
        return;
      }
      if (!programCode || !branchCode || !semesterCode || !subjectCode || !subjectName) {
        errors.push({ row: rowNum, message: 'Missing required program/branch/semester/subject fields' });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
        errors.push({ row: rowNum, field: 'examDate', message: `Invalid date '${examDate}' (expected YYYY-MM-DD)` });
        return;
      }
      const startMins = parseTimeToMinutes(startTime);
      const endMins = parseTimeToMinutes(endTime);
      if (startMins === null || endMins === null || endMins <= startMins) {
        errors.push({ row: rowNum, field: 'endTime', message: `Invalid time range '${startTime} - ${endTime}'` });
        return;
      }

      const resolvedShift: 'M' | 'E' = shift === 'M' || shift === 'E' ? shift : startMins < 12 * 60 ? 'M' : 'E';
      const dupKey = `${sessionCode}|${programCode}|${branchCode}|${semesterCode}|${subjectCode}|${subjectName}|${examDate}`;
      if (seenKeys.has(dupKey)) {
        errors.push({ row: rowNum, message: 'Duplicate row in CSV file' });
        return;
      }
      seenKeys.add(dupKey);

      validRows.push({
        row: rowNum,
        sessionCode,
        programCode,
        programName: raw.programName?.trim() || programCode.toUpperCase(),
        branchCode,
        branchName: raw.branchName?.trim() || branchCode.toUpperCase(),
        semesterCode,
        subjectCode,
        subjectName,
        examDate,
        startTime,
        endTime,
        shift: resolvedShift,
        examType: raw.examType?.trim() || 'REGULAR',
        notes: raw.notes?.trim() || undefined,
      });
    });

    const job = await prisma.importJob.create({
      data: {
        type: ImportType.TIMETABLE,
        mode,
        status: ImportStatus.VALIDATED,
        fileName: file.originalname,
        totalRows: rows.length,
        validRows: validRows.length,
        errorRows: errors.length,
        summaryJson: { validRows } as unknown as Prisma.InputJsonValue,
        errorsJson: errors as unknown as Prisma.InputJsonValue,
        adminId: admin.id,
      },
    });

    return {
      importId: job.id,
      type: job.type,
      mode: job.mode,
      totalRows: job.totalRows,
      validRows: job.validRows,
      errorRows: job.errorRows,
      canCommit: errors.length === 0 && validRows.length > 0,
      errors,
      preview: validRows.slice(0, 10),
    };
  }

  async commitTimetableImport(importId: string, admin: { id: string; email: string; ip?: string }) {
    const job = await prisma.importJob.findUnique({ where: { id: importId } });
    if (!job || job.type !== ImportType.TIMETABLE) {
      throw new NotFoundError('Timetable import job not found');
    }
    if (job.status === ImportStatus.COMMITTED) {
      throw new BadRequestError('Import job has already been committed');
    }
    if (job.errorRows > 0) {
      throw new BadRequestError('Cannot commit import with validation errors. Fix errors and re-validate.');
    }

    const summary = job.summaryJson as unknown as { validRows: ValidatedTimetableRow[] } | null;
    const validRows = summary?.validRows ?? [];
    if (validRows.length === 0) {
      throw new BadRequestError('No valid rows to commit');
    }

    let inserted = 0;
    let updated = 0;

    await prisma.$transaction(
      async (tx) => {
        const sessionCodes = [...new Set(validRows.map((r) => r.sessionCode))];
        const sessions = await tx.academicSession.findMany({ where: { code: { in: sessionCodes } } });
        const sessionCache = new Map(sessions.map((s) => [s.code, s.id]));
        for (const sc of sessionCodes) {
          if (!sessionCache.has(sc)) {
            throw new NotFoundError(`Academic session '${sc}' not found`);
          }
        }

        if (job.mode === ImportMode.REPLACE) {
          await tx.timetableEntry.deleteMany({
            where: { sessionId: { in: sessions.map((s) => s.id) } },
          });
        }

        // 1. Batch-create and load Programs
        const uniquePrograms = new Map<string, string>();
        for (const r of validRows) {
          if (!uniquePrograms.has(r.programCode)) uniquePrograms.set(r.programCode, r.programName);
        }
        await tx.program.createMany({
          data: [...uniquePrograms.entries()].map(([code, name]) => ({ code, name })),
          skipDuplicates: true,
        });
        const programs = await tx.program.findMany({
          where: { code: { in: [...uniquePrograms.keys()] } },
          select: { id: true, code: true },
        });
        const programCache = new Map(programs.map((p) => [p.code, p.id]));

        // 2. Batch-create and load Branches
        const uniqueBranches = new Map<string, { programId: string; code: string; name: string }>();
        for (const r of validRows) {
          const programId = programCache.get(r.programCode)!;
          const k = `${programId}|${r.branchCode}`;
          if (!uniqueBranches.has(k)) {
            uniqueBranches.set(k, { programId, code: r.branchCode, name: r.branchName });
          }
        }
        await tx.branch.createMany({
          data: [...uniqueBranches.values()],
          skipDuplicates: true,
        });
        const branches = await tx.branch.findMany({
          where: { programId: { in: [...programCache.values()] } },
          select: { id: true, programId: true, code: true },
        });
        const branchCache = new Map(branches.map((b) => [`${b.programId}|${b.code}`, b.id]));

        // 3. Batch-create and load Semesters
        const uniqueSemesters = new Map<string, { branchId: string; code: string; label: string }>();
        for (const r of validRows) {
          const programId = programCache.get(r.programCode)!;
          const branchId = branchCache.get(`${programId}|${r.branchCode}`)!;
          const k = `${branchId}|${r.semesterCode}`;
          if (!uniqueSemesters.has(k)) {
            uniqueSemesters.set(k, {
              branchId,
              code: r.semesterCode,
              label: `Semester ${r.semesterCode}`,
            });
          }
        }
        await tx.semester.createMany({
          data: [...uniqueSemesters.values()],
          skipDuplicates: true,
        });
        const semesters = await tx.semester.findMany({
          where: { branchId: { in: [...branchCache.values()] } },
          select: { id: true, branchId: true, code: true },
        });
        const semesterCache = new Map(semesters.map((s) => [`${s.branchId}|${s.code}`, s.id]));

        // 4. Batch-create and load Subjects
        const uniqueSubjects = new Map<string, { code: string; name: string }>();
        for (const r of validRows) {
          const k = `${r.subjectCode}|${r.subjectName}`;
          if (!uniqueSubjects.has(k)) {
            uniqueSubjects.set(k, { code: r.subjectCode, name: r.subjectName });
          }
        }
        await tx.subject.createMany({
          data: [...uniqueSubjects.values()],
          skipDuplicates: true,
        });
        const subjects = await tx.subject.findMany({
          where: { code: { in: [...new Set(validRows.map((r) => r.subjectCode))] } },
          select: { id: true, code: true, name: true },
        });
        const subjectCache = new Map(subjects.map((s) => [`${s.code}|${s.name}`, s.id]));

        // 5. Build preparedRows purely in-memory (zero DB calls)
        const preparedRows = validRows.map((row) => {
          const sessionId = sessionCache.get(row.sessionCode)!;
          const programId = programCache.get(row.programCode)!;
          const branchId = branchCache.get(`${programId}|${row.branchCode}`)!;
          const semesterId = semesterCache.get(`${branchId}|${row.semesterCode}`)!;
          const subjectId = subjectCache.get(`${row.subjectCode}|${row.subjectName}`)!;
          return {
            sessionId,
            programId,
            branchId,
            semesterId,
            subjectId,
            subjectCode: row.subjectCode,
            subjectName: row.subjectName,
            examDate: new Date(`${row.examDate}T00:00:00.000Z`),
            startTime: row.startTime,
            endTime: row.endTime,
            shift: row.shift,
            examType: row.examType,
            notes: row.notes ?? null,
          };
        });

        const sessionIds = [...new Set(preparedRows.map((r) => r.sessionId))];
        const existingEntries = await tx.timetableEntry.findMany({
          where: { sessionId: { in: sessionIds } },
          select: {
            id: true,
            sessionId: true,
            programId: true,
            branchId: true,
            semesterId: true,
            subjectCode: true,
            subjectName: true,
            examDate: true,
          },
        });

        const existingMap = new Map<string, string>();
        for (const e of existingEntries) {
          const k = `${e.sessionId}|${e.programId}|${e.branchId}|${e.semesterId}|${e.subjectCode}|${e.subjectName}|${e.examDate.toISOString()}`;
          existingMap.set(k, e.id);
        }

        const toInsert: Array<{
          sessionId: string;
          programId: string;
          branchId: string;
          semesterId: string;
          subjectId: string;
          subjectCode: string;
          subjectName: string;
          examDate: Date;
          startTime: string;
          endTime: string;
          shift: string;
          examType: string;
          notes: string | null;
          status: TimetableStatus;
          publishedAt: Date;
        }> = [];

        const toUpdate: Array<{
          id: string;
          startTime: string;
          endTime: string;
          shift: string;
          examType: string;
          notes: string | null;
        }> = [];

        const now = new Date();
        for (const r of preparedRows) {
          const k = `${r.sessionId}|${r.programId}|${r.branchId}|${r.semesterId}|${r.subjectCode}|${r.subjectName}|${r.examDate.toISOString()}`;
          const existingId = existingMap.get(k);
          if (existingId) {
            if (job.mode === ImportMode.UPDATE || job.mode === ImportMode.REPLACE) {
              toUpdate.push({
                id: existingId,
                startTime: r.startTime,
                endTime: r.endTime,
                shift: r.shift,
                examType: r.examType,
                notes: r.notes,
              });
            }
          } else {
            toInsert.push({
              ...r,
              status: TimetableStatus.PUBLISHED,
              publishedAt: now,
            });
          }
        }

        if (toInsert.length > 0) {
          const created = await tx.timetableEntry.createMany({
            data: toInsert,
            skipDuplicates: true,
          });
          inserted += created.count;
        }

        if (toUpdate.length > 0) {
          await Promise.all(
            toUpdate.map((u) =>
              tx.timetableEntry.update({
                where: { id: u.id },
                data: {
                  startTime: u.startTime,
                  endTime: u.endTime,
                  shift: u.shift,
                  examType: u.examType,
                  notes: u.notes,
                },
              })
            )
          );
          updated += toUpdate.length;
        }

        await tx.importJob.update({
          where: { id: job.id },
          data: { status: ImportStatus.COMMITTED, committedAt: new Date() },
        });
      },
      { maxWait: 20000, timeout: 60000 }
    );

    await cacheDelPattern('timetable:*');

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'CSV_TIMETABLE_COMMITTED',
      entityType: 'ImportJob',
      entityId: job.id,
      metadata: { inserted, updated, mode: job.mode },
      ipAddress: admin.ip,
    });

    return { importId: job.id, inserted, updated, totalProcessed: validRows.length };
  }

  async validateBuildingsCsv(
    file: Express.Multer.File,
    mode: ImportMode,
    admin: { id: string; email: string }
  ) {
    const rows = await this.streamParseCsv(file.buffer);
    if (rows.length === 0) throw new BadRequestError('CSV file contains no data rows');

    const headers = Object.keys(rows[0]);
    if (!headers.includes('code') || !headers.includes('name')) {
      throw new BadRequestError('Missing mandatory CSV columns: code, name');
    }

    const errors: CsvRowError[] = [];
    const validRows: ValidatedBuildingRow[] = [];
    const seen = new Set<string>();

    rows.forEach((raw, idx) => {
      const rowNum = idx + 2;
      const code = raw.code?.trim().toUpperCase();
      const name = raw.name?.trim();
      if (!code || !name) {
        errors.push({ row: rowNum, message: 'code and name are required' });
        return;
      }
      if (seen.has(code)) {
        errors.push({ row: rowNum, field: 'code', message: `Duplicate building code '${code}' in CSV` });
        return;
      }
      seen.add(code);
      validRows.push({
        row: rowNum,
        code,
        name,
        description: raw.description?.trim() || undefined,
        imageUrl: raw.imageUrl?.trim() || undefined,
        location: raw.location?.trim() || undefined,
      });
    });

    const job = await prisma.importJob.create({
      data: {
        type: ImportType.BUILDINGS,
        mode,
        status: ImportStatus.VALIDATED,
        fileName: file.originalname,
        totalRows: rows.length,
        validRows: validRows.length,
        errorRows: errors.length,
        summaryJson: { validRows } as unknown as Prisma.InputJsonValue,
        errorsJson: errors as unknown as Prisma.InputJsonValue,
        adminId: admin.id,
      },
    });

    return {
      importId: job.id,
      type: job.type,
      mode: job.mode,
      totalRows: job.totalRows,
      validRows: job.validRows,
      errorRows: job.errorRows,
      canCommit: errors.length === 0 && validRows.length > 0,
      errors,
      preview: validRows.slice(0, 10),
    };
  }

  async commitBuildingsImport(importId: string, admin: { id: string; email: string; ip?: string }) {
    const job = await prisma.importJob.findUnique({ where: { id: importId } });
    if (!job || job.type !== ImportType.BUILDINGS) {
      throw new NotFoundError('Buildings import job not found');
    }
    if (job.status === ImportStatus.COMMITTED) {
      throw new BadRequestError('Import job already committed');
    }
    if (job.errorRows > 0) {
      throw new BadRequestError('Cannot commit import with validation errors');
    }

    const summary = job.summaryJson as unknown as { validRows: ValidatedBuildingRow[] } | null;
    const validRows = summary?.validRows ?? [];
    let inserted = 0;
    let updated = 0;

    await prisma.$transaction(async (tx) => {
      for (const row of validRows) {
        const existing = await tx.building.findUnique({ where: { code: row.code } });
        if (existing) {
          if (job.mode === ImportMode.UPDATE || job.mode === ImportMode.REPLACE) {
            await tx.building.update({
              where: { id: existing.id },
              data: {
                name: row.name,
                description: row.description ?? null,
                imageUrl: row.imageUrl ?? null,
                location: row.location ?? null,
              },
            });
            updated++;
          }
        } else {
          await tx.building.create({
            data: {
              code: row.code,
              name: row.name,
              description: row.description ?? null,
              imageUrl: row.imageUrl ?? null,
              location: row.location ?? null,
            },
          });
          inserted++;
        }
      }

      await tx.importJob.update({
        where: { id: job.id },
        data: { status: ImportStatus.COMMITTED, committedAt: new Date() },
      });
    });

    await cacheDelPattern('building:*');
    await cacheDelPattern('buildings:*');

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: 'CSV_BUILDINGS_COMMITTED',
      entityType: 'ImportJob',
      entityId: job.id,
      metadata: { inserted, updated, mode: job.mode },
      ipAddress: admin.ip,
    });

    return { importId: job.id, inserted, updated, totalProcessed: validRows.length };
  }

  async listHistory(page: number, limit: number) {
    const [total, items] = await Promise.all([
      prisma.importJob.count(),
      prisma.importJob.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          type: true,
          mode: true,
          status: true,
          fileName: true,
          totalRows: true,
          validRows: true,
          errorRows: true,
          createdAt: true,
          committedAt: true,
          admin: { select: { id: true, email: true, name: true } },
        },
      }),
    ]);

    return {
      items,
      meta: buildPaginationMeta(page, limit, total) as unknown as Record<string, unknown>,
    };
  }

  async getJobById(importId: string) {
    const job = await prisma.importJob.findUnique({
      where: { id: importId },
      include: { admin: { select: { id: true, email: true, name: true } } },
    });
    if (!job) throw new NotFoundError('Import job not found');
    return job;
  }
}

export const csvImportService = new CsvImportService();
