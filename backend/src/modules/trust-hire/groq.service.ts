import { env } from '../../config/env';
import { groqHttp, isGroqConfigured } from '../../config/groq';
import { logger } from '../../config/logger';

export interface ExtractedJobFields {
  role: string;
  companyName: string;
  experienceRequired: string;
  stipend: string;
  requiredSkills: string[];
}

export interface ResearchSummaryOutput {
  companyDescription: string;
  findings: string[];
  redFlags: string[];
  reviewsOverallSummary: string;
}

export class GroqService {
  private async chatJson<T>(systemPrompt: string, userPrompt: string): Promise<T | null> {
    if (!isGroqConfigured()) return null;

    try {
      const res = await groqHttp.post(
        '/chat/completions',
        {
          model: env.GROQ_MODEL,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${env.GROQ_API_KEY}`,
          },
        }
      );

      const content = res.data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string') return null;
      return JSON.parse(content) as T;
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Groq AI request failed; falling back to heuristic output');
      return null;
    }
  }

  async extractJobDetails(jdText: string): Promise<ExtractedJobFields | null> {
    const systemPrompt =
      'Extract job details from the provided job description text. Return valid JSON with keys: role (string), companyName (string), experienceRequired (string), stipend (string), requiredSkills (array of short skill strings). Use "Unspecified" when missing.';
    const clipped = jdText.slice(0, 8000);
    return this.chatJson<ExtractedJobFields>(systemPrompt, clipped);
  }

  async analyzeJobAndCompany(params: {
    companyName: string;
    role: string;
    jdText: string;
    sourceUrl?: string | null;
    redditSnippets?: Array<{ title: string; subreddit: string; url: string; snippet: string }>;
  }): Promise<ResearchSummaryOutput | null> {
    const systemPrompt =
      'You are a factual job & internship analyzer. Based ONLY on the provided job text, company name, role, URL domain, and optional Reddit search snippets, summarize the role/company context, identify red flags (e.g., pay-to-apply, vague responsibilities, unrealistic promises, missing company identity), and if Reddit snippets are provided, summarize overall public sentiment in reviewsOverallSummary (otherwise set reviewsOverallSummary to "No public Reddit discussions found."). Do NOT invent external reviews or ratings. Return JSON with keys: companyDescription (string), findings (string[]), redFlags (string[]), reviewsOverallSummary (string).';

    const userPrompt = JSON.stringify({
      companyName: params.companyName,
      role: params.role,
      sourceUrl: params.sourceUrl ?? null,
      jdText: params.jdText.slice(0, 6000),
      redditSnippets: params.redditSnippets ?? [],
    });

    return this.chatJson<ResearchSummaryOutput>(systemPrompt, userPrompt);
  }
}

export const groqService = new GroqService();
