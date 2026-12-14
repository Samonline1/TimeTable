import { z } from 'zod';

const optionalSkills = z.array(z.string().min(1).max(60)).optional();

const urlInputSchema = z.object({
  inputType: z.literal('url'),
  jdUrl: z.string().url('Valid jdUrl is required'),
  candidateSkills: optionalSkills,
});

const descriptionInputSchema = z.object({
  inputType: z.literal('description'),
  jdDescription: z.string().min(20, 'jdDescription must be at least 20 characters').max(20000),
  candidateSkills: optionalSkills,
});

const manualInputSchema = z.object({
  inputType: z.literal('manual'),
  jobDetails: z.object({
    role: z.string().min(2).max(150),
    companyName: z.string().min(2).max(150),
    experienceRequired: z.string().max(100).default('Unspecified'),
    requiredSkills: z.array(z.string().min(1).max(60)).default([]),
    stipend: z.string().max(100).default('Unspecified'),
  }),
  candidateSkills: optionalSkills,
});

export const analyzeJobSchema = z.discriminatedUnion('inputType', [
  urlInputSchema,
  descriptionInputSchema,
  manualInputSchema,
]);

export type AnalyzeJobInput = z.infer<typeof analyzeJobSchema>;
