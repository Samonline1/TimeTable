import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { PrismaClient, AdminRole, SessionStatus, TimetableStatus } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

interface RawSubject {
  code: string;
  name: string;
  Date: string;
  startTime: string;
  endTime: string;
  shift: string;
}

interface RawSemester {
  id: string;
  subjects: RawSubject[];
}

interface RawBranch {
  id: string;
  name: string;
  semesters: RawSemester[];
}

interface RawCourse {
  id: string;
  name: string;
  branches: RawBranch[];
}

interface RawDatesheet {
  courses: RawCourse[];
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'JSU Super Admin';

  if (!email || !password) {
    console.warn('⚠️  ADMIN_EMAIL or ADMIN_PASSWORD not set. Skipping admin seed.');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`ℹ️  Admin already exists (${email}) — skipping duplicate creation.`);
    return;
  }

  await prisma.admin.create({
    data: {
      email,
      name,
      passwordHash,
      role: AdminRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log(`✅ Created initial SUPER_ADMIN: ${email}`);
}

async function seedOlderTimetable() {
  const dataPath = path.join(__dirname, 'data', 'datesheet-2025-26-even.json');
  if (!fs.existsSync(dataPath)) {
    console.warn(`⚠️  Older timetable JSON not found at ${dataPath}. Skipping.`);
    return;
  }

  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf-8')) as RawDatesheet;

  const session = await prisma.academicSession.upsert({
    where: { code: '2025-26-even' },
    update: {},
    create: {
      code: '2025-26-even',
      academicYear: '2025-2026',
      semesterType: 'EVEN',
      examType: 'END_SEMESTER',
      title: 'Even Semester Examination 2025-2026',
      startDate: new Date('2026-04-06T00:00:00.000Z'),
      endDate: new Date('2026-04-30T00:00:00.000Z'),
      status: SessionStatus.PUBLISHED,
      isCurrent: false,
    },
  });

  let createdCount = 0;

  for (const course of raw.courses) {
    const program = await prisma.program.upsert({
      where: { code: course.id },
      update: { name: course.name },
      create: { code: course.id, name: course.name },
    });

    for (const rawBranch of course.branches) {
      const branch = await prisma.branch.upsert({
        where: { programId_code: { programId: program.id, code: rawBranch.id } },
        update: { name: rawBranch.name },
        create: {
          programId: program.id,
          code: rawBranch.id,
          name: rawBranch.name,
        },
      });

      for (const rawSem of rawBranch.semesters) {
        const semester = await prisma.semester.upsert({
          where: { branchId_code: { branchId: branch.id, code: rawSem.id } },
          update: { label: `Semester ${rawSem.id}` },
          create: {
            branchId: branch.id,
            code: rawSem.id,
            label: `Semester ${rawSem.id}`,
          },
        });

        for (const subj of rawSem.subjects) {
          const code = subj.code.trim();
          const name = subj.name.trim();
          const examDate = new Date(`${subj.Date}T00:00:00.000Z`);

          const subject = await prisma.subject.upsert({
            where: { code_name: { code, name } },
            update: {},
            create: { code, name },
          });

          const existingEntry = await prisma.timetableEntry.findUnique({
            where: {
              sessionId_programId_branchId_semesterId_subjectCode_subjectName_examDate: {
                sessionId: session.id,
                programId: program.id,
                branchId: branch.id,
                semesterId: semester.id,
                subjectCode: code,
                subjectName: name,
                examDate,
              },
            },
          });

          if (!existingEntry) {
            await prisma.timetableEntry.create({
              data: {
                sessionId: session.id,
                programId: program.id,
                branchId: branch.id,
                semesterId: semester.id,
                subjectId: subject.id,
                subjectCode: code,
                subjectName: name,
                examDate,
                startTime: subj.startTime.trim(),
                endTime: subj.endTime.trim(),
                shift: subj.shift.trim(),
                examType: 'REGULAR',
                status: TimetableStatus.PUBLISHED,
                publishedAt: new Date(),
              },
            });
            createdCount++;
          }
        }
      }
    }
  }

  console.log(`✅ Seeded older timetable (2025-26-even): ${createdCount} new entries inserted.`);
}

async function main() {
  await seedAdmin();
  await seedOlderTimetable();
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
