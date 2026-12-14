import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPrisma } = vi.hoisted(() => {
  const tx = {
    company: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    analyzedJob: {
      create: vi.fn(),
    },
    researchSource: {
      createMany: vi.fn(),
    },
    jobAnalysis: {
      create: vi.fn(),
    },
  };

  return {
    mockPrisma: {
      $queryRaw: vi.fn(),
      analyzedJob: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
      $transaction: vi.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
      _tx: tx,
    },
  };
});

vi.mock('../src/config/database', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';

const app = createApp();

describe('TrustHire POST /api/v1/analyze', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.analyzedJob.findFirst.mockResolvedValue(null);
    mockPrisma._tx.company.findFirst.mockResolvedValue(null);
    mockPrisma._tx.company.create.mockResolvedValue({ id: 'comp-1', name: 'Example Technologies' });
    mockPrisma._tx.analyzedJob.create.mockResolvedValue({ id: 'job-1' });
    mockPrisma._tx.jobAnalysis.create.mockResolvedValue({ id: 'analysis-1' });
  });

  it('analyzes manual job with candidateSkills and normalizes aliases (66.67%)', async () => {
    const res = await request(app)
      .post('/api/v1/analyze')
      .send({
        inputType: 'manual',
        jobDetails: {
          role: 'Full Stack Developer Intern',
          companyName: 'Example Technologies',
          experienceRequired: 'Fresher',
          requiredSkills: ['React', 'Node.js', 'PostgreSQL'],
          stipend: '20000 INR/month',
        },
        candidateSkills: ['ReactJS', 'JavaScript', 'Express', 'NodeJS'],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.analysisId).toBe('analysis-1');
    expect(res.body.skillAnalysis.status).toBe('completed');
    expect(res.body.skillAnalysis.matchPercentage).toBe(66.67);
    expect(res.body.skillAnalysis.matchedSkills).toEqual(['React', 'Node.js']);
    expect(res.body.skillAnalysis.missingSkills).toEqual(['PostgreSQL']);
    expect(res.body.recommendation.score).toBeTypeOf('number');
  });

  it('does not block or mark skills missing when candidateSkills are omitted', async () => {
    const res = await request(app)
      .post('/api/v1/analyze')
      .send({
        inputType: 'manual',
        jobDetails: {
          role: 'Frontend Developer Intern',
          companyName: 'Example Technologies',
          experienceRequired: 'Fresher',
          requiredSkills: ['React', 'TypeScript'],
          stipend: 'Unspecified',
        },
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.skillAnalysis.status).toBe('not_provided');
    expect(res.body.skillAnalysis.matchPercentage).toBeNull();
    expect(res.body.skillAnalysis.matchedSkills).toEqual([]);
    expect(res.body.skillAnalysis.missingSkills).toEqual([]);
    expect(res.body.reviews.overallSummary).toBe('insufficient_data');
  });

  it('extracts skills from pasted jdDescription without requiring auth', async () => {
    const res = await request(app)
      .post('/api/v1/analyze')
      .send({
        inputType: 'description',
        jdDescription:
          'Company: Acme Labs. We are hiring a React Developer Intern (0-1 years). Required skills: React, TypeScript, Tailwind CSS. Stipend: ₹15,000/month.',
        candidateSkills: ['React', 'Tailwind'],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.job.requiredSkills).toContain('React');
    expect(res.body.skillAnalysis.status).toBe('completed');
  });

  it('blocks SSRF attempts targeting localhost or private IPs', async () => {
    const res = await request(app)
      .post('/api/v1/analyze')
      .send({
        inputType: 'url',
        jdUrl: 'http://127.0.0.1:5000/internal',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns cached analysis without re-running when exact JD was already analyzed', async () => {
    mockPrisma.analyzedJob.findFirst.mockResolvedValueOnce({
      role: 'React Intern',
      experience: 'Fresher',
      stipend: '15000 INR',
      requiredSkills: ['React'],
      company: { name: 'Acme Labs' },
      analyses: [
        {
          id: 'prev-analysis-1',
          companyResearch: { verificationStatus: 'insufficient_data' },
          reviews: { overallSummary: 'insufficient_data' },
          skillAnalysis: { status: 'not_provided', matchPercentage: null },
          recommendation: { decision: 'YES', score: 65 },
        },
      ],
    });

    const res = await request(app)
      .post('/api/v1/analyze')
      .send({
        inputType: 'description',
        jdDescription: 'Company: Acme Labs. React Intern role with 15000 INR stipend.',
      });

    expect(res.status).toBe(200);
    expect(res.body.alreadyAnalyzed).toBe(true);
    expect(res.body.analysisId).toBe('prev-analysis-1');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });
});
