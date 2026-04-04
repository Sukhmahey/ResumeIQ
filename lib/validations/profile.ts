import { z } from "zod";

export const workExperienceSchema = z.object({
  id: z.string().optional(),
  company: z.string().min(1, "Company name is required"),
  role: z.string().min(1, "Role is required"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
  current: z.boolean().default(false),
  bullets: z.array(z.string().min(1)).min(1, "Add at least one bullet point"),
});

export const educationSchema = z.object({
  id: z.string().optional(),
  institution: z.string().min(1, "Institution is required"),
  degree: z.string().min(1, "Degree is required"),
  field: z.string().min(1, "Field of study is required"),
  graduationYear: z.string().min(4, "Graduation year is required"),
});

export const projectSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Project name is required"),
  description: z.string().min(1, "Description is required"),
  techStack: z.array(z.string().min(1)).min(1, "Add at least one technology"),
  url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

export const certificationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Certification name is required"),
  issuer: z.string().min(1, "Issuer is required"),
  year: z.string().min(4, "Year is required"),
});

export const profileSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Must be a valid email"),
  phone: z.string().optional(),
  location: z.string().optional(),
  linkedin: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  github: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  summary: z.string().optional(),
  skills: z.array(z.string().min(1)).min(1, "Add at least one skill"),
  workExperience: z
    .array(workExperienceSchema)
    .min(1, "Add at least one work experience"),
  education: z
    .array(educationSchema)
    .min(1, "Add at least one education entry"),
  projects: z.array(projectSchema).optional().default([]),
  certifications: z.array(certificationSchema).optional().default([]),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
