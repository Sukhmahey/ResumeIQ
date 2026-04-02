import { UserProfile } from "@/types/profile";

export function buildAnalysisPrompt(
  profile: UserProfile,
  jobDescription: string,
): string {
  return `
You are an expert ATS resume analyzer and career coach.

Analyze the following resume against the job description and return a JSON object only — no explanation, no markdown, just raw JSON.

RESUME:
Name: ${profile.fullName}
Email: ${profile.email}
Location: ${profile.location}
Summary: ${profile.summary}

SKILLS:
${profile.skills.join(", ")}

WORK EXPERIENCE:
${profile.workExperience
  .map(
    (w) => `
  Company: ${w.company}
  Role: ${w.role}
  Duration: ${w.startDate} - ${w.current ? "Present" : w.endDate}
  Bullets:
  ${w.bullets.map((b) => `  - ${b}`).join("\n")}
`,
  )
  .join("\n")}

EDUCATION:
${profile.education
  .map(
    (e) => `
  ${e.degree} in ${e.field} — ${e.institution} (${e.graduationYear})
`,
  )
  .join("\n")}

PROJECTS:
${profile.projects
  .map(
    (p) => `
  ${p.name}: ${p.description}
  Tech: ${p.techStack.join(", ")}
`,
  )
  .join("\n")}

JOB DESCRIPTION:
${jobDescription}

Return this exact JSON shape:
{
  "overall_score": number (0-100),
  "keyword_match_score": number (0-100),
  "experience_relevance_score": number (0-100),
  "skills_gap": string[],
  "matched_keywords": string[],
  "missing_keywords": string[],
  "suggestions": string[],
  "ats_red_flags": string[],
  "tailored_summary": string,
  "priority_actions": string[]
}
`;
}
