import dns from 'dns';
import net from 'net';
import axios from 'axios';
import { BadRequestError } from '../../utils/app-error';
import { deduplicateSkills } from '../../utils/normalize-skills';
import { ExtractedJobFields, groqService } from './groq.service';

const KNOWN_SKILLS = [
  'React',
  'TypeScript',
  'JavaScript',
  'Node.js',
  'Express',
  'PostgreSQL',
  'MongoDB',
  'MySQL',
  'Redis',
  'Tailwind CSS',
  'Next.js',
  'Python',
  'Java',
  'Docker',
  'AWS',
  'Git',
  'HTML',
  'CSS',
  'REST API',
  'GraphQL',
];

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  const normalized = ip.toLowerCase();
  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80')
  );
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new BadRequestError('Invalid jdUrl format');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new BadRequestError('Only http and https URLs are permitted');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0'
  ) {
    throw new BadRequestError('Local or internal URLs are not permitted');
  }

  if (net.isIP(host) && isPrivateIp(host)) {
    throw new BadRequestError('Private IP destinations are not permitted');
  }

  try {
    const { address } = await dns.promises.lookup(host);
    if (isPrivateIp(address)) {
      throw new BadRequestError('URL resolves to a private network address');
    }
  } catch (err) {
    if (err instanceof BadRequestError) throw err;
    throw new BadRequestError(`Could not resolve hostname '${host}'`);
  }

  return parsed;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function heuristicExtract(jdText: string): ExtractedJobFields {
  const lower = jdText.toLowerCase();
  const matchedSkills = KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));

  const roleMatch = jdText.match(/(?:role|position|hiring(?:\s+for)?|looking\s+for)\s*[:-]?\s*([A-Za-z0-9\s/&-]{3,60})/i);
  const companyMatch = jdText.match(/(?:company|at|organization)\s*[:-]?\s*([A-Za-z0-9\s.&-]{2,60})/i);
  const expMatch = jdText.match(/(\d+\s*[-–to]+\s*\d+\s*years?|fresher|0\s*[-–]\s*1\s*year)/i);
  const stipendMatch = jdText.match(/((?:₹|INR|USD|\$)\s?[\d,]+(?:\s*\/\s*(?:month|year|yr|mo|annum))?)/i);

  return {
    role: roleMatch?.[1]?.trim() || 'Software Role',
    companyName: companyMatch?.[1]?.trim() || 'Unspecified Company',
    experienceRequired: expMatch?.[1]?.trim() || 'Unspecified',
    stipend: stipendMatch?.[1]?.trim() || 'Unspecified',
    requiredSkills: deduplicateSkills(matchedSkills),
  };
}

export class JdExtractionService {
  async fetchAndExtractFromUrl(jdUrl: string): Promise<{
    rawText: string;
    extracted: ExtractedJobFields;
    fetchSucceeded: boolean;
  }> {
    const safeUrl = await assertSafePublicUrl(jdUrl);

    try {
      const response = await axios.get<string>(safeUrl.toString(), {
        timeout: 10000,
        maxRedirects: 3,
        maxContentLength: 2 * 1024 * 1024,
        responseType: 'text',
        headers: {
          'User-Agent': 'TrustHire-ResearchBot/1.0 (+https://github.com/Samonline1/TimeTable)',
          Accept: 'text/html,application/xhtml+xml,text/plain',
        },
      });

      const text = stripHtml(typeof response.data === 'string' ? response.data : String(response.data));
      if (!text || text.length < 30) {
        return {
          rawText: jdUrl,
          extracted: {
            role: 'Unspecified',
            companyName: safeUrl.hostname.replace(/^www\./, '').split('.')[0] || 'Unspecified Company',
            experienceRequired: 'Unspecified',
            stipend: 'Unspecified',
            requiredSkills: [],
          },
          fetchSucceeded: false,
        };
      }

      const extracted = await this.extractFromText(text);
      return { rawText: text, extracted, fetchSucceeded: true };
    } catch {
      return {
        rawText: jdUrl,
        extracted: {
          role: 'Unspecified',
          companyName: safeUrl.hostname.replace(/^www\./, '').split('.')[0] || 'Unspecified Company',
          experienceRequired: 'Unspecified',
          stipend: 'Unspecified',
          requiredSkills: [],
        },
        fetchSucceeded: false,
      };
    }
  }

  async extractFromText(jdText: string): Promise<ExtractedJobFields> {
    const aiResult = await groqService.extractJobDetails(jdText);
    if (aiResult && aiResult.role && aiResult.companyName) {
      return {
        role: aiResult.role.trim() || 'Unspecified',
        companyName: aiResult.companyName.trim() || 'Unspecified Company',
        experienceRequired: aiResult.experienceRequired?.trim() || 'Unspecified',
        stipend: aiResult.stipend?.trim() || 'Unspecified',
        requiredSkills: deduplicateSkills(Array.isArray(aiResult.requiredSkills) ? aiResult.requiredSkills : []),
      };
    }
    return heuristicExtract(jdText);
  }
}

export const jdExtractionService = new JdExtractionService();
