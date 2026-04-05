export type JobStatus = "saved" | "applied" | "interviewing" | "rejected" | "offer";

export interface ApplyOption {
  publisher: string;
  url: string;
  isDirect: boolean;
}

export interface UnifiedJob {
  id: string;
  title: string;
  company: string;
  companyLogo: string | null;
  location: string;
  isRemote: boolean;
  employmentType: string;
  postedAt: string;
  postedAgo: string;
  salary: string | null;
  description: string;
  qualifications: string[];
  responsibilities: string[];
  applyUrl: string;
  applyOptions: ApplyOption[];
  source: string;
}

export interface JobFilters {
  sector: string;
  location: string;
  datePosted: string;
  employmentType: string[];
  experienceLevel: string[];
  page: number;
}

export interface SavedJobRecord {
  id: string;
  userId: string;
  jobId: string;
  jobData: UnifiedJob;
  status: JobStatus;
  notes: string | null;
  savedAt: string;
  appliedAt: string | null;
}

export interface JobSearchResponse {
  jobs: UnifiedJob[];
  total: number;
  page: number;
}

export const SECTORS = [
  { label: "All Sectors", jsearchKeywords: "", adzunaCategory: "" },
  { label: "Technology & IT", jsearchKeywords: "software developer OR IT OR systems analyst", adzunaCategory: "it-jobs" },
  { label: "Engineering", jsearchKeywords: "engineer OR engineering OR technical", adzunaCategory: "engineering-jobs" },
  { label: "Warehouse & Logistics", jsearchKeywords: "warehouse OR forklift OR logistics OR shipping receiving", adzunaCategory: "logistics-warehouse-jobs" },
  { label: "Manufacturing & Production", jsearchKeywords: "production operative OR assembler OR machine operator OR manufacturing", adzunaCategory: "manufacturing-jobs" },
  { label: "Construction & Trades", jsearchKeywords: "carpenter OR electrician OR plumber OR construction labourer", adzunaCategory: "trade-construction-jobs" },
  { label: "Healthcare & Medical", jsearchKeywords: "personal support worker OR healthcare OR nursing OR medical", adzunaCategory: "healthcare-nursing-jobs" },
  { label: "Hospitality & Food Service", jsearchKeywords: "cook OR kitchen OR hotel OR hospitality OR food service", adzunaCategory: "hospitality-catering-jobs" },
  { label: "Retail & Sales", jsearchKeywords: "retail associate OR sales OR customer service", adzunaCategory: "retail-jobs" },
  { label: "Transport & Driving", jsearchKeywords: "truck driver OR delivery OR CDL OR transport", adzunaCategory: "logistics-warehouse-jobs" },
  { label: "Cleaning & Facilities", jsearchKeywords: "cleaner OR janitor OR facilities OR housekeeping", adzunaCategory: "other-general-jobs" },
  { label: "Administration & Office", jsearchKeywords: "administrative assistant OR receptionist OR office clerk", adzunaCategory: "admin-jobs" },
  { label: "Finance & Accounting", jsearchKeywords: "accountant OR bookkeeper OR finance OR payroll", adzunaCategory: "accounting-finance-jobs" },
  { label: "Education & Training", jsearchKeywords: "teacher OR instructor OR tutor OR educational assistant", adzunaCategory: "teaching-jobs" },
  { label: "Customer Service", jsearchKeywords: "customer service representative OR call centre OR support", adzunaCategory: "other-general-jobs" },
  { label: "Security", jsearchKeywords: "security guard OR loss prevention OR security officer", adzunaCategory: "other-general-jobs" },
  { label: "Agriculture & Farming", jsearchKeywords: "farm worker OR agricultural OR greenhouse OR crop", adzunaCategory: "other-general-jobs" },
] as const;

export const PRESET_LOCATIONS = [
  "Surrey, BC",
  "Vancouver, BC",
  "Burnaby, BC",
  "Richmond, BC",
  "Langley, BC",
  "Abbotsford, BC",
  "Victoria, BC",
  "Kelowna, BC",
  "Calgary, AB",
  "Edmonton, AB",
  "Toronto, ON",
  "Ottawa, ON",
  "Montreal, QC",
  "Winnipeg, MB",
  "Halifax, NS",
  "Anywhere in Canada",
] as const;

export const DATE_POSTED_OPTIONS = [
  { label: "Last 24 hours", jsearchValue: "today", adzunaMaxDays: 1 },
  { label: "Last 3 days", jsearchValue: "3days", adzunaMaxDays: 3 },
  { label: "Last 7 days", jsearchValue: "week", adzunaMaxDays: 7 },
  { label: "Last 30 days", jsearchValue: "month", adzunaMaxDays: 30 },
  { label: "Any time", jsearchValue: "all", adzunaMaxDays: 90 },
] as const;

export const EMPLOYMENT_TYPES = [
  { label: "Full Time", value: "FULLTIME" },
  { label: "Part Time", value: "PARTTIME" },
  { label: "Contract / Temporary", value: "CONTRACTOR" },
  { label: "Remote / Hybrid", value: "REMOTE" },
] as const;

export const EXPERIENCE_LEVELS = [
  { label: "No Experience", value: "no_experience" },
  { label: "0–1 Years", value: "0-1" },
  { label: "1–2 Years", value: "1-2" },
  { label: "2–5 Years", value: "2-5" },
  { label: "5+ Years", value: "5+" },
] as const;

export const JOB_STATUS_COLORS: Record<JobStatus, { bg: string; text: string }> = {
  saved: { bg: "bg-slate-100", text: "text-slate-600" },
  applied: { bg: "bg-blue-100", text: "text-blue-700" },
  interviewing: { bg: "bg-amber-100", text: "text-amber-700" },
  rejected: { bg: "bg-red-100", text: "text-red-700" },
  offer: { bg: "bg-green-100", text: "text-green-700" },
};
