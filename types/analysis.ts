import { WorkExperience, Education, Project, Certification } from "./profile";

export interface ScoreBreakdown {
  overall: number;
  keywordMatch: number;
  experienceRelevance: number;
  skillsAlignment: number;
  educationFit: number;
}

export interface KnockoutCheck {
  criterion: string;
  met: boolean;
  note: string;
}

export interface KeywordClassification {
  required: string[];
  preferred: string[];
  implicit: string[];
}

export interface GapAnalysisItem {
  keyword: string;
  status: "present" | "weak" | "acquirable" | "absent";
  section?: string;
  note?: string;
}

export interface BulletPatch {
  company: string;
  originalBullet: string;
  improvedBullet: string;
}

export interface ExperiencePatch {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface EducationPatch {
  institution: string;
  degree: string;
  field: string;
  graduationYear: string;
}

export interface ProjectPatch {
  name: string;
  description: string;
  techStack: string[];
  url?: string;
}

export interface CertificationPatch {
  name: string;
  issuer: string;
  year: string;
}

export interface SuggestionPatch {
  field:
    | "summary"
    | "skills"
    | "workBullet"
    | "workExperience"
    | "education"
    | "project"
    | "certification";
  value?: string;
  bulletPatch?: BulletPatch;
  experiencePatch?: ExperiencePatch;
  educationPatch?: EducationPatch;
  projectPatch?: ProjectPatch;
  certificationPatch?: CertificationPatch;
}

export interface Suggestion {
  id: string;
  type:
    | "add_keyword"
    | "improve_bullet"
    | "add_skill"
    | "rewrite_summary"
    | "add_experience"
    | "add_education"
    | "add_project"
    | "add_certification";
  priority: "high" | "medium" | "low";
  label: string;
  description: string;
  patch: SuggestionPatch;
  scoreImpact: number;
}

export interface ProposedResume {
  summary: string;
  skills: string[];
  workExperience: Omit<WorkExperience, "id">[];
  education: Omit<Education, "id">[];
  projects: Omit<Project, "id">[];
  certifications: Omit<Certification, "id">[];
}

export interface ScoreTargetItem {
  action: string;
  category:
    | "skill"
    | "experience"
    | "project"
    | "certification"
    | "education"
    | "summary"
    | "keyword";
  impact: number;
  achievable: boolean;
  patch?: SuggestionPatch;
}

export interface ScoreTarget {
  target: number;
  gap: number;
  items: ScoreTargetItem[];
}

export interface JDAnalysisResult {
  jobTitle: string;
  seniorityLevel: string;
  industry: string;
  keywords: {
    required: string[];
    preferred: string[];
    implicit: string[];
  };
  softSkills: string[];
  actionVerbs: string[];
  criticalCoverageSet: string[];
  knockoutCriteria: string[];
  cultureSignals: string[];
}

export interface AnalysisResult {
  scores: ScoreBreakdown;
  knockoutCriteria: KnockoutCheck[];
  keywordClassification: KeywordClassification;
  gapAnalysis: GapAnalysisItem[];
  matchedKeywords: string[];
  missingKeywords: string[];
  missingSkills: string[];
  atsRedFlags: string[];
  suggestions: Suggestion[];
  scoreTargets: ScoreTarget[];
  proposedResume: ProposedResume;
}
