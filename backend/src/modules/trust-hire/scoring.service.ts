import { SkillAnalysisResult } from './skill-matching.service';

export interface RecommendationResult {
  decision: 'YES' | 'NO';
  score: number;
  summary: string;
  reasons: string[];
}

export class ScoringService {
  evaluate(params: {
    verificationStatus: string;
    redFlags: string[];
    reviewsOverallSummary: string;
    skillAnalysis: SkillAnalysisResult;
    stipend?: string | null;
  }): RecommendationResult {
    let score = 50;
    const reasons: string[] = [];

    if (params.verificationStatus === 'verified') {
      score += 25;
      reasons.push('Company official presence and identity are verified.');
    } else if (params.verificationStatus === 'partially_verified') {
      score += 12;
      reasons.push('Company has a partially verified public web presence.');
    } else {
      reasons.push('Limited public company verification data found.');
    }

    if (params.redFlags.length === 0) {
      score += 10;
    } else {
      score -= Math.min(40, params.redFlags.length * 15);
      reasons.push(`Detected ${params.redFlags.length} potential red flag(s) in public research.`);
    }

    if (params.reviewsOverallSummary && params.reviewsOverallSummary !== 'insufficient_data') {
      score += 5;
      reasons.push('Public employee or interview feedback was retrieved.');
    } else {
      reasons.push('Insufficient public review data; neutral weighting applied.');
    }

    if (params.skillAnalysis.status === 'completed' && params.skillAnalysis.matchPercentage !== null) {
      if (params.skillAnalysis.matchPercentage >= 70) {
        score += 12;
        reasons.push(`Strong technical skill match (${params.skillAnalysis.matchPercentage}%).`);
      } else if (params.skillAnalysis.matchPercentage >= 40) {
        score += 5;
        reasons.push(`Moderate technical skill match (${params.skillAnalysis.matchPercentage}%).`);
      } else {
        score -= 10;
        reasons.push(`Low technical skill match (${params.skillAnalysis.matchPercentage}%).`);
      }
    }

    if (params.stipend && /unpaid|0\s*inr/i.test(params.stipend)) {
      score -= 5;
      reasons.push('Role appears unpaid or compensation is zero.');
    }

    const boundedScore = Math.max(0, Math.min(100, Math.round(score)));
    const decision: 'YES' | 'NO' = boundedScore >= 55 && params.redFlags.length < 3 ? 'YES' : 'NO';

    const summary =
      decision === 'YES'
        ? 'The role appears suitable based on the available company verification and research.'
        : 'Proceed with caution or avoid; verification gaps, red flags, or low compatibility lowered the score.';

    return {
      decision,
      score: boundedScore,
      summary,
      reasons,
    };
  }
}

export const scoringService = new ScoringService();
