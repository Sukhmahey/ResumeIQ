"use client";

import { useEffect, useState } from "react";
import {
  getSelectedProfileEntries,
  isMultiEntryProfileField,
  normalizeThemeBlockEntrySelections,
  type ThemeBlockEntrySelections,
} from "@/lib/themeEntries";
import type { JobDescriptionAnalysis } from "@/lib/jobDescriptionAnalysis";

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
      ).map((job) => ({
        title: job.role ?? "",
        subtitle: job.company ?? undefined,
        date: join(job.startDate, job.current ? "Present" : job.endDate),
        details: [join(job.city, job.country)].filter(Boolean),
        bullets: (job.bullets ?? []).filter(Boolean),
      })).filter((item) => item.title || item.subtitle || item.details.length || item.bullets.length);
    case "education":
      return getSelectedProfileEntries(
        profile.education,
        "education",
        selectedIds,
      ).map((education) => ({
        title: join(education.degree, education.field),
        subtitle: education.institution ?? undefined,
        date: education.graduationYear ?? undefined,
        details: [
          join(education.city, education.country),
          education.gpa ? `GPA ${education.gpa}` : "",
        ].filter(Boolean),
        bullets: [],
      })).filter((item) => item.title || item.subtitle || item.details.length);
    case "projects":
      return getSelectedProfileEntries(
        profile.projects,
        "projects",
        selectedIds,
      ).map((project) => ({
        title: project.name ?? "",
        subtitle: project.description ?? undefined,
        details: [
          project.techStack?.filter(Boolean).join(", ") ?? "",
          project.url ?? "",
        ].filter(Boolean),
        bullets: (project.bullets ?? []).filter(Boolean),
      })).filter((item) => item.title || item.subtitle || item.details.length || item.bullets.length);
    case "certifications":
      return getSelectedProfileEntries(
        profile.certifications,
        "certifications",
        selectedIds,
      ).map((certification) => ({
        title: certification.name ?? "",
        subtitle: certification.issuer ?? undefined,
        date: certification.year ?? undefined,
        details: [],
        bullets: [],
      })).filter((item) => item.title || item.subtitle || item.details.length);
    default:
      return [];
  }
}

function formatFont(typography: string) {
  return typography === "Classic Serif"
    ? 'Georgia, "Times New Roman", serif'
    : 'Arial, Helvetica, sans-serif';
}

function EditableAnalysisList({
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

export default function ResumeGeneratorPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [blocks, setBlocks] = useState<ThemeBlock[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState("");
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const [jobDescription, setJobDescription] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [analysis, setAnalysis] = useState<JobDescriptionAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const response = await fetch("/api/theme-builder");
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

        setProfile(data.profile);
        setBlocks(loadedBlocks);
        setThemes(loadedThemes);

        const firstTheme = loadedThemes[0];
        if (firstTheme) {
          setSelectedThemeId(firstTheme.id);
          setSelectedBlockIds(firstTheme.blockIds);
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
    if (!isAnalysisModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsAnalysisModalOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnalysisModalOpen]);

  const selectedTheme = themes.find((theme) => theme.id === selectedThemeId);
  const themeBlocks = (selectedTheme?.blockIds ?? [])
    .map((id) => blocks.find((block) => block.id === id))
    .filter((block): block is ThemeBlock => Boolean(block));
  const previewBlocks = themeBlocks.filter((block) =>
    selectedBlockIds.includes(block.id),
  );
  const experienceBlock = previewBlocks.find((block) =>
    block.options.some((option) => option.key === "workExperience"),
  );
  const selectedWorkExperience = getSelectedProfileEntries(
    profile?.workExperience,
    "workExperience",
    experienceBlock
      ? selectedTheme?.blockEntryIds[experienceBlock.id]?.workExperience
      : undefined,
  );
  const resumeHeadline = experienceBlock
    ? selectedWorkExperience.find((job) => job.current && job.role)?.role ??
      selectedWorkExperience.find((job) => job.role)?.role
    : undefined;

  const selectTheme = (themeId: string) => {
    const theme = themes.find((item) => item.id === themeId);
    setSelectedThemeId(themeId);
    setSelectedBlockIds(theme?.blockIds ?? []);
  };

  const toggleBlock = (blockId: string) => {
    setSelectedBlockIds((current) =>
      current.includes(blockId)
        ? current.filter((id) => id !== blockId)
        : [...current, blockId],
    );
  };

  const analyzeJobDescription = async () => {
    const description = jobDescription.trim();
    if (!description || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysis(null);
    try {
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
      setAnalysis(data.analysis);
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
    <div className="mx-auto w-full max-w-7xl">
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="job-description"
          className="mb-2 block text-sm font-semibold text-slate-800"
        >
          Job description
        </label>
        <textarea
          id="job-description"
          rows={6}
          maxLength={30_000}
          disabled={isAnalyzing}
          value={jobDescription}
          onChange={(event) => {
            setJobDescription(event.target.value);
            setAnalysis(null);
            setAnalysisError("");
            setIsAnalysisModalOpen(false);
          }}
          placeholder="Paste the job description here..."
          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => void analyzeJobDescription()}
            disabled={!jobDescription.trim() || isAnalyzing}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAnalyzing ? "Analyzing…" : "Analyze"}
          </button>
          <button
            type="button"
            className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            AI Generate
          </button>
          {analysis && (
            <button
              type="button"
              onClick={() => setIsAnalysisModalOpen(true)}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              View analysis result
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
      </section>

      <div className="mb-6">
        <p className="mb-1 text-sm font-medium text-indigo-600">Your resume</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Resume Generator
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Choose a theme and select which profile blocks to include.
        </p>
      </div>

      <div className="mb-3 flex justify-end">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setIsPreviewOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Preview resume
        </button>
      </div>

      <div className="space-y-5">
        <aside className="space-y-5">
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
          </div>

          <details className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <span className="text-sm font-semibold text-slate-800">
                Resume blocks
              </span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  {previewBlocks.length} selected
                </span>
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="m6 9 6 6 6-6"
                  />
                </svg>
              </span>
            </summary>
            <div className="pt-3">
              {themeBlocks.length ? (
                <div className="space-y-1">
                  {themeBlocks.map((block) => (
                    <label
                      key={block.id}
                      className="flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2.5 transition hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedBlockIds.includes(block.id)}
                        onChange={() => toggleBlock(block.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-slate-700">
                          {block.name}
                        </span>
                        <span className="mt-0.5 block text-xs capitalize text-slate-400">
                          {block.kind}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                  This theme has no available blocks. Add blocks in Theme
                  Builder.
                </p>
              )}
            </div>
          </details>
        </aside>

        {isPreviewOpen && (
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-preview-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          >
            <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-4">
            <div>
              <h2
                id="resume-preview-title"
                className="text-sm font-semibold text-slate-800"
              >
                Preview
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Updates as you select blocks
              </p>
            </div>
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
                      className={block.kind === "header" ? "border-b-[3px] border-slate-200 pb-2.5" : ""}
                    >
                      {block.kind === "header" ? (
                        <>
                          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
                            {block.options
                              .filter((option) => option.key === "fullName")
                              .map((option) => {
                                const name = getOptionItems(profile, option)[0]?.title;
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
                                getOptionItems(profile, option).map(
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
                                profile,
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
                                      {items.map((item) => item.title).join(", ")}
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
                                          {item.bullets.map((bullet, bulletIndex) => (
                                            <li key={`${bullet}-${bulletIndex}`}>
                                              {bullet}
                                            </li>
                                          ))}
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
        )}
      </div>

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

              <EditableAnalysisList
                label="Required skills"
                items={analysis.requiredSkills}
                onChange={(items) =>
                  updateAnalysisField("requiredSkills", items)
                }
              />
              <EditableAnalysisList
                label="Key responsibilities"
                items={analysis.responsibilities}
                onChange={(items) =>
                  updateAnalysisField("responsibilities", items)
                }
              />
              <EditableAnalysisList
                label="Preferred qualifications"
                items={analysis.preferredQualifications}
                onChange={(items) =>
                  updateAnalysisField("preferredQualifications", items)
                }
              />
              <EditableAnalysisList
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
