import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    $queryRaw: vi.fn(),
    admin: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    academicSession: {
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    program: {
      findMany: vi.fn(),
    },
    timetableEntry: {
      count: vi.fn(),
      findMany: vi.fn(),
    },
    jobPosting: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  },
}));

vi.mock('../src/config/database', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';

const app = createApp();

describe('stu01 API core checks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /health returns 200 when database is reachable', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.app).toBe('stu01');
  });

  it('POST /api/v1/jobs rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/v1/jobs').send({
      title: 'Software Engineer Intern',
      company: 'Acme',
      role: 'SDE Intern',
      location: 'Remote',
      applyUrl: 'https://example.com/apply',
      description: 'Great internship opportunity for B.Tech CS students.',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/v1/jobs validates input and creates job for authenticated admin', async () => {
    mockPrisma.admin.findUnique.mockResolvedValueOnce({
      id: 'admin-1',
      email: 'admin@jsu.edu',
      name: 'JSU Super Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
      tokenVersion: 0,
    });
    mockPrisma.jobPosting.create.mockResolvedValueOnce({
      id: 'job-1',
      title: 'Software Engineer Intern',
      company: 'Acme Corp',
      role: 'SDE Intern',
      location: 'Remote',
      jobType: 'INTERNSHIP',
      applyUrl: 'https://example.com/apply',
      description: 'Great internship opportunity for B.Tech CS students.',
      tags: ['react', 'node'],
      isPinned: true,
      isUrgent: true,
      status: 'PUBLISHED',
      publishedAt: new Date().toISOString(),
    });
    mockPrisma.auditLog.create.mockResolvedValueOnce({});

    const token = jwt.sign(
      { sub: 'admin-1', email: 'admin@jsu.edu', role: 'SUPER_ADMIN', tokenVersion: 0, jti: 'jti-1' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Software Engineer Intern',
        company: 'Acme Corp',
        role: 'SDE Intern',
        location: 'Remote',
        jobType: 'INTERNSHIP',
        applyUrl: 'https://example.com/apply',
        description: 'Great internship opportunity for B.Tech CS students.',
        tags: 'react, node',
        isPinned: 'true',
        isUrgent: 'true',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Software Engineer Intern');
    expect(mockPrisma.jobPosting.create).toHaveBeenCalledTimes(1);
  });

  it('GET /api/v1/jobs returns published jobs with pagination meta', async () => {
    mockPrisma.jobPosting.count.mockResolvedValueOnce(1);
    mockPrisma.jobPosting.findMany.mockResolvedValueOnce([
      {
        id: 'job-1',
        title: 'Software Engineer Intern',
        company: 'Acme Corp',
        status: 'PUBLISHED',
      },
    ]);

    const res = await request(app).get('/api/v1/jobs');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });

  it('GET /api/v1/timetables/courses returns courses tree', async () => {
    mockPrisma.academicSession.findFirst.mockResolvedValueOnce({
      id: 'sess-1',
      code: '2025-26-even',
      title: 'Even Semester Examination 2025-2026',
      academicYear: '2025-2026',
      semesterType: 'EVEN',
      isCurrent: false,
    });
    mockPrisma.program.findMany.mockResolvedValueOnce([
      {
        code: 'btech',
        name: 'Bachelor of Technology',
        branches: [
          {
            code: 'cs',
            name: 'Computer Science Engineering',
            semesters: [{ code: '2', label: 'Semester 2' }],
          },
        ],
      },
    ]);

    const res = await request(app).get('/api/v1/timetables/courses');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.courses[0].id).toBe('btech');
  });
});
