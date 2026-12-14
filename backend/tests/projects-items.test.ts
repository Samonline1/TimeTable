import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    $queryRaw: vi.fn(),
    admin: {
      findUnique: vi.fn(),
    },
    projectListing: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    lostFoundItem: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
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

describe('Project Partner Finder, Lost & Found, and Admin APIs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/v1/projects allows public creation and enforces 3/day IP rate limit', async () => {
    mockPrisma.projectListing.create.mockResolvedValue({
      id: 'proj-1',
      title: 'Campus Study App',
      status: 'ACTIVE',
    });

    const payload = {
      title: 'Campus Study App',
      description: 'Building a collaborative exam study tracker for JSU students.',
      peopleRequired: 2,
      rolesRequired: ['Frontend', 'Backend'],
      contactEmail: 'student@jsu.edu',
    };

    const r1 = await request(app).post('/api/v1/projects').send(payload);
    const r2 = await request(app).post('/api/v1/projects').send(payload);
    const r3 = await request(app).post('/api/v1/projects').send(payload);
    const r4 = await request(app).post('/api/v1/projects').send(payload);

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(201);
    expect(r4.status).toBe(429);
    expect(r4.body.success).toBe(false);
  });

  it('POST /api/v1/items creates a lost/found item without login', async () => {
    mockPrisma.lostFoundItem.create.mockResolvedValueOnce({
      id: 'item-1',
      title: 'Blue Scientific Calculator',
      type: 'FOUND',
      status: 'OPEN',
    });

    const res = await request(app).post('/api/v1/items').send({
      title: 'Blue Scientific Calculator',
      description: 'Found near Block A Room 204 after morning exam.',
      category: 'Electronics',
      type: 'FOUND',
      location: 'Block A Room 204',
      contactEmail: 'finder@jsu.edu',
      claimInstructions: 'Share the sticker name on the back cover.',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('item-1');
  });

  it('GET /api/v1/admin/dashboard rejects unauthenticated requests and allows admin JWT', async () => {
    const unauth = await request(app).get('/api/v1/admin/dashboard');
    expect(unauth.status).toBe(401);

    mockPrisma.admin.findUnique.mockResolvedValueOnce({
      id: 'admin-1',
      email: 'admin@jsu.edu',
      name: 'JSU Super Admin',
      role: 'SUPER_ADMIN',
      isActive: true,
      tokenVersion: 0,
    });
    mockPrisma.projectListing.count.mockResolvedValue(2);
    mockPrisma.lostFoundItem.count.mockResolvedValue(1);
    mockPrisma.projectListing.findMany.mockResolvedValueOnce([]);
    mockPrisma.lostFoundItem.findMany.mockResolvedValueOnce([]);

    const token = jwt.sign(
      { sub: 'admin-1', email: 'admin@jsu.edu', role: 'SUPER_ADMIN', tokenVersion: 0, jti: 'jti-admin' },
      process.env.JWT_SECRET!,
      { expiresIn: '1h' }
    );

    const authRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(authRes.status).toBe(200);
    expect(authRes.body.success).toBe(true);
    expect(authRes.body.data.stats.totalProjects).toBe(2);
  });
});
