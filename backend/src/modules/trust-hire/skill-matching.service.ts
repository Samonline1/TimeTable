import { deduplicateSkills, normalizeSkillName } from '../../utils/normalize-skills';

export interface SkillAnalysisResult {
  status: 'completed' | 'not_provided';
  matchPercentage: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  profileSkills: string[];
  message?: string;
}

export class SkillMatchingService {
  compare(requiredSkills: string[], candidateSkills?: string[]): SkillAnalysisResult {
    const cleanProfile = deduplicateSkills(candidateSkills ?? []);
    if (cleanProfile.length === 0) {
      return {
        status: 'not_provided',
        matchPercentage: null,
        matchedSkills: [],
        missingSkills: [],
        profileSkills: [],
        message: 'Candidate profile skills are missing. Provide your skills to calculate the match.',
      };
    }

    const cleanRequired = deduplicateSkills(requiredSkills);
    if (cleanRequired.length === 0) {
      return {
        status: 'completed',
        matchPercentage: null,
        matchedSkills: [],
        missingSkills: [],
        profileSkills: cleanProfile,
        message: 'No required skills were specified in the job description.',
      };
    }

    const candidateSet = new Set(cleanProfile.map(normalizeSkillName));
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    for (const reqSkill of cleanRequired) {
      if (candidateSet.has(normalizeSkillName(reqSkill))) {
        matchedSkills.push(reqSkill);
      } else {
        missingSkills.push(reqSkill);
      }
    }

    const matchPercentage = Number(((matchedSkills.length / cleanRequired.length) * 100).toFixed(2));

    return {
      status: 'completed',
      matchPercentage,
      matchedSkills,
      missingSkills,
      profileSkills: cleanProfile,
    };
  }
}

export const skillMatchingService = new SkillMatchingService();
