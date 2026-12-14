const SKILL_ALIASES: Record<string, string> = {
  js: 'javascript',
  'java script': 'javascript',
  ts: 'typescript',
  reactjs: 'react',
  'react.js': 'react',
  nodejs: 'node.js',
  node: 'node.js',
  expressjs: 'express',
  'express.js': 'express',
  nextjs: 'next.js',
  next: 'next.js',
  postgres: 'postgresql',
  psql: 'postgresql',
  mongo: 'mongodb',
  tailwind: 'tailwindcss',
  'tailwind css': 'tailwindcss',
  py: 'python',
  'c++': 'cpp',
  'c#': 'csharp',
  k8s: 'kubernetes',
  aws: 'amazon web services',
};

export function normalizeSkillName(skill: string): string {
  const cleaned = skill.trim().toLowerCase().replace(/\s+/g, ' ');
  return SKILL_ALIASES[cleaned] ?? cleaned;
}

export function deduplicateSkills(skills: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of skills) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const norm = normalizeSkillName(trimmed);
    if (!seen.has(norm)) {
      seen.add(norm);
      result.push(trimmed);
    }
  }
  return result;
}
