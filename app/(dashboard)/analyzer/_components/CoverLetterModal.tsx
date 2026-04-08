"use client";

import { useState, useEffect, useRef } from "react";
import { ProposedResume } from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";
import {
  generateCoverLetterPdf,
  generateMergedPdf,
  type PdfSectionOptions,
} from "@/lib/pdf";

export default function CoverLetterModal({
  resume,
  profile,
  jobDescription,
  jobTitle,
  company,
  isTechJob,
  sectionOptions,
  onClose,
  onMergedPdfDownloaded,
}: {
  resume: ProposedResume;
  profile: ResumePersonalInfo;
  jobDescription: string;
  jobTitle?: string;
  company?: string;
  isTechJob: boolean;
  sectionOptions?: PdfSectionOptions;
  onClose: () => void;
  /** Called after the user saves the merged resume + cover PDF. */
  onMergedPdfDownloaded?: (coverLetter: string) => void;
}) {
  const [coverLetter, setCoverLetter] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    generateCoverLetter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateCoverLetter = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const visibleExperiences = resume.workExperience.filter(
        (_, i) => !sectionOptions?.excludedExperiences?.has(i),
      );

      const resumeContext = {
        summary: resume.summary,
        skills: sectionOptions?.includeSkills !== false ? resume.skills : [],
        workExperience: visibleExperiences.map((w) => ({
          role: w.role,
          company: w.company,
          bullets: w.bullets,
        })),
        projects:
          sectionOptions?.includeProjects !== false
            ? resume.projects.map((p) => ({ name: p.name, description: p.description }))
            : [],
        certifications:
          sectionOptions?.includeCertifications !== false
            ? resume.certifications.map((c) => ({ name: c.name, issuer: c.issuer }))
            : [],
      };

      const res = await fetch("/api/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription,
          jobTitle,
          company,
          isTechJob,
          resumeContext,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to generate cover letter");
      }

      const data = await res.json();
      setCoverLetter(data.coverLetter);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadCoverLetter = () => {
    if (!coverLetter.trim()) return;
    generateCoverLetterPdf(coverLetter, profile.fullName, {
      company,
      jobTitle,
    });
  };

  const handleMergeDownload = () => {
    if (!coverLetter.trim()) return;
    generateMergedPdf(resume, profile, coverLetter, sectionOptions);
    onMergedPdfDownloaded?.(coverLetter);
  };

  const wordCount = coverLetter
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Cover Letter
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {jobTitle && company
                ? `${jobTitle} at ${company}`
                : "Tailored to your job description"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {isGenerating && (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <div className="w-8 h-8 border-2 border-slate-300 border-t-indigo-600 rounded-full animate-spin mb-4" />
              <p className="text-sm font-medium text-slate-600">
                Generating your cover letter...
              </p>
              <p className="text-xs mt-1 text-slate-400">
                This may take a few seconds
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
              <button
                onClick={generateCoverLetter}
                className="ml-2 text-red-600 underline hover:text-red-800 font-medium"
              >
                Try Again
              </button>
            </div>
          )}

          {!isGenerating && coverLetter && (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">
                  Edit below as needed
                </span>
                <span
                  className={`text-xs font-medium ${
                    wordCount >= 250 && wordCount <= 400
                      ? "text-emerald-600"
                      : "text-amber-600"
                  }`}
                >
                  {wordCount} words {wordCount < 250 ? "(aim for 250+)" : wordCount > 400 ? "(consider trimming)" : ""}
                </span>
              </div>
              <textarea
                ref={textareaRef}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-4 text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 bg-white shadow-sm font-serif"
                style={{ minHeight: "400px" }}
              />
            </>
          )}
        </div>

        {/* Footer */}
        {!isGenerating && coverLetter && (
          <div className="border-t border-slate-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 bg-slate-50/50">
            <button
              onClick={generateCoverLetter}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Regenerate
            </button>

            <div className="flex-1" />

            <button
              onClick={handleDownloadCoverLetter}
              className="px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs sm:text-sm font-medium text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Cover Letter
            </button>

            <button
              onClick={handleMergeDownload}
              className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs sm:text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Merge Download (Resume + Cover Letter)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
