import type { ProposedResume } from "@/types/analysis";
import type { ResumePersonalInfo } from "@/types/profile";
import type { ApplicationFileNameContext } from "@/lib/applicationPdfFilename";
import type { PdfSectionOptions } from "@/lib/pdf";

const STORAGE_KEY = "resumeiq.applicationHistory.v1";
const MAX_ENTRIES = 200;

export const APPLICATION_HISTORY_EVENT = "resumeiq-application-history";

export type ApplicationDownloadKind = "resume" | "resume_with_cover";

export interface StoredApplicationSectionOptions {
  includeSkills: boolean;
  includeProjects: boolean;
  includeCertifications: boolean;
  excludedExperienceIndices: number[];
  isTechJob: boolean;
  fileNameContext?: ApplicationFileNameContext;
}

export interface ApplicationHistoryEntry {
  id: string;
  appliedAt: string;
  jobDescription: string;
  jobTitle?: string;
  company?: string;
  proposedResume: ProposedResume;
  profile: ResumePersonalInfo;
  sectionOptions: StoredApplicationSectionOptions;
  downloadKind: ApplicationDownloadKind;
  coverLetter?: string;
}

export type NewApplicationHistoryEntry = Omit<ApplicationHistoryEntry, "id"> & {
  id?: string;
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseStoredEntry(raw: unknown): ApplicationHistoryEntry | null {
  if (!isPlainObject(raw)) return null;
  const id = raw.id;
  const appliedAt = raw.appliedAt;
  const jobDescription = raw.jobDescription;
  const proposedResume = raw.proposedResume;
  const profile = raw.profile;
  const sectionOptions = raw.sectionOptions;
  const downloadKind = raw.downloadKind;
  if (
    typeof id !== "string" ||
    typeof appliedAt !== "string" ||
    typeof jobDescription !== "string" ||
    !isPlainObject(proposedResume) ||
    !isPlainObject(profile) ||
    !isPlainObject(sectionOptions) ||
    (downloadKind !== "resume" && downloadKind !== "resume_with_cover")
  ) {
    return null;
  }
  const coverLetter =
    typeof raw.coverLetter === "string" ? raw.coverLetter : undefined;
  return {
    id,
    appliedAt,
    jobDescription,
    jobTitle: typeof raw.jobTitle === "string" ? raw.jobTitle : undefined,
    company: typeof raw.company === "string" ? raw.company : undefined,
    proposedResume: proposedResume as unknown as ProposedResume,
    profile: profile as unknown as ResumePersonalInfo,
    sectionOptions: normalizeSectionOptions(sectionOptions),
    downloadKind,
    coverLetter,
  };
}

function normalizeSectionOptions(
  raw: Record<string, unknown>,
): StoredApplicationSectionOptions {
  const ex = raw.excludedExperienceIndices;
  const excludedExperienceIndices = Array.isArray(ex)
    ? ex.filter((n): n is number => typeof n === "number" && Number.isInteger(n))
    : [];
  const fc = raw.fileNameContext;
  let fileNameContext: ApplicationFileNameContext | undefined;
  if (isPlainObject(fc)) {
    fileNameContext = {
      company: typeof fc.company === "string" ? fc.company : undefined,
      jobTitle: typeof fc.jobTitle === "string" ? fc.jobTitle : undefined,
    };
  }
  return {
    includeSkills: raw.includeSkills !== false,
    includeProjects: raw.includeProjects !== false,
    includeCertifications: raw.includeCertifications !== false,
    excludedExperienceIndices,
    isTechJob: raw.isTechJob === true,
    fileNameContext,
  };
}

export function storedSectionOptionsToPdf(
  s: StoredApplicationSectionOptions,
): PdfSectionOptions {
  return {
    includeSkills: s.includeSkills,
    includeProjects: s.includeProjects,
    includeCertifications: s.includeCertifications,
    excludedExperiences: new Set(s.excludedExperienceIndices),
    isTechJob: s.isTechJob === true,
    fileNameContext: s.fileNameContext,
  };
}

export function pdfSectionOptionsToStored(
  options: PdfSectionOptions | undefined,
): StoredApplicationSectionOptions {
  const excluded = options?.excludedExperiences;
  const excludedExperienceIndices = excluded
    ? [...excluded].sort((a, b) => a - b)
    : [];
  return {
    includeSkills: options?.includeSkills !== false,
    includeProjects: options?.includeProjects !== false,
    includeCertifications: options?.includeCertifications !== false,
    excludedExperienceIndices,
    isTechJob: options?.isTechJob === true,
    fileNameContext: options?.fileNameContext,
  };
}

export function loadApplicationHistory(): ApplicationHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseStoredEntry)
      .filter((e): e is ApplicationHistoryEntry => e !== null);
  } catch {
    return [];
  }
}

function notifyHistoryChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(APPLICATION_HISTORY_EVENT));
}

export function recordApplicationDownload(entry: NewApplicationHistoryEntry): void {
  if (typeof window === "undefined") return;
  const id =
    entry.id ??
    (typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);
  const full: ApplicationHistoryEntry = { ...entry, id };
  const prev = loadApplicationHistory();
  const next = [full, ...prev].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    notifyHistoryChanged();
  } catch {
    // quota or private mode — ignore
  }
}

export type HistorySortOption =
  | "date_desc"
  | "date_asc"
  | "company_asc"
  | "company_desc";

export function filterAndSortHistory(
  entries: ApplicationHistoryEntry[],
  opts: {
    keyword: string;
    dateFrom: string;
    dateTo: string;
    sort: HistorySortOption;
  },
): ApplicationHistoryEntry[] {
  const kw = opts.keyword.trim().toLowerCase();
  let out = entries;

  if (kw) {
    out = out.filter((e) => {
      const hay = [
        e.jobDescription,
        e.jobTitle ?? "",
        e.company ?? "",
      ]
        .join("\n")
        .toLowerCase();
      return hay.includes(kw);
    });
  }

  if (opts.dateFrom) {
    const from = new Date(opts.dateFrom);
    from.setHours(0, 0, 0, 0);
    const fromMs = from.getTime();
    out = out.filter((e) => new Date(e.appliedAt).getTime() >= fromMs);
  }

  if (opts.dateTo) {
    const to = new Date(opts.dateTo);
    to.setHours(23, 59, 59, 999);
    const toMs = to.getTime();
    out = out.filter((e) => new Date(e.appliedAt).getTime() <= toMs);
  }

  const sorted = [...out];
  const companyKey = (e: ApplicationHistoryEntry) =>
    (e.company ?? "").toLowerCase() || (e.jobTitle ?? "").toLowerCase();

  switch (opts.sort) {
    case "date_asc":
      sorted.sort(
        (a, b) =>
          new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime(),
      );
      break;
    case "company_asc":
      sorted.sort((a, b) => companyKey(a).localeCompare(companyKey(b)));
      break;
    case "company_desc":
      sorted.sort((a, b) => companyKey(b).localeCompare(companyKey(a)));
      break;
    case "date_desc":
    default:
      sorted.sort(
        (a, b) =>
          new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
      );
  }

  return sorted;
}
