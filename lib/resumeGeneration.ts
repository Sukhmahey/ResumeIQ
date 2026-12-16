import { z } from "zod";
import { jobDescriptionAnalysisSchema } from "@/lib/jobDescriptionAnalysis";

export const workExperienceInputSchema = z.object({
  id: z.string().trim().min(1).max(160),
  company: z.string().trim().max(200).optional().default(""),
  role: z.string().trim().max(200).optional().default(""),
  startDate: z.string().trim().max(80).optional().default(""),
  endDate: z.string().trim().max(80).optional().default(""),
  current: z.boolean().optional().default(false),
  bullets: z.array(z.string().trim().max(600)).max(20).default([]),
});

export const resumeProfileInputSchema = z.object({
  summary: z.string().trim().max(3_000).optional().default(""),
  skills: z.array(z.string().trim().min(1).max(120)).max(80).default([]),
  workExperience: z.array(workExperienceInputSchema).max(20).default([]),
});

export const generationScopeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("all") }),
  z.object({ kind: z.literal("summary") }),
  z.object({ kind: z.literal("skills") }),
  z.object({ kind: z.literal("experience") }),
  z.object({
    kind: z.literal("bullet"),
    experienceId: z.string().trim().min(1).max(160),
    bulletIndex: z.number().int().nonnegative().max(19),
  }),
]);

export const resumeGenerationRequestSchema = z
  .object({
    jobDescription: z.string().trim().max(30_000).optional(),
    analysis: jobDescriptionAnalysisSchema.optional(),
    profile: resumeProfileInputSchema,
    scope: generationScopeSchema.optional().default({ kind: "all" }),
  })
  .refine((data) => Boolean(data.analysis), {
    message: "Analyze the job description before generating.",
  })
  .superRefine((data, ctx) => {
    const scope = data.scope;
    if (scope.kind !== "bullet") return;
    const experience = data.profile.workExperience.find(
      (item) => item.id === scope.experienceId,
    );
    if (!experience) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Work experience entry not found for bullet generation.",
        path: ["scope", "experienceId"],
      });
      return;
    }
    if (scope.bulletIndex >= experience.bullets.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Bullet index is out of range for the selected experience.",
        path: ["scope", "bulletIndex"],
      });
    }
  });

export const tailoredWorkExperienceSchema = z.object({
  id: z.string().trim().min(1).max(160),
  bullets: z.array(z.string().trim().min(1).max(600)).max(12),
});

export const tailoredResumeSchema = z.object({
  summary: z.string().trim().min(1).max(2_000),
  skills: z.array(z.string().trim().min(1).max(120)).max(40),
  workExperience: z.array(tailoredWorkExperienceSchema).max(20),
  missingKeywords: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
});

export const summaryGenerationResultSchema = z.object({
  summary: z.string().trim().min(1).max(2_000),
  missingKeywords: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
});

export const skillsGenerationResultSchema = z.object({
  skills: z.array(z.string().trim().min(1).max(120)).max(40),
  missingKeywords: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
});

export const bulletGenerationResultSchema = z.object({
  bullet: z.string().trim().min(1).max(600),
  missingKeywords: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
});

export const experienceGenerationResultSchema = z.object({
  workExperience: z.array(tailoredWorkExperienceSchema).max(20),
  missingKeywords: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .default([]),
});

export type WorkExperienceInput = z.infer<typeof workExperienceInputSchema>;
export type ResumeGenerationRequest = z.infer<
  typeof resumeGenerationRequestSchema
>;
export type GenerationScope = z.infer<typeof generationScopeSchema>;
export type TailoredWorkExperience = z.infer<
  typeof tailoredWorkExperienceSchema
>;
export type TailoredResumeDraft = z.infer<typeof tailoredResumeSchema>;
export type SummaryGenerationResult = z.infer<
  typeof summaryGenerationResultSchema
>;
export type SkillsGenerationResult = z.infer<
  typeof skillsGenerationResultSchema
>;
export type BulletGenerationResult = z.infer<
  typeof bulletGenerationResultSchema
>;
export type ExperienceGenerationResult = z.infer<
  typeof experienceGenerationResultSchema
>;

export type GenerationPatch =
  | {
      kind: "all";
      draft: TailoredResumeDraft;
    }
  | {
      kind: "summary";
      summary: string;
      missingKeywords: string[];
    }
  | {
      kind: "skills";
      skills: string[];
      missingKeywords: string[];
    }
  | {
      kind: "experience";
      workExperience: Array<{ id: string; bullets: string[] }>;
      missingKeywords: string[];
    }
  | {
      kind: "bullet";
      experienceId: string;
      bulletIndex: number;
      bullet: string;
      missingKeywords: string[];
    };

export interface AtsKeywordMatch {
  matched: string[];
  missing: string[];
  total: number;
  score: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function computeAtsKeywordMatch(
  draftText: string,
  targetKeywords: readonly string[],
): AtsKeywordMatch {
  const normalizedDraft = normalizeWhitespace(draftText).toLowerCase();
  const seen = new Set<string>();
  const uniqueKeywords: string[] = [];

  for (const rawKeyword of targetKeywords) {
    const cleaned = normalizeWhitespace(rawKeyword);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueKeywords.push(cleaned);
  }

  const matched: string[] = [];
  const missing: string[] = [];

  for (const keyword of uniqueKeywords) {
    const escaped = escapeRegExp(keyword.toLowerCase()).replace(/\s+/g, "\\s+");
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i");
    if (pattern.test(normalizedDraft)) {
      matched.push(keyword);
    } else {
      missing.push(keyword);
    }
  }

  const total = uniqueKeywords.length;
  const score = total > 0 ? Math.round((matched.length / total) * 100) : 0;

  return { matched, missing, total, score };
}

function keywordAppearsIn(text: string, keyword: string): boolean {
  return computeAtsKeywordMatch(text, [keyword]).matched.length > 0;
}

export function prioritizeSkills(
  skills: readonly string[],
  targetKeywords: readonly string[],
): { skills: string[]; missingKeywords: string[] } {
  const uniqueSkills: string[] = [];
  const seenSkills = new Set<string>();

  for (const raw of skills) {
    const cleaned = normalizeWhitespace(raw);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seenSkills.has(key)) continue;
    seenSkills.add(key);
    uniqueSkills.push(cleaned);
  }

  const ranked = uniqueSkills
    .map((skill, index) => {
      let score = 0;
      for (const keyword of targetKeywords) {
        if (
          keywordAppearsIn(skill, keyword) ||
          keywordAppearsIn(keyword, skill)
        ) {
          score += 1;
        }
      }
      return { skill, score, index };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index);

  const ordered = ranked.map((item) => item.skill);
  const coverage = computeAtsKeywordMatch(ordered.join("\n"), targetKeywords);

  return { skills: ordered, missingKeywords: coverage.missing };
}
