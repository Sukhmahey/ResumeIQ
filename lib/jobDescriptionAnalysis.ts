import { z } from "zod";

export const jobDescriptionRequestSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(1, "Paste a job description to analyze.")
    .max(30_000, "Job descriptions must be 30,000 characters or fewer."),
});

export const jobDescriptionAnalysisSchema = z.object({
  companyName: z.string().trim().min(1).max(200),
  jobTitle: z.string().trim().min(1).max(160),
  seniority: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(1_500),
  requiredSkills: z.array(z.string().trim().min(1).max(160)).max(20),
  responsibilities: z.array(z.string().trim().min(1).max(240)).max(20),
  preferredQualifications: z
    .array(z.string().trim().min(1).max(200))
    .max(20),
  keywords: z.array(z.string().trim().min(1).max(100)).max(30),
});

export type JobDescriptionAnalysis = z.infer<
  typeof jobDescriptionAnalysisSchema
>;
