"use client";

import { useEffect, useRef, useState } from "react";
import {
  getSelectedProfileEntries,
  isMultiEntryProfileField,
  normalizeThemeBlockEntrySelections,
  type ThemeBlockEntrySelections,
} from "@/lib/themeEntries";
import type { JobDescriptionAnalysis } from "@/lib/jobDescriptionAnalysis";
import {
  computeAtsKeywordMatch,
  type GenerationPatch,
  type GenerationScope,
} from "@/lib/resumeGeneration";
import {
  coverLetterDownloadFilename,
  resumeDownloadFilename,
} from "@/lib/resumeDownloadName";

interface ProfileOption {
  key: string;
  label: string;
  type: "text" | "link" | "list";
}

interface ThemeBlock {
  id: string;
  name: string;
  kind: string;
  layout: "stack" | "columns";
  options: ProfileOption[];
}

interface Theme {
  id: string;
  name: string;
  accentColor: string;
  typography: string;
  blockIds: string[];
  blockEntryIds: ThemeBlockEntrySelections;
}

interface WorkExperience {
  id?: string;
  company?: string | null;
  role?: string | null;
  city?: string | null;
  country?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  current?: boolean;
  bullets?: string[] | null;
}

interface Education {
  institution?: string | null;
  degree?: string | null;
  field?: string | null;
  graduationYear?: string | null;
  gpa?: string | null;
  city?: string | null;
  country?: string | null;
}

interface Project {
  name?: string | null;
  description?: string | null;
  bullets?: string[] | null;
  techStack?: string[] | null;
  url?: string | null;
}

interface Certification {
  name?: string | null;
  issuer?: string | null;
  year?: string | null;
}

interface ProfileData {
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  linkedin?: string | null;
  github?: string | null;
  portfolio?: string | null;
  summary?: string | null;
  skills?: string[];
  workExperience?: WorkExperience[];
  education?: Education[];
  projects?: Project[];
  certifications?: Certification[];
}

interface ThemeBuilderResponse {
  profile: ProfileData | null;
  themeBlocks: ThemeBlock[];
  themes: Array<
    Omit<Theme, "blockIds" | "blockEntryIds"> & {
      blockIds: unknown;
      blockEntryIds?: unknown;
    }
  >;
}

interface ResumeItem {
  title: string;
  subtitle?: string;
  date?: string;
  details: string[];
  bullets: string[];
}

type GeneratingScopeKey = string;

function cloneProfile(profile: ProfileData): ProfileData {
  return structuredClone(profile);
}

function ensureWorkExperienceIds(profile: ProfileData): ProfileData {
  return {
    ...profile,
    workExperience: (profile.workExperience ?? []).map((job, index) => ({
      ...job,
      id: job.id ?? `entry:workExperience:${index}`,
      bullets: [...(job.bullets ?? [])],
    })),
    skills: [...(profile.skills ?? [])],
    education: (profile.education ?? []).map((item) => ({ ...item })),
    projects: (profile.projects ?? []).map((item) => ({
      ...item,
      bullets: [...(item.bullets ?? [])],
      techStack: [...(item.techStack ?? [])],
    })),
    certifications: (profile.certifications ?? []).map((item) => ({ ...item })),
  };
}

function scopeKey(scope: GenerationScope): GeneratingScopeKey {
  if (scope.kind === "bullet") {
    return `bullet:${scope.experienceId}:${scope.bulletIndex}`;
  }
  return scope.kind;
}

function getOptionItems(
  profile: ProfileData | null,
  option: ProfileOption,
  selectedIds?: readonly string[],
): ResumeItem[] {
  if (!profile) return [];

  const join = (...values: (string | null | undefined)[]) =>
    values.filter((value): value is string => Boolean(value?.trim())).join(" · ");

  switch (option.key) {
    case "fullName":
    case "email":
    case "phone":
    case "city":
    case "province":
    case "country":
    case "linkedin":
    case "github":
    case "portfolio":
    case "summary": {
      const value = profile[option.key];
      return value?.trim() ? [{ title: value, details: [], bullets: [] }] : [];
    }
    case "skills":
      return getSelectedProfileEntries(
        profile.skills,
        "skills",
        selectedIds,
      ).map((skill) => ({
        title: skill,
        details: [],
        bullets: [],
      }));
    case "workExperience":
      return getSelectedProfileEntries(
        profile.workExperience,
        "workExperience",
        selectedIds,
      )
        .map((job) => ({
          title: job.role ?? "",
          subtitle: job.company ?? undefined,
          date: join(job.startDate, job.current ? "Present" : job.endDate),
          details: [join(job.city, job.country)].filter(Boolean),
          bullets: (job.bullets ?? []).filter(Boolean),
        }))
        .filter(
          (item) =>
            item.title ||
            item.subtitle ||
            item.details.length ||
            item.bullets.length,
        );
    case "education":
      return getSelectedProfileEntries(
        profile.education,
        "education",
        selectedIds,
      )
        .map((education) => ({
          title: join(education.degree, education.field),
          subtitle: education.institution ?? undefined,
          date: education.graduationYear ?? undefined,
          details: [
            join(education.city, education.country),
            education.gpa ? `GPA ${education.gpa}` : "",
          ].filter(Boolean),
          bullets: [],
        }))
        .filter(
          (item) => item.title || item.subtitle || item.details.length,
        );
    case "projects":
      return getSelectedProfileEntries(
        profile.projects,
        "projects",
        selectedIds,
      )
        .map((project) => ({
          title: project.name ?? "",
          subtitle: project.description ?? undefined,
          details: [
            project.techStack?.filter(Boolean).join(", ") ?? "",
            project.url ?? "",
          ].filter(Boolean),
          bullets: (project.bullets ?? []).filter(Boolean),
        }))
        .filter(
          (item) =>
            item.title ||
            item.subtitle ||
            item.details.length ||
            item.bullets.length,
        );
    case "certifications":
      return getSelectedProfileEntries(
        profile.certifications,
        "certifications",
        selectedIds,
      )
        .map((certification) => ({
          title: certification.name ?? "",
          subtitle: certification.issuer ?? undefined,
          date: certification.year ?? undefined,
          details: [],
          bullets: [],
        }))
        .filter(
          (item) => item.title || item.subtitle || item.details.length,
        );
    default:
      return [];
  }
}

function formatFont(typography: string) {
  return typography === "Classic Serif"
    ? 'Georgia, "Times New Roman", serif'
    : 'Arial, Helvetica, sans-serif';
}

function EditableStringList({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-800">{label}</h3>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
        >
          Add item
        </button>
      </div>
      {items.length ? (
        <div className="space-y-2">
          {items.map((item, index) => (
            <div key={`${label}-${index}`} className="flex items-center gap-2">
              <input
                aria-label={`${label} item ${index + 1}`}
                value={item}
                onChange={(event) =>
                  onChange(
                    items.map((currentItem, currentIndex) =>
                      currentIndex === index
                        ? event.target.value
                        : currentItem,
                    ),
                  )
                }
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                aria-label={`Remove ${label.toLowerCase()} item ${index + 1}`}
                onClick={() =>
                  onChange(items.filter((_, itemIndex) => itemIndex !== index))
                }
                className="rounded-lg px-2 py-2 text-sm text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">None specified.</p>
      )}
    </section>
  );
}

function AiIconButton({
  busy,
  disabled,
  onClick,
  label,
}: {
  busy: boolean;
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      aria-label={busy ? `Generating ${label}` : `AI generate ${label}`}
      title={busy ? "Generating…" : `AI generate ${label}`}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? (
        <svg
          aria-hidden="true"
          className="h-4 w-4 animate-spin"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423L16.5 15.75l.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z"
          />
        </svg>
      )}
    </button>
  );
}

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
    >
      {children}
    </label>
  );
}

const inputClassName =
  "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
const textareaClassName =
  "w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

export default function ResumeGeneratorPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editableProfile, setEditableProfile] = useState<ProfileData | null>(
    null,
  );
  const [blocks, setBlocks] = useState<ThemeBlock[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [isCoverLetterOpen, setIsCoverLetterOpen] = useState(false);
  const [isWritingCoverLetter, setIsWritingCoverLetter] = useState(false);
  const [coverLetterError, setCoverLetterError] = useState("");
  const [isDownloadingCoverLetter, setIsDownloadingCoverLetter] =
    useState(false);
  const [coverLetterCopied, setCoverLetterCopied] = useState(false);
  const coverLetterWriteLock = useRef(false);
  const [analysis, setAnalysis] = useState<JobDescriptionAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [generatedModel, setGeneratedModel] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [generatingScope, setGeneratingScope] =
    useState<GeneratingScopeKey | null>(null);
  const [aiMissingKeywords, setAiMissingKeywords] = useState<string[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch("/api/theme-builder");
        if (response.status === 401) {
          window.location.assign("/login");
          return;
        }
        if (!response.ok) throw new Error("Unable to load your resume themes.");
        const data = (await response.json()) as ThemeBuilderResponse;
        const loadedBlocks = data.themeBlocks ?? [];
        const loadedThemes: Theme[] = (data.themes ?? []).map((theme) => ({
          ...theme,
          blockIds: Array.isArray(theme.blockIds)
            ? theme.blockIds.filter((id): id is string => typeof id === "string")
            : [],
          blockEntryIds: normalizeThemeBlockEntrySelections(
            theme.blockEntryIds,
          ),
        }));

        const normalizedProfile = data.profile
          ? ensureWorkExperienceIds(data.profile)
          : null;
        setEditableProfile(
          normalizedProfile ? cloneProfile(normalizedProfile) : null,
        );
        setBlocks(loadedBlocks);
        setThemes(loadedThemes);

        const firstTheme = loadedThemes[0];
        if (firstTheme) {
          setSelectedThemeId(firstTheme.id);
        }
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : "Unable to load your resume.",
        );
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  useEffect(() => {
    if (!isAnalysisModalOpen && !isPreviewOpen && !isCoverLetterOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isCoverLetterOpen) {
        setIsCoverLetterOpen(false);
        return;
      }
      if (isAnalysisModalOpen) setIsAnalysisModalOpen(false);
      if (isPreviewOpen) setIsPreviewOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnalysisModalOpen, isPreviewOpen, isCoverLetterOpen]);

  const selectedTheme = themes.find((theme) => theme.id === selectedThemeId);
  const themeBlocks = (selectedTheme?.blockIds ?? [])
    .map((id) => blocks.find((block) => block.id === id))
    .filter((block): block is ThemeBlock => Boolean(block));
  const previewBlocks = themeBlocks;
  const experienceBlock = previewBlocks.find((block) =>
    block.options.some((option) => option.key === "workExperience"),
  );
  const experienceSelectionIds = experienceBlock
    ? selectedTheme?.blockEntryIds[experienceBlock.id]?.workExperience
    : undefined;

  const workingProfile = editableProfile;
  const selectedWorkExperience = getSelectedProfileEntries(
    workingProfile?.workExperience,
    "workExperience",
    experienceSelectionIds,
  );
  const allWorkExperienceWithIds = (workingProfile?.workExperience ?? []).map(
    (job, index) => ({
      id: job.id ?? `entry:workExperience:${index}`,
      job,
    }),
  );

  const resumeHeadline = experienceBlock
    ? selectedWorkExperience.find((job) => job.current && job.role)?.role ??
      selectedWorkExperience.find((job) => job.role)?.role
    : undefined;

  const atsTargetKeywords = analysis
    ? [...analysis.requiredSkills, ...analysis.keywords]
    : [];
  const effectiveResumeText = workingProfile
    ? [
        workingProfile.summary ?? "",
        ...(workingProfile.skills ?? []),
        ...selectedWorkExperience.flatMap((job) => [
          job.role ?? "",
          job.company ?? "",
          ...(job.bullets ?? []),
        ]),
        ...(workingProfile.projects ?? []).flatMap((project) => [
          project.name ?? "",
          project.description ?? "",
          ...(project.techStack ?? []),
          ...(project.bullets ?? []),
        ]),
        ...(workingProfile.certifications ?? []).flatMap((cert) => [
          cert.name ?? "",
          cert.issuer ?? "",
        ]),
        ...(workingProfile.education ?? []).flatMap((edu) => [
          edu.degree ?? "",
          edu.field ?? "",
          edu.institution ?? "",
        ]),
      ].join(" ")
    : "";
  const atsMatch =
    atsTargetKeywords.length > 0
      ? computeAtsKeywordMatch(effectiveResumeText, atsTargetKeywords)
      : null;

  const isGenerating = generatingScope !== null;
  const canGenerate =
    Boolean(jobDescription.trim() || analysis) &&
    Boolean(workingProfile) &&
    !isAnalyzing &&
    !isWritingCoverLetter;
  const canWriteCoverLetter =
    Boolean(workingProfile) &&
    Boolean(jobDescription.trim() || analysis) &&
    !isAnalyzing &&
    !isGenerating &&
    !isWritingCoverLetter;

  const selectTheme = (themeId: string) => {
    setSelectedThemeId(themeId);
  };

  const updateHeaderField = (
    field: keyof Pick<
      ProfileData,
      | "fullName"
      | "email"
      | "phone"
      | "city"
      | "province"
      | "country"
      | "linkedin"
      | "github"
      | "portfolio"
      | "summary"
    >,
    value: string,
  ) => {
    setEditableProfile((current) =>
      current ? { ...current, [field]: value } : current,
    );
  };

  const updateWorkExperience = (
    experienceId: string,
    updater: (job: WorkExperience) => WorkExperience,
  ) => {
    setEditableProfile((current) => {
      if (!current) return current;
      return {
        ...current,
        workExperience: (current.workExperience ?? []).map((job, index) => {
          const id = job.id ?? `entry:workExperience:${index}`;
          return id === experienceId ? updater(job) : job;
        }),
      };
    });
  };

  const requestAnalysis = async (
    description: string,
  ): Promise<JobDescriptionAnalysis> => {
    const response = await fetch("/api/resume-generator/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobDescription: description }),
    });
    const data = (await response.json()) as {
      analysis?: JobDescriptionAnalysis;
      error?: string;
    };
    if (!response.ok) {
      throw new Error(data.error || "Unable to analyze the job description.");
    }
    if (!data.analysis) {
      throw new Error("The analysis response was empty.");
    }
    return data.analysis;
  };

  const analyzeJobDescription = async () => {
    const description = jobDescription.trim();
    if (!description || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysis(null);
    try {
      setAnalysis(await requestAnalysis(description));
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "Unable to analyze the job description.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applyGenerationPatch = (patch: GenerationPatch) => {
    setEditableProfile((current) => {
      if (!current) return current;

      if (patch.kind === "all") {
        const bulletsById = new Map(
          patch.draft.workExperience.map((item) => [item.id, item.bullets]),
        );
        return {
          ...current,
          summary: patch.draft.summary,
          skills: patch.draft.skills,
          workExperience: (current.workExperience ?? []).map((job, index) => {
            const id = job.id ?? `entry:workExperience:${index}`;
            const bullets = bulletsById.get(id);
            return bullets ? { ...job, bullets } : job;
          }),
        };
      }

      if (patch.kind === "summary") {
        return { ...current, summary: patch.summary };
      }

      if (patch.kind === "skills") {
        return { ...current, skills: patch.skills };
      }

      if (patch.kind === "experience") {
        const bulletsById = new Map(
          patch.workExperience.map((item) => [item.id, item.bullets]),
        );
        return {
          ...current,
          workExperience: (current.workExperience ?? []).map((job, index) => {
            const id = job.id ?? `entry:workExperience:${index}`;
            const bullets = bulletsById.get(id);
            return bullets ? { ...job, bullets } : job;
          }),
        };
      }

      return {
        ...current,
        workExperience: (current.workExperience ?? []).map((job, index) => {
          const id = job.id ?? `entry:workExperience:${index}`;
          if (id !== patch.experienceId) return job;
          const bullets = [...(job.bullets ?? [])];
          if (patch.bulletIndex >= bullets.length) return job;
          bullets[patch.bulletIndex] = patch.bullet;
          return { ...job, bullets };
        }),
      };
    });

    const gaps =
      patch.kind === "all"
        ? patch.draft.missingKeywords
        : patch.missingKeywords;
    setAiMissingKeywords(gaps);
  };

  const generateScoped = async (scope: GenerationScope) => {
    const description = jobDescription.trim();
    if (
      (!description && !analysis) ||
      !workingProfile ||
      isGenerating ||
      isAnalyzing ||
      isWritingCoverLetter
    ) {
      return;
    }

    const key = scopeKey(scope);
    setGeneratingScope(key);
    setGenerationError("");
    try {
      let activeAnalysis = analysis;
      if (!activeAnalysis) {
        activeAnalysis = await requestAnalysis(description);
        setAnalysis(activeAnalysis);
      }

      const workExperiencePayload = allWorkExperienceWithIds.map(
        ({ id, job }) => ({
          id,
          company: job.company ?? "",
          role: job.role ?? "",
          startDate: job.startDate ?? "",
          endDate: job.endDate ?? "",
          current: Boolean(job.current),
          bullets: (job.bullets ?? []).map((bullet) => bullet.trim()),
        }),
      );

      const response = await fetch("/api/resume-generator/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis: activeAnalysis,
          scope,
          profile: {
            summary: workingProfile.summary ?? "",
            skills: (workingProfile.skills ?? [])
              .map((skill) => skill.trim())
              .filter(Boolean),
            workExperience: workExperiencePayload,
          },
        }),
      });
      const data = (await response.json()) as {
        patch?: GenerationPatch;
        draft?: {
          summary: string;
          skills: string[];
          workExperience: Array<{ id: string; bullets: string[] }>;
          missingKeywords: string[];
        };
        modelUsed?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate content.");
      }

      const patch: GenerationPatch | undefined =
        data.patch ??
        (data.draft
          ? { kind: "all", draft: data.draft }
          : undefined);
      if (!patch) {
        throw new Error("The generation response was empty.");
      }

      applyGenerationPatch(patch);
      setGeneratedModel(data.modelUsed ?? "local");
    } catch (error) {
      setGenerationError(
        error instanceof Error
          ? error.message
          : "Unable to generate tailored content.",
      );
    } finally {
      setGeneratingScope(null);
    }
  };

  const downloadPdf = async () => {
    if (!workingProfile || isDownloading) return;
    if (!previewBlocks.length) {
      setDownloadError(
        "Select a theme with blocks. The PDF includes only what the preview shows.",
      );
      return;
    }

    const optionKeys = new Set(
      previewBlocks.flatMap((block) => block.options.map((option) => option.key)),
    );
    const selectedEntries = <T,>(
      field: "skills" | "workExperience" | "education" | "projects" | "certifications",
      entries: readonly T[] | undefined,
    ): T[] => {
      if (!optionKeys.has(field)) return [];
      const idLists = previewBlocks
        .filter((block) => block.options.some((option) => option.key === field))
        .map((block) => selectedTheme?.blockEntryIds[block.id]?.[field]);
      if (idLists.some((ids) => !ids)) {
        return getSelectedProfileEntries(entries, field);
      }
      return getSelectedProfileEntries(
        entries,
        field,
        idLists.flatMap((ids) => ids ?? []),
      );
    };
    const includedText = (
      key:
        | "fullName"
        | "email"
        | "phone"
        | "city"
        | "province"
        | "country"
        | "linkedin"
        | "github"
        | "portfolio"
        | "summary",
    ) => (optionKeys.has(key) ? (workingProfile[key] ?? "") : "");
    const previewShowsHeadline = previewBlocks.some(
      (block) => block.kind === "header",
    );

    setIsDownloading(true);
    setDownloadError("");
    try {
      const named = (value?: string | null) => {
        const trimmed = value?.trim() ?? "";
        return trimmed && trimmed.toLowerCase() !== "not specified" ? trimmed : "";
      };
      let company = named(analysis?.companyName);
      let role = named(analysis?.jobTitle);
      if (!company || !role) {
        const description = jobDescription.trim();
        if (!description) {
          throw new Error(
            "Paste a job description so the file can be named from the company and role.",
          );
        }
        const nextAnalysis = await requestAnalysis(description);
        setAnalysis(nextAnalysis);
        company = named(nextAnalysis.companyName) || company;
        role = named(nextAnalysis.jobTitle) || role;
      }
      const filename = resumeDownloadFilename(company, role);

      const response = await fetch("/api/resume-generator/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: includedText("fullName"),
          email: includedText("email"),
          phone: includedText("phone"),
          city: includedText("city"),
          province: includedText("province"),
          country: includedText("country"),
          linkedin: includedText("linkedin"),
          github: includedText("github"),
          portfolio: includedText("portfolio"),
          summary: includedText("summary"),
          headline: previewShowsHeadline ? (resumeHeadline ?? "") : "",
          skills: selectedEntries("skills", workingProfile.skills),
          workExperience: selectedEntries(
            "workExperience",
            workingProfile.workExperience,
          ),
          education: selectedEntries("education", workingProfile.education),
          projects: selectedEntries("projects", workingProfile.projects),
          certifications: selectedEntries(
            "certifications",
            workingProfile.certifications,
          ),
          filename,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Unable to build the resume PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "Unable to build the resume PDF.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const openCoverLetter = () => {
    if (coverLetter !== null) {
      setCoverLetterError("");
      setIsCoverLetterOpen(true);
      return;
    }
    void generateCoverLetter();
  };

  const generateCoverLetter = async () => {
    if (
      coverLetterWriteLock.current ||
      !workingProfile ||
      isWritingCoverLetter ||
      isAnalyzing ||
      isGenerating
    ) {
      return;
    }
    const description = jobDescription.trim();
    if (!analysis && !description) return;

    coverLetterWriteLock.current = true;
    setIsWritingCoverLetter(true);
    setCoverLetterError("");
    setCoverLetterCopied(false);
    setIsCoverLetterOpen(true);
    try {
      let activeAnalysis = analysis;
      if (!activeAnalysis) {
        activeAnalysis = await requestAnalysis(description);
        setAnalysis(activeAnalysis);
      }

      const response = await fetch("/api/resume-generator/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          analysis: activeAnalysis,
          profile: {
            fullName: workingProfile.fullName ?? "",
            skills: (workingProfile.skills ?? [])
              .map((skill) => skill.trim())
              .filter(Boolean),
            workExperience: allWorkExperienceWithIds.map(({ id, job }) => ({
              id,
              company: job.company ?? "",
              role: job.role ?? "",
              startDate: job.startDate ?? "",
              endDate: job.endDate ?? "",
              current: Boolean(job.current),
              bullets: (job.bullets ?? [])
                .map((bullet) => bullet.trim())
                .filter(Boolean),
            })),
          },
        }),
      });
      const data = (await response.json()) as {
        letter?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Unable to write the cover letter.");
      }
      if (!data.letter?.trim()) {
        throw new Error("The cover letter response was empty.");
      }
      setCoverLetter(data.letter.trim());
    } catch (error) {
      setCoverLetterError(
        error instanceof Error
          ? error.message
          : "Unable to write the cover letter.",
      );
    } finally {
      coverLetterWriteLock.current = false;
      setIsWritingCoverLetter(false);
    }
  };

  const copyCoverLetter = async () => {
    if (!coverLetter?.trim()) return;
    try {
      await navigator.clipboard.writeText(coverLetter);
      setCoverLetterCopied(true);
      window.setTimeout(() => setCoverLetterCopied(false), 2_000);
    } catch {
      setCoverLetterError("Unable to copy the cover letter.");
    }
  };

  const downloadCoverLetterPdf = async () => {
    const letter = coverLetter?.trim() ?? "";
    if (!letter || isDownloadingCoverLetter) return;

    setIsDownloadingCoverLetter(true);
    setCoverLetterError("");
    try {
      const filename = coverLetterDownloadFilename(
        analysis?.companyName ?? "",
        analysis?.jobTitle ?? "",
      );
      const response = await fetch("/api/resume-generator/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "cover-letter",
          letter,
          filename,
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Unable to build the cover letter PDF.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setCoverLetterError(
        error instanceof Error
          ? error.message
          : "Unable to build the cover letter PDF.",
      );
    } finally {
      setIsDownloadingCoverLetter(false);
    }
  };

  const updateAnalysisField = <K extends keyof JobDescriptionAnalysis,>(
    field: K,
    value: JobDescriptionAnalysis[K],
  ) => {
    setAnalysis((current) =>
      current ? { ...current, [field]: value } : current,
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-sm text-slate-400">
        Loading your resume…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        {loadError} Please refresh the page to try again.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4">
        <p className="mb-1 text-sm font-medium text-indigo-600">Your resume</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Resume Generator
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Job description on the left. Editable resume fields on the right.
        </p>
      </div>

      <div
        className="grid items-start gap-4"
        style={{ gridTemplateColumns: "minmax(280px, 0.85fr) minmax(0, 1.15fr)" }}
      >
        {/* Left column */}
        <div className="min-w-0 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label
              htmlFor="job-description"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Job description
            </label>
            <textarea
              id="job-description"
              rows={12}
              maxLength={30_000}
              disabled={isAnalyzing || isGenerating || isWritingCoverLetter}
              value={jobDescription}
              onChange={(event) => {
                setJobDescription(event.target.value);
                setAnalysis(null);
                setAnalysisError("");
                setGenerationError("");
                setIsAnalysisModalOpen(false);
                setCoverLetter(null);
                setCoverLetterError("");
                setCoverLetterCopied(false);
                setIsCoverLetterOpen(false);
              }}
              placeholder="Paste the job description here..."
              className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void analyzeJobDescription()}
                disabled={
                  !jobDescription.trim() ||
                  isAnalyzing ||
                  isGenerating ||
                  isWritingCoverLetter
                }
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isAnalyzing ? "Analyzing…" : "Analyze"}
              </button>
              {analysis && (
                <button
                  type="button"
                  onClick={() => setIsAnalysisModalOpen(true)}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                >
                  View analysis
                </button>
              )}
            </div>
            {analysisError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {analysisError}
              </p>
            )}
            {generationError && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {generationError}
              </p>
            )}
          </section>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label
              htmlFor="resume-theme"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Resume theme
            </label>
            {themes.length ? (
              <select
                id="resume-theme"
                value={selectedThemeId}
                onChange={(event) => selectTheme(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                {themes.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                Create a theme in Theme Builder to get started.
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500">
              Theme controls preview layout. Resume fields on the right are
              always editable and prefilled from your profile.
            </p>
          </div>

          {atsMatch && atsMatch.total > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  ATS keyword coverage
                </p>
                <span className="text-sm font-bold text-slate-900">
                  {atsMatch.score}% ({atsMatch.matched.length}/{atsMatch.total})
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${atsMatch.score}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right column — editable resume fields */}
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Resume fields
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Prefilled from your profile for the selected theme. Edits stay
                in this generator.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isCoverLetterOpen}
                onClick={openCoverLetter}
                disabled={
                  coverLetter === null
                    ? !canWriteCoverLetter
                    : isWritingCoverLetter
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isWritingCoverLetter ? "Writing…" : "Cover letter"}
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={isPreviewOpen}
                onClick={() => setIsPreviewOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Preview
              </button>
            </div>
          </div>

          {!workingProfile ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              No profile found. Add your details in Profile first.
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold text-slate-900">
                  Contact
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["fullName", "Full name"],
                      ["email", "Email"],
                      ["phone", "Phone"],
                      ["city", "City"],
                      ["province", "Province / State"],
                      ["country", "Country"],
                      ["linkedin", "LinkedIn"],
                      ["github", "GitHub"],
                      ["portfolio", "Portfolio"],
                    ] as const
                  ).map(([field, label]) => (
                    <div
                      key={field}
                      className={
                        field === "fullName" || field === "portfolio"
                          ? "sm:col-span-2"
                          : ""
                      }
                    >
                      <FieldLabel htmlFor={`edit-${field}`}>{label}</FieldLabel>
                      <input
                        id={`edit-${field}`}
                        value={workingProfile[field] ?? ""}
                        onChange={(event) =>
                          updateHeaderField(field, event.target.value)
                        }
                        className={inputClassName}
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Professional summary
                  </h3>
                  <AiIconButton
                    label="professional summary"
                    busy={generatingScope === "summary"}
                    disabled={!canGenerate || isGenerating}
                    onClick={() => void generateScoped({ kind: "summary" })}
                  />
                </div>
                <textarea
                  id="edit-summary"
                  rows={5}
                  value={workingProfile.summary ?? ""}
                  onChange={(event) =>
                    updateHeaderField("summary", event.target.value)
                  }
                  className={textareaClassName}
                />
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Skills
                  </h3>
                  <AiIconButton
                    label="skills"
                    busy={generatingScope === "skills"}
                    disabled={!canGenerate || isGenerating}
                    onClick={() => void generateScoped({ kind: "skills" })}
                  />
                </div>
                <EditableStringList
                  label="Skill keywords"
                  items={workingProfile.skills ?? []}
                  onChange={(skills) =>
                    setEditableProfile((current) =>
                      current ? { ...current, skills } : current,
                    )
                  }
                />
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Experience
                  </h3>
                  <AiIconButton
                    label="experience"
                    busy={generatingScope === "experience"}
                    disabled={!canGenerate || isGenerating}
                    onClick={() => void generateScoped({ kind: "experience" })}
                  />
                </div>
                  <div className="space-y-5">
                    {(workingProfile.workExperience ?? []).map(
                      (job, jobIndex) => {
                        const experienceId =
                          job.id ?? `entry:workExperience:${jobIndex}`;
                        const bullets = job.bullets ?? [];
                        return (
                          <div
                            key={experienceId}
                            className="rounded-xl border border-slate-100 bg-slate-50/80 p-4"
                          >
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <FieldLabel htmlFor={`role-${experienceId}`}>
                                  Role
                                </FieldLabel>
                                <input
                                  id={`role-${experienceId}`}
                                  value={job.role ?? ""}
                                  onChange={(event) =>
                                    updateWorkExperience(
                                      experienceId,
                                      (current) => ({
                                        ...current,
                                        role: event.target.value,
                                      }),
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>
                              <div>
                                <FieldLabel
                                  htmlFor={`company-${experienceId}`}
                                >
                                  Company
                                </FieldLabel>
                                <input
                                  id={`company-${experienceId}`}
                                  value={job.company ?? ""}
                                  onChange={(event) =>
                                    updateWorkExperience(
                                      experienceId,
                                      (current) => ({
                                        ...current,
                                        company: event.target.value,
                                      }),
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>
                              <div>
                                <FieldLabel htmlFor={`start-${experienceId}`}>
                                  Start date
                                </FieldLabel>
                                <input
                                  id={`start-${experienceId}`}
                                  value={job.startDate ?? ""}
                                  onChange={(event) =>
                                    updateWorkExperience(
                                      experienceId,
                                      (current) => ({
                                        ...current,
                                        startDate: event.target.value,
                                      }),
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>
                              <div>
                                <FieldLabel htmlFor={`end-${experienceId}`}>
                                  End date
                                </FieldLabel>
                                <input
                                  id={`end-${experienceId}`}
                                  value={job.endDate ?? ""}
                                  disabled={Boolean(job.current)}
                                  onChange={(event) =>
                                    updateWorkExperience(
                                      experienceId,
                                      (current) => ({
                                        ...current,
                                        endDate: event.target.value,
                                      }),
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>
                            </div>
                            <label className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-600">
                              <input
                                type="checkbox"
                                checked={Boolean(job.current)}
                                onChange={(event) =>
                                  updateWorkExperience(
                                    experienceId,
                                    (current) => ({
                                      ...current,
                                      current: event.target.checked,
                                    }),
                                  )
                                }
                                className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                              />
                              Currently work here
                            </label>

                            <div className="mt-4">
                              <div className="mb-2 flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  Bullets
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateWorkExperience(
                                      experienceId,
                                      (current) => ({
                                        ...current,
                                        bullets: [
                                          ...(current.bullets ?? []),
                                          "",
                                        ],
                                      }),
                                    )
                                  }
                                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                                >
                                  Add bullet
                                </button>
                              </div>
                              <div className="space-y-2">
                                {bullets.map((bullet, bulletIndex) => (
                                  <div
                                    key={`${experienceId}-bullet-${bulletIndex}`}
                                    className="flex items-start gap-2"
                                  >
                                    <textarea
                                      aria-label={`${job.role || "Experience"} bullet ${bulletIndex + 1}`}
                                      rows={2}
                                      value={bullet}
                                      onChange={(event) =>
                                        updateWorkExperience(
                                          experienceId,
                                          (current) => ({
                                            ...current,
                                            bullets: (
                                              current.bullets ?? []
                                            ).map((item, itemIndex) =>
                                              itemIndex === bulletIndex
                                                ? event.target.value
                                                : item,
                                            ),
                                          }),
                                        )
                                      }
                                      className={`min-w-0 flex-1 ${textareaClassName}`}
                                    />
                                    <button
                                      type="button"
                                      aria-label={`Remove bullet ${bulletIndex + 1}`}
                                      onClick={() =>
                                        updateWorkExperience(
                                          experienceId,
                                          (current) => ({
                                            ...current,
                                            bullets: (
                                              current.bullets ?? []
                                            ).filter(
                                              (_, itemIndex) =>
                                                itemIndex !== bulletIndex,
                                            ),
                                          }),
                                        )
                                      }
                                      className="rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-red-50 hover:text-red-600"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ))}
                                {bullets.length === 0 && (
                                  <p className="text-sm text-slate-500">
                                    No bullets yet.
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      },
                    )}
                    {(workingProfile.workExperience ?? []).length === 0 && (
                      <p className="text-sm text-slate-500">
                        No work experience on your profile.
                      </p>
                    )}
                  </div>
                </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-4 text-sm font-semibold text-slate-900">
                    Education
                  </h3>
                  <div className="space-y-4">
                    {(workingProfile.education ?? []).map((edu, index) => (
                      <div
                        key={`edu-${index}`}
                        className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-2"
                      >
                        {(
                          [
                            ["institution", "Institution"],
                            ["degree", "Degree"],
                            ["field", "Field"],
                            ["graduationYear", "Graduation year"],
                            ["gpa", "GPA"],
                            ["city", "City"],
                            ["country", "Country"],
                          ] as const
                        ).map(([field, label]) => (
                          <div key={field}>
                            <FieldLabel htmlFor={`edu-${index}-${field}`}>
                              {label}
                            </FieldLabel>
                            <input
                              id={`edu-${index}-${field}`}
                              value={edu[field] ?? ""}
                              onChange={(event) =>
                                setEditableProfile((current) => {
                                  if (!current) return current;
                                  const education = [
                                    ...(current.education ?? []),
                                  ];
                                  education[index] = {
                                    ...education[index],
                                    [field]: event.target.value,
                                  };
                                  return { ...current, education };
                                })
                              }
                              className={inputClassName}
                            />
                          </div>
                        ))}
                      </div>
                    ))}
                    {(workingProfile.education ?? []).length === 0 && (
                      <p className="text-sm text-slate-500">
                        No education entries.
                      </p>
                    )}
                  </div>
                </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-4 text-sm font-semibold text-slate-900">
                    Projects
                  </h3>
                  <div className="space-y-4">
                    {(workingProfile.projects ?? []).map((project, index) => (
                      <div
                        key={`project-${index}`}
                        className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <FieldLabel htmlFor={`project-name-${index}`}>
                              Name
                            </FieldLabel>
                            <input
                              id={`project-name-${index}`}
                              value={project.name ?? ""}
                              onChange={(event) =>
                                setEditableProfile((current) => {
                                  if (!current) return current;
                                  const projects = [
                                    ...(current.projects ?? []),
                                  ];
                                  projects[index] = {
                                    ...projects[index],
                                    name: event.target.value,
                                  };
                                  return { ...current, projects };
                                })
                              }
                              className={inputClassName}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <FieldLabel htmlFor={`project-desc-${index}`}>
                              Description
                            </FieldLabel>
                            <textarea
                              id={`project-desc-${index}`}
                              rows={2}
                              value={project.description ?? ""}
                              onChange={(event) =>
                                setEditableProfile((current) => {
                                  if (!current) return current;
                                  const projects = [
                                    ...(current.projects ?? []),
                                  ];
                                  projects[index] = {
                                    ...projects[index],
                                    description: event.target.value,
                                  };
                                  return { ...current, projects };
                                })
                              }
                              className={textareaClassName}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <FieldLabel htmlFor={`project-url-${index}`}>
                              URL
                            </FieldLabel>
                            <input
                              id={`project-url-${index}`}
                              value={project.url ?? ""}
                              onChange={(event) =>
                                setEditableProfile((current) => {
                                  if (!current) return current;
                                  const projects = [
                                    ...(current.projects ?? []),
                                  ];
                                  projects[index] = {
                                    ...projects[index],
                                    url: event.target.value,
                                  };
                                  return { ...current, projects };
                                })
                              }
                              className={inputClassName}
                            />
                          </div>
                        </div>
                        <EditableStringList
                          label="Tech stack"
                          items={project.techStack ?? []}
                          onChange={(techStack) =>
                            setEditableProfile((current) => {
                              if (!current) return current;
                              const projects = [...(current.projects ?? [])];
                              projects[index] = {
                                ...projects[index],
                                techStack,
                              };
                              return { ...current, projects };
                            })
                          }
                        />
                        <EditableStringList
                          label="Bullets"
                          items={project.bullets ?? []}
                          onChange={(bullets) =>
                            setEditableProfile((current) => {
                              if (!current) return current;
                              const projects = [...(current.projects ?? [])];
                              projects[index] = {
                                ...projects[index],
                                bullets,
                              };
                              return { ...current, projects };
                            })
                          }
                        />
                      </div>
                    ))}
                    {(workingProfile.projects ?? []).length === 0 && (
                      <p className="text-sm text-slate-500">No projects.</p>
                    )}
                  </div>
                </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="mb-4 text-sm font-semibold text-slate-900">
                    Certifications
                  </h3>
                  <div className="space-y-4">
                    {(workingProfile.certifications ?? []).map(
                      (cert, index) => (
                        <div
                          key={`cert-${index}`}
                          className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-3"
                        >
                          {(
                            [
                              ["name", "Name"],
                              ["issuer", "Issuer"],
                              ["year", "Year"],
                            ] as const
                          ).map(([field, label]) => (
                            <div key={field}>
                              <FieldLabel
                                htmlFor={`cert-${index}-${field}`}
                              >
                                {label}
                              </FieldLabel>
                              <input
                                id={`cert-${index}-${field}`}
                                value={cert[field] ?? ""}
                                onChange={(event) =>
                                  setEditableProfile((current) => {
                                    if (!current) return current;
                                    const certifications = [
                                      ...(current.certifications ?? []),
                                    ];
                                    certifications[index] = {
                                      ...certifications[index],
                                      [field]: event.target.value,
                                    };
                                    return { ...current, certifications };
                                  })
                                }
                                className={inputClassName}
                              />
                            </div>
                          ))}
                        </div>
                      ),
                    )}
                    {(workingProfile.certifications ?? []).length === 0 && (
                      <p className="text-sm text-slate-500">
                        No certifications.
                      </p>
                    )}
                  </div>
                </section>

              {aiMissingKeywords.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <p className="text-xs font-semibold text-amber-900">
                    Target requirements not found in your profile (not
                    fabricated)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {aiMissingKeywords.map((keyword) => (
                      <span
                        key={`gap-${keyword}`}
                        className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-inset ring-amber-200"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {isPreviewOpen && (
        <div
          onClick={() => setIsPreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-preview-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="resume-preview-title"
                  className="text-sm font-semibold text-slate-800"
                >
                  Preview
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Reflects your editable resume and selected blocks
                </p>
              </div>
              <div className="flex items-center gap-3">
                {selectedTheme && (
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: selectedTheme.accentColor }}
                    />
                    {selectedTheme.name}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void downloadPdf()}
                  disabled={!workingProfile || isDownloading}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isDownloading ? "Building PDF…" : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(false)}
                  aria-label="Close resume preview"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 6l12 12M18 6L6 18"
                    />
                  </svg>
                </button>
              </div>
            </header>
            {downloadError && (
              <p
                role="alert"
                className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700 sm:px-6"
              >
                {downloadError}
              </p>
            )}

            <div className="max-h-[80vh] overflow-y-auto p-4 sm:p-6">
              <div className="overflow-auto rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-6">
                <article
                  className="mx-auto min-h-[1020px] w-full max-w-[760px] bg-white px-7 py-9 text-slate-900 shadow-md sm:px-12 sm:py-12"
                  style={{
                    fontFamily: formatFont(selectedTheme?.typography ?? ""),
                  }}
                >
                  {previewBlocks.length ? (
                    <div className="space-y-5">
                      {previewBlocks.map((block) => (
                        <section
                          key={block.id}
                          className={
                            block.kind === "header"
                              ? "border-b-[3px] border-slate-200 pb-2.5"
                              : ""
                          }
                        >
                          {block.kind === "header" ? (
                            <>
                              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
                                {block.options
                                  .filter((option) => option.key === "fullName")
                                  .map((option) => {
                                    const name = getOptionItems(
                                      workingProfile,
                                      option,
                                    )[0]?.title;
                                    return name ? (
                                      <h2
                                        key={option.key}
                                        className="text-2xl font-bold uppercase tracking-wide text-black sm:text-[30px]"
                                      >
                                        {name}
                                      </h2>
                                    ) : null;
                                  })}
                                {resumeHeadline && (
                                  <p className="text-left text-sm font-bold text-slate-800 sm:text-right">
                                    {resumeHeadline}
                                  </p>
                                )}
                              </div>
                              <p className="mt-1 text-left text-xs leading-5 text-slate-700 sm:text-right">
                                {block.options
                                  .filter(
                                    (option) =>
                                      option.key !== "fullName" &&
                                      option.key !== "summary",
                                  )
                                  .flatMap((option) =>
                                    getOptionItems(workingProfile, option).map(
                                      (item) => item.title,
                                    ),
                                  )
                                  .join(" | ")}
                              </p>
                            </>
                          ) : (
                            <>
                              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-black">
                                {block.name}
                              </h3>
                              <div
                                className={
                                  block.layout === "columns"
                                    ? "grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2"
                                    : "space-y-3"
                                }
                              >
                                {block.options.map((option) => {
                                  const selectedIds = isMultiEntryProfileField(
                                    option.key,
                                  )
                                    ? selectedTheme?.blockEntryIds[block.id]?.[
                                        option.key
                                      ]
                                    : undefined;
                                  const items = getOptionItems(
                                    workingProfile,
                                    option,
                                    selectedIds,
                                  );
                                  if (!items.length) return null;

                                  if (option.key === "summary") {
                                    return (
                                      <p
                                        key={option.key}
                                        className="text-xs leading-[1.55] text-slate-800"
                                      >
                                        {items[0].title}
                                      </p>
                                    );
                                  }

                                  if (option.key === "skills") {
                                    return (
                                      <ul
                                        key={option.key}
                                        className="grid list-disc grid-cols-1 gap-x-6 gap-y-1 pl-4 text-xs leading-5 text-slate-800 sm:grid-cols-2"
                                      >
                                        {items.map((item, index) => (
                                          <li key={`${item.title}-${index}`}>
                                            {item.title}
                                          </li>
                                        ))}
                                      </ul>
                                    );
                                  }

                                  return (
                                    <div
                                      key={option.key}
                                      className={
                                        block.layout === "columns"
                                          ? "break-inside-avoid space-y-2"
                                          : "space-y-2"
                                      }
                                    >
                                      {option.type !== "list" && (
                                        <p className="text-xs leading-5 text-slate-800">
                                          <span className="font-semibold">
                                            {option.label}:{" "}
                                          </span>
                                          {items
                                            .map((item) => item.title)
                                            .join(", ")}
                                        </p>
                                      )}
                                      {items.map((item, index) => (
                                        <div
                                          key={`${option.key}-${index}`}
                                          className="break-words"
                                        >
                                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                                            {item.title && (
                                              <p className="text-xs font-bold leading-5 text-slate-900">
                                                {item.title}
                                              </p>
                                            )}
                                            {item.date && (
                                              <p className="ml-auto whitespace-nowrap text-xs font-semibold leading-5 text-slate-800">
                                                {item.date}
                                              </p>
                                            )}
                                          </div>
                                          {item.subtitle && (
                                            <p className="text-xs leading-5 text-slate-700">
                                              {item.subtitle}
                                            </p>
                                          )}
                                          {item.details.map((detail) => (
                                            <p
                                              key={detail}
                                              className="text-xs leading-5 text-slate-700"
                                            >
                                              {detail}
                                            </p>
                                          ))}
                                          {item.bullets.length > 0 && (
                                            <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-xs leading-[1.45] text-slate-800">
                                              {item.bullets.map(
                                                (bullet, bulletIndex) => (
                                                  <li
                                                    key={`${bullet}-${bulletIndex}`}
                                                  >
                                                    {bullet}
                                                  </li>
                                                ),
                                              )}
                                            </ul>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-[680px] flex-col items-center justify-center text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                        <svg
                          className="h-6 w-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M7 3h7l5 5v13H7a2 2 0 01-2-2V5a2 2 0 012-2zm7 0v5h5M9 13h6m-6 4h6"
                          />
                        </svg>
                      </div>
                      <p className="font-medium text-slate-700">
                        {themes.length
                          ? "Select a theme block to preview your resume"
                          : "Your resume preview will appear here"}
                      </p>
                      <p className="mt-1 max-w-xs text-sm text-slate-400">
                        {themes.length
                          ? "Use the checkboxes to add profile sections to the preview."
                          : "Create a theme and blocks in Theme Builder, then come back to build your resume."}
                      </p>
                    </div>
                  )}
                </article>
              </div>
            </div>
          </section>
        </div>
      )}

      {isCoverLetterOpen && (
        <div
          onClick={() => setIsCoverLetterOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cover-letter-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2
                id="cover-letter-title"
                className="text-sm font-semibold text-slate-800"
              >
                Cover letter
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyCoverLetter()}
                  disabled={!coverLetter?.trim() || isWritingCoverLetter}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {coverLetterCopied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => void downloadCoverLetterPdf()}
                  disabled={
                    !coverLetter?.trim() ||
                    isDownloadingCoverLetter ||
                    isWritingCoverLetter
                  }
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isDownloadingCoverLetter ? "Building PDF…" : "Download PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => void generateCoverLetter()}
                  disabled={!canWriteCoverLetter}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isWritingCoverLetter ? "Writing…" : "Regenerate"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCoverLetterOpen(false)}
                  aria-label="Close cover letter"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 6l12 12M18 6L6 18"
                    />
                  </svg>
                </button>
              </div>
            </header>
            <div className="space-y-3 p-5 sm:p-6">
              {isWritingCoverLetter && (
                <p className="text-sm text-slate-500">
                  {coverLetter
                    ? "Writing a new cover letter…"
                    : "Writing your cover letter…"}
                </p>
              )}
              {coverLetterError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {coverLetterError}
                </p>
              )}
              <textarea
                id="cover-letter-text"
                aria-label="Cover letter"
                rows={14}
                value={coverLetter ?? ""}
                disabled={isWritingCoverLetter}
                onChange={(event) => {
                  setCoverLetter(event.target.value);
                  setCoverLetterCopied(false);
                }}
                className={textareaClassName}
              />
            </div>
          </section>
        </div>
      )}

      {isAnalysisModalOpen && analysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-analysis-title"
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="job-analysis-title"
                  className="text-lg font-semibold text-slate-900"
                >
                  Job description analysis
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Analysis by Qwen3-4B-Instruct
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAnalysisModalOpen(false)}
                aria-label="Close analysis"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 6l12 12M18 6L6 18"
                  />
                </svg>
              </button>
            </header>
            <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <label
                    htmlFor="analysis-company"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Company
                  </label>
                  <input
                    id="analysis-company"
                    value={analysis.companyName}
                    onChange={(event) =>
                      updateAnalysisField("companyName", event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <label
                    htmlFor="analysis-role"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Role
                  </label>
                  <input
                    id="analysis-role"
                    value={analysis.jobTitle}
                    onChange={(event) =>
                      updateAnalysisField("jobTitle", event.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="analysis-seniority"
                  className="mb-1 block text-sm font-semibold text-slate-800"
                >
                  Seniority
                </label>
                <input
                  id="analysis-seniority"
                  value={analysis.seniority}
                  onChange={(event) =>
                    updateAnalysisField("seniority", event.target.value)
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <section>
                <label
                  htmlFor="analysis-summary"
                  className="mb-1 block text-sm font-semibold text-slate-800"
                >
                  Summary
                </label>
                <textarea
                  id="analysis-summary"
                  rows={4}
                  value={analysis.summary}
                  onChange={(event) =>
                    updateAnalysisField("summary", event.target.value)
                  }
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm leading-6 text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />
              </section>

              <EditableStringList
                label="Required skills"
                items={analysis.requiredSkills}
                onChange={(items) =>
                  updateAnalysisField("requiredSkills", items)
                }
              />
              <EditableStringList
                label="Key responsibilities"
                items={analysis.responsibilities}
                onChange={(items) =>
                  updateAnalysisField("responsibilities", items)
                }
              />
              <EditableStringList
                label="Preferred qualifications"
                items={analysis.preferredQualifications}
                onChange={(items) =>
                  updateAnalysisField("preferredQualifications", items)
                }
              />
              <EditableStringList
                label="Keywords"
                items={analysis.keywords}
                onChange={(items) => updateAnalysisField("keywords", items)}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
