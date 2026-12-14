import axios from 'axios';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { isGroqConfigured } from '../../config/groq';
import { deduplicateSkills } from '../../utils/normalize-skills';
import { AnalyzeJobInput } from './analysis.validator';
import { groqService } from './groq.service';
import { jdExtractionService } from './jd-extraction.service';
import { scoringService } from './scoring.service';
import { skillMatchingService } from './skill-matching.service';

interface RedditSnippet {
  title: string;
  subreddit: string;
  url: string;
  snippet: string;
}

async function fetchRedditReviews(companyName: string): Promise<RedditSnippet[]> {
  if (
    env.NODE_ENV === 'test' ||
    !companyName ||
    companyName === 'Unspecified Company'
  ) {
    return [];
  }

  try {
    const query = `${companyName} interview OR work OR review OR internship`;
    const res = await axios.get('https://www.reddit.com/search.json', {
      params: { q: query, limit: 4, sort: 'relevance', type: 'link' },
      timeout: 4000,
      headers: {
        'User-Agent': 'TrustHire-ResearchBot/1.0 (+https://github.com/Samonline1/TimeTable)',
      },
    });

    const children = res.data?.data?.children;
    if (!Array.isArray(children)) return [];

    return children
      .map((item: { data?: Record<string, unknown> }) => item?.data)
      .filter((d): d is Record<string, unknown> => Boolean(d && d.title))
      .slice(0, 4)
      .map((d) => ({
        title: String(d.title),
        subreddit: String(d.subreddit_name_prefixed || `r/${d.subreddit || 'reddit'}`),
        url: d.permalink ? `https://www.reddit.com${String(d.permalink)}` : 'https://www.reddit.com',
        snippet: String(d.selftext || '').replace(/\s+/g, ' ').trim().slice(0, 220),
      }));
  } catch {
    return [];
  }
}

export class AnalysisService {
  async analyze(input: AnalyzeJobInput) {
    let role = 'Unspecified';
    let companyName = 'Unspecified Company';
    let experienceRequired = 'Unspecified';
    let stipend = 'Unspecified';
    let requiredSkills: string[] = [];
    let rawDescription = '';
    let sourceUrl: string | null = null;
    let urlFetchNote: string | null = null;
    let officialWebsite: string | null = null;

    if (input.inputType === 'url') {
      sourceUrl = input.jdUrl;
      const parsed = new URL(input.jdUrl);
      officialWebsite = `${parsed.protocol}//${parsed.hostname}`;
      const result = await jdExtractionService.fetchAndExtractFromUrl(input.jdUrl);
      rawDescription = result.rawText;
      role = result.extracted.role;
      companyName = result.extracted.companyName;
      experienceRequired = result.extracted.experienceRequired;
      stipend = result.extracted.stipend;
      requiredSkills = result.extracted.requiredSkills;
      if (!result.fetchSucceeded) {
        urlFetchNote = 'Target URL could not be fully fetched; analysis based on URL domain.';
      }
    } else if (input.inputType === 'description') {
      rawDescription = input.jdDescription;
      const extracted = await jdExtractionService.extractFromText(input.jdDescription);
      role = extracted.role;
      companyName = extracted.companyName;
      experienceRequired = extracted.experienceRequired;
      stipend = extracted.stipend;
      requiredSkills = extracted.requiredSkills;

      // If pasted JD contains a link, fetch that page to enrich skills & company details
      const embeddedUrlMatch = input.jdDescription.match(/https?:\/\/[^\s)>\]"']+/i);
      if (embeddedUrlMatch) {
        try {
          const embeddedUrl = embeddedUrlMatch[0];
          sourceUrl = embeddedUrl;
          const parsed = new URL(embeddedUrl);
          officialWebsite = `${parsed.protocol}//${parsed.hostname}`;
          const linkResult = await jdExtractionService.fetchAndExtractFromUrl(embeddedUrl);
          if (linkResult.fetchSucceeded) {
            requiredSkills = deduplicateSkills([
              ...requiredSkills,
              ...linkResult.extracted.requiredSkills,
            ]);
            if (
              companyName === 'Unspecified Company' &&
              linkResult.extracted.companyName !== 'Unspecified Company'
            ) {
              companyName = linkResult.extracted.companyName;
            }
            if (
              (role === 'Unspecified' || role === 'Software Role') &&
              linkResult.extracted.role !== 'Unspecified'
            ) {
              role = linkResult.extracted.role;
            }
          }
        } catch {
          // Ignore invalid/unreachable embedded link and continue with pasted text
        }
      }
    } else {
      role = input.jobDetails.role.trim();
      companyName = input.jobDetails.companyName.trim();
      experienceRequired = input.jobDetails.experienceRequired.trim() || 'Unspecified';
      stipend = input.jobDetails.stipend.trim() || 'Unspecified';
      requiredSkills = deduplicateSkills(input.jobDetails.requiredSkills);
      rawDescription = `Role: ${role}\nCompany: ${companyName}\nExperience: ${experienceRequired}\nStipend: ${stipend}\nRequired Skills: ${requiredSkills.join(', ')}`;
    }

    // Dedup check: if exact same JD description was already analyzed, return cached analysis without re-running Groq
    const existingJob = await prisma.analyzedJob.findFirst({
      where: { description: rawDescription },
      orderBy: { createdAt: 'desc' },
      include: {
        company: true,
        analyses: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (existingJob && existingJob.analyses.length > 0) {
      try {
        await prisma.analyzedJob.update({
          where: { id: existingJob.id },
          data: { searchCount: { increment: 1 } },
        });
      } catch {
        // ignore if update is not mocked in unit tests
      }
      const prev = existingJob.analyses[0];
      const prevCompanyResearch = (prev.companyResearch ?? {}) as {
        verificationStatus?: string;
        redFlags?: string[];
      };
      const prevReviews = (prev.reviews ?? {}) as {
        overallSummary?: string;
      };

      const freshSkillAnalysis = skillMatchingService.compare(
        existingJob.requiredSkills,
        input.candidateSkills
      );
      const freshRecommendation = scoringService.evaluate({
        verificationStatus: prevCompanyResearch.verificationStatus ?? 'insufficient_data',
        redFlags: Array.isArray(prevCompanyResearch.redFlags) ? prevCompanyResearch.redFlags : [],
        reviewsOverallSummary: prevReviews.overallSummary ?? 'insufficient_data',
        skillAnalysis: freshSkillAnalysis,
        stipend: existingJob.stipend ?? 'Unspecified',
      });

      return {
        success: true,
        alreadyAnalyzed: true,
        message: 'We already analyzed this job before — showing updated skill match.',
        analysisId: prev.id,
        job: {
          role: existingJob.role,
          company: existingJob.company.name,
          experienceRequired: existingJob.experience ?? 'Unspecified',
          stipend: existingJob.stipend ?? 'Unspecified',
          requiredSkills: existingJob.requiredSkills,
        },
        companyResearch: prev.companyResearch,
        reviews: prev.reviews,
        skillAnalysis: freshSkillAnalysis,
        recommendation: freshRecommendation,
      };
    }

    const redditSnippets = await fetchRedditReviews(companyName);

    const aiSummary = await groqService.analyzeJobAndCompany({
      companyName,
      role,
      jdText: rawDescription,
      sourceUrl,
      redditSnippets,
    });

    const findings: string[] = [
      ...(urlFetchNote ? [urlFetchNote] : []),
      ...(aiSummary?.findings ?? []),
    ];
    const redFlags: string[] = aiSummary?.redFlags ?? [];

    const verificationStatus = officialWebsite
      ? 'partially_verified'
      : 'insufficient_data';

    const companyDescription =
      aiSummary?.companyDescription ||
      `Analysis generated from submitted ${input.inputType} details for ${companyName}.`;

    const reviewsOverallSummary =
      aiSummary?.reviewsOverallSummary &&
      aiSummary.reviewsOverallSummary !== 'insufficient_data'
        ? aiSummary.reviewsOverallSummary
        : redditSnippets.length > 0
        ? `Found ${redditSnippets.length} public Reddit discussion(s) mentioning ${companyName}.`
        : 'insufficient_data';

    const companyResearch = {
      description: companyDescription,
      officialWebsite,
      linkedin: null,
      verificationStatus,
      findings,
      redFlags,
      aiStatus: isGroqConfigured() ? (aiSummary ? 'completed' : 'failed') : 'not_configured',
    };

    const redditSources = redditSnippets.map((r) => ({
      url: r.url,
      sourceType: 'reddit_discussion',
      summary: `${r.subreddit}: ${r.title}`,
      retrievedAt: new Date().toISOString(),
      publishedAt: null,
    }));

    const reviews = {
      overallSummary: reviewsOverallSummary,
      interviewExperiences: [],
      employeeExperiences: [],
      sources: [
        ...(sourceUrl
          ? [
              {
                url: sourceUrl,
                sourceType: 'submitted_jd_url',
                summary: `Submitted job URL (${officialWebsite ?? sourceUrl})`,
                retrievedAt: new Date().toISOString(),
                publishedAt: null,
              },
            ]
          : []),
        ...redditSources,
      ],
    };

    const skillAnalysis = skillMatchingService.compare(requiredSkills, input.candidateSkills);

    const recommendation = scoringService.evaluate({
      verificationStatus,
      redFlags,
      reviewsOverallSummary,
      skillAnalysis,
      stipend,
    });

    const saved = await prisma.$transaction(async (tx) => {
      let company = await tx.company.findFirst({
        where: { name: { equals: companyName, mode: 'insensitive' } },
      });

      if (company) {
        company = await tx.company.update({
          where: { id: company.id },
          data: {
            website: officialWebsite ?? company.website,
            description: companyDescription,
            verificationStatus,
          },
        });
      } else {
        company = await tx.company.create({
          data: {
            name: companyName,
            website: officialWebsite,
            description: companyDescription,
            verificationStatus,
          },
        });
      }

      const job = await tx.analyzedJob.create({
        data: {
          companyId: company.id,
          role,
          description: rawDescription,
          experience: experienceRequired,
          stipend,
          requiredSkills,
          sourceUrl,
          inputType: input.inputType,
        },
      });

      if (sourceUrl) {
        await tx.researchSource.create({
          data: {
            companyId: company.id,
            jobId: job.id,
            sourceUrl,
            sourceType: 'submitted_jd_url',
            summary: `Submitted job URL`,
          },
        });
      }

      const analysis = await tx.jobAnalysis.create({
        data: {
          jobId: job.id,
          skillAnalysis: skillAnalysis as unknown as Prisma.InputJsonValue,
          companyResearch: companyResearch as unknown as Prisma.InputJsonValue,
          reviews: reviews as unknown as Prisma.InputJsonValue,
          recommendation: recommendation as unknown as Prisma.InputJsonValue,
        },
      });

      return { analysisId: analysis.id };
    });

    return {
      success: true,
      analysisId: saved.analysisId,
      job: {
        role,
        company: companyName,
        experienceRequired,
        stipend,
        requiredSkills,
      },
      companyResearch,
      reviews,
      skillAnalysis,
      recommendation,
    };
  }
}

export const analysisService = new AnalysisService();
