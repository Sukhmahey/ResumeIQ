export interface WorkExperience {
  id?: string;
  company: string;
  role: string;
  city?: string;
  country?: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  bullets: string[];
}

export interface Education {
  id?: string;
  institution: string;
  degree: string;
  field: string;
  startDate?: string;
  endDate?: string;
  graduationYear: string;
  /** e.g. 3.8, 3.8/4.0, First Class Honours */
  gpa?: string;
  city?: string;
  country?: string;
}

export interface Project {
  id?: string;
  name: string;
  description?: string;
  bullets: string[];
  techStack: string[];
  url?: string;
}

export interface Certification {
  id?: string;
  name: string;
  issuer: string;
  year: string;
}

export interface ResumePersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  province: string;
  country: string;
  linkedin: string;
  github: string;
  portfolio: string;
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  province?: string;
  country?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  summary?: string;
  skills: string[];
  workExperience: WorkExperience[];
  education: Education[];
  projects: Project[];
  certifications: Certification[];
}
