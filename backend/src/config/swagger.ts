import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'stu01 — JSU Exam Timetable, Campus & Job Updates API',
      version: '1.0.0',
      description:
        'Decoupled REST API (Modular Monolith) for JSU Exam Timetable, Academic Sessions, Buildings & Rooms, CSV Bulk Imports, Practice Resources, and Instant Job Updates.',
    },
    servers: [
      {
        url: env.API_PREFIX,
        description: 'API v1',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Admin login',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email' },
                    password: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'JWT issued' }, '401': { description: 'Invalid credentials' } },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Admin logout (revokes active token)',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Logged out' } },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Get current admin profile',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Admin profile' } },
        },
      },
      '/sessions': {
        get: { tags: ['Academic Sessions'], summary: 'List academic sessions', responses: { '200': { description: 'OK' } } },
        post: {
          tags: ['Academic Sessions'],
          summary: 'Create academic session',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/sessions/{sessionId}': {
        get: {
          tags: ['Academic Sessions'],
          summary: 'Get academic session by ID or code',
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' } },
        },
        patch: {
          tags: ['Academic Sessions'],
          summary: 'Update academic session',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated' } },
        },
        delete: {
          tags: ['Academic Sessions'],
          summary: 'Delete draft academic session',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Deleted' }, '409': { description: 'Has published records' } },
        },
      },
      '/timetables/courses': {
        get: {
          tags: ['Timetables'],
          summary: 'Get courses -> branches -> semesters selector tree',
          parameters: [{ name: 'session', in: 'query', schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' } },
        },
      },
      '/timetables/stats/today': {
        get: {
          tags: ['Timetables'],
          summary: 'Get total exam count across all branches/semesters for today (cached in DailyExamStat & Redis)',
          parameters: [{ name: 'date', in: 'query', schema: { type: 'string', example: '2026-04-15' } }],
          responses: { '200': { description: 'Daily exam count summary' } },
        },
      },
      '/timetables': {
        get: {
          tags: ['Timetables'],
          summary: 'Query timetable entries by session, program, branch, semester',
          parameters: [
            { name: 'session', in: 'query', schema: { type: 'string' } },
            { name: 'program', in: 'query', schema: { type: 'string' } },
            { name: 'branch', in: 'query', schema: { type: 'string' } },
            { name: 'semester', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'OK' } },
        },
        post: {
          tags: ['Timetables'],
          summary: 'Create timetable entry',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/timetables/{id}': {
        get: {
          tags: ['Timetables'],
          summary: 'Get timetable entry',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' } },
        },
        patch: {
          tags: ['Timetables'],
          summary: 'Update timetable entry',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated' } },
        },
        delete: {
          tags: ['Timetables'],
          summary: 'Delete timetable entry',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Deleted' } },
        },
      },
      '/timetables/{id}/publish': {
        post: {
          tags: ['Timetables'],
          summary: 'Publish timetable entry',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Published' } },
        },
      },
      '/imports/timetable/validate': {
        post: {
          tags: ['CSV Imports'],
          summary: 'Dry-run validate timetable CSV',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Validation report' } },
        },
      },
      '/imports/timetable/commit': {
        post: {
          tags: ['CSV Imports'],
          summary: 'Commit validated timetable CSV in a transaction',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Committed' } },
        },
      },
      '/imports/buildings/validate': {
        post: {
          tags: ['CSV Imports'],
          summary: 'Dry-run validate buildings CSV',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Validation report' } },
        },
      },
      '/imports/buildings/commit': {
        post: {
          tags: ['CSV Imports'],
          summary: 'Commit validated buildings CSV in a transaction',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'Committed' } },
        },
      },
      '/imports/history': {
        get: {
          tags: ['CSV Imports'],
          summary: 'List CSV import history',
          security: [{ bearerAuth: [] }],
          responses: { '200': { description: 'OK' } },
        },
      },
      '/buildings': {
        get: { tags: ['Buildings'], summary: 'List buildings', responses: { '200': { description: 'OK' } } },
        post: {
          tags: ['Buildings'],
          summary: 'Create building (Cloudinary URL in imageUrl)',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/rooms': {
        get: { tags: ['Rooms'], summary: 'List rooms', responses: { '200': { description: 'OK' } } },
        post: {
          tags: ['Rooms'],
          summary: 'Create room',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/jobs': {
        get: {
          tags: ['Job Updates'],
          summary: 'List published job updates (pinned & urgent first)',
          parameters: [
            { name: 'jobType', in: 'query', schema: { type: 'string' } },
            { name: 'q', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'OK' } },
        },
        post: {
          tags: ['Job Updates'],
          summary: 'Insert & immediately publish a new job update (JSON or form-urlencoded)',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created and cache invalidated' } },
        },
      },
      '/jobs/{id}': {
        get: {
          tags: ['Job Updates'],
          summary: 'Get job update details',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'OK' } },
        },
        patch: {
          tags: ['Job Updates'],
          summary: 'Update job posting',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Updated' } },
        },
        delete: {
          tags: ['Job Updates'],
          summary: 'Delete job posting',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': { description: 'Deleted' } },
        },
      },
      '/resources': {
        get: { tags: ['Practice Resources'], summary: 'List coding practice resources', responses: { '200': { description: 'OK' } } },
        post: {
          tags: ['Practice Resources'],
          summary: 'Create coding practice resource',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/projects': {
        get: { tags: ['Project Partner Finder'], summary: 'List active project partner listings', responses: { '200': { description: 'OK' } } },
        post: { tags: ['Project Partner Finder'], summary: 'Submit a project listing (max 3/IP/24h)', responses: { '201': { description: 'Created' }, '429': { description: 'Daily limit reached' } } },
      },
      '/items': {
        get: { tags: ['Lost & Found'], summary: 'List lost & found campus items', responses: { '200': { description: 'OK' } } },
        post: { tags: ['Lost & Found'], summary: 'Report lost or found item (max 3/IP/24h)', responses: { '201': { description: 'Created' }, '429': { description: 'Daily limit reached' } } },
      },
      '/admin/dashboard': {
        get: { tags: ['Admin'], summary: 'Admin dashboard statistics & recent submissions', security: [{ bearerAuth: [] }], responses: { '200': { description: 'OK' } } },
      },
      '/notifications': {
        get: {
          tags: ['Notifications'],
          summary: 'List active notifications (scoped by program, branch, semester, or all=true)',
          parameters: [
            { name: 'program', in: 'query', schema: { type: 'string' } },
            { name: 'branch', in: 'query', schema: { type: 'string' } },
            { name: 'semester', in: 'query', schema: { type: 'string' } },
            { name: 'all', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          ],
          responses: { '200': { description: 'OK' } },
        },
        post: {
          tags: ['Notifications'],
          summary: 'Admin: publish a tagged notification (EMERGENCY | EXAM | GENERAL) with optional photo URL',
          security: [{ bearerAuth: [] }],
          responses: { '201': { description: 'Created' } },
        },
      },
      '/analyze': {
        post: {
          tags: ['TrustHire Analyzer'],
          summary: 'Analyze a job/internship from JD URL, pasted JD text, or manual details (no auth required)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['inputType'],
                  properties: {
                    inputType: { type: 'string', enum: ['url', 'description', 'manual'] },
                    jdUrl: { type: 'string', format: 'uri' },
                    jdDescription: { type: 'string' },
                    jobDetails: { type: 'object' },
                    candidateSkills: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Research & skill match analysis report' },
            '400': { description: 'Validation or SSRF URL error' },
          },
        },
      },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
