import { z } from "zod";

const trimmed = z.string().trim();
const optionalTrimmed = z.string().trim().optional().or(z.literal(""));
const optionalUrl = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .optional()
  .or(z.literal(""));

const yearString = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Must be a 4-digit year");

const monthDate = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{4}-\d{2}$/.test(val), {
    message: "Use the date picker to select a month",
  });

export const workExperienceSchema = z.object({
  id: z.string().optional(),
  company: trimmed.min(1, "Company name is required"),
  role: trimmed.min(1, "Role is required"),
  city: optionalTrimmed,
  country: optionalTrimmed,
  startDate: monthDate,
  endDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "Use the date picker to select a month")
    .optional()
    .or(z.literal("")),
  current: z.boolean(),
  bullets: z
    .array(z.string().trim())
    .transform((arr) => arr.filter((s) => s.length > 0)),
});

const optionalMonthDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}$/, "Use the date picker to select a month")
  .optional()
  .or(z.literal(""));

export const educationSchema = z.object({
  id: z.string().optional(),
  institution: trimmed.min(1, "Institution is required"),
  degree: trimmed.min(1, "Degree is required"),
  field: trimmed.min(1, "Field of study is required"),
  startDate: optionalMonthDate,
  endDate: optionalMonthDate,
  graduationYear: yearString,
  gpa: optionalTrimmed,
  city: optionalTrimmed,
  country: optionalTrimmed,
});

export const projectSchema = z.object({
  id: z.string().optional(),
  name: trimmed.min(1, "Project name is required"),
  description: optionalTrimmed,
  bullets: z
    .array(z.string().trim())
    .transform((arr) => arr.filter((s) => s.length > 0)),
  techStack: z
    .array(z.string().trim())
    .transform((arr) => arr.filter((s) => s.length > 0)),
  url: optionalUrl,
});

export const certificationSchema = z.object({
  id: z.string().optional(),
  name: trimmed.min(1, "Certification name is required"),
  issuer: trimmed.min(1, "Issuer is required"),
  year: yearString,
});

export const profileSchema = z.object({
  fullName: trimmed.min(1, "Full name is required"),
  email: z.string().trim().email("Must be a valid email"),
  phone: optionalTrimmed,
  city: optionalTrimmed,
  province: optionalTrimmed,
  country: optionalTrimmed,
  linkedin: optionalUrl,
  github: optionalUrl,
  portfolio: optionalUrl,
  summary: optionalTrimmed,
  skills: z
    .array(z.string().trim())
    .transform((arr) => arr.filter((s) => s.length > 0)),
  workExperience: z.array(workExperienceSchema),
  education: z.array(educationSchema),
  projects: z.array(projectSchema),
  certifications: z.array(certificationSchema),
});

export type ProfileFormData = z.input<typeof profileSchema>;
