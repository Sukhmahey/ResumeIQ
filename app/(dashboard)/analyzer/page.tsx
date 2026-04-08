"use client";

import { useState, useEffect, useRef } from "react";
import { useAnalysisStore } from "@/store/analysisStore";
import { useProfileStore } from "@/store/profileStore";
import ScoreRing from "./_components/ScoreRing";
import ScoreBar from "./_components/ScoreBar";
import KeywordTags from "./_components/KeywordTags";
import SuggestionsPanel from "./_components/SuggestionsPanel";
import ResumeEditor from "./_components/ResumeEditor";
import KnockoutPanel from "./_components/KnockoutPanel";
import GapAnalysisPanel from "./_components/GapAnalysisPanel";
import PdfPreviewModal from "./_components/PdfPreviewModal";
import CoverLetterModal from "./_components/CoverLetterModal";
import ScoreTargetsPanel from "./_components/ScoreTargetsPanel";
import TailoringTransparencyPanel from "./_components/TailoringTransparencyPanel";
import {
  recordApplicationDownload,
  pdfSectionOptionsToStored,
} from "@/lib/applicationHistory";
import { generateResumePdf } from "@/lib/pdf";

function formatAnalyzeApiError(data: {
  error?: string;
  details?: string;
}): string {
  const base = data.error || "Analysis failed";
  if (typeof data.details === "string" && data.details.trim()) {
    return `${base} (${data.details})`;
  }
  return base;
}

function cloneForHistory<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export default function AnalyzerPage() {
  const [jd, setJd] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showCoverLetter, setShowCoverLetter] = useState(false);
  const profile = useProfileStore((s) => s.profile);
  const autoTriggered = useRef(false);

  const {
    jobDescription: storeJd,
    jobTitle,
    company,
    analyzedJobTitle,
    analyzedCompanyName,
    applyUrl: jobApplyUrl,
    source: jobSource,
    proposedResume,
    editableProfile,
    scores,
    suggestions,
    matchedKeywords,
    missingKeywords,
    atsRedFlags,
    knockoutCriteria,
    keywordClassification,
    gapAnalysis,
    scoreTargets,
    multiSectorAssessment,
    reframingTransparency,
    isLoading,
    error,
    changedSummary,
    addedSkills,
    improvedBullets,
    setResult,
    setRescoreResult,
    setLoading,
    setError,
    updateProposedResume,
    updateEditableProfile,
    initEditableProfile,
    applySuggestion,
    applyScoreTargetItem,
    isTechJob,
    includeSkills,
    includeProjects,
    includeCertifications,
    excludedExperiences,
    setIsTechJob,
    setIncludeSkills,
    setIncludeProjects,
    setIncludeCertifications,
    toggleExperience,
    reset,
  } = useAnalysisStore();

  useEffect(() => {
    if (storeJd && !autoTriggered.current && !proposedResume) {
      setJd(storeJd);
      if (profile) {
        autoTriggered.current = true;
        const doAutoAnalyze = async () => {
          setLoading(true);
          try {
            const res = await fetch("/api/analyze", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                jobDescription: storeJd,
                isTechJob,
                jobTitle,
                company,
                applyUrl: jobApplyUrl,
                source: jobSource,
              }),
            });
            if (!res.ok) {
              const data = await res.json();
              throw new Error(formatAnalyzeApiError(data));
            }
            const data = await res.json();
            setResult(data);
            initEditableProfile({
              fullName: profile.fullName ?? "",
              email: profile.email ?? "",
              phone: profile.phone ?? "",
              city: profile.city ?? "",
              province: profile.province ?? "",
              country: profile.country ?? "",
              linkedin: profile.linkedin ?? "",
              github: profile.github ?? "",
              portfolio: profile.portfolio ?? "",
            });
          } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong");
          } finally {
            setLoading(false);
          }
        };
        doAutoAnalyze();
      }
    }
  }, [storeJd, profile, proposedResume, jobTitle, company, jobApplyUrl, jobSource, setLoading, setResult, setError, initEditableProfile]);

  const handleAnalyze = async () => {
    if (!jd.trim()) return;

    reset();
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: jd,
          isTechJob,
          jobTitle: jobTitle || undefined,
          company: company || undefined,
          applyUrl: jobApplyUrl || undefined,
          source: jobSource || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(formatAnalyzeApiError(data));
      }

      const data = await res.json();
      setResult(data);
      if (!isTechJob) {
        setIncludeProjects(false);
        setIncludeCertifications(false);
      }
      if (profile) {
        initEditableProfile({
          fullName: profile.fullName ?? "",
          email: profile.email ?? "",
          phone: profile.phone ?? "",
          city: profile.city ?? "",
          province: profile.province ?? "",
          country: profile.country ?? "",
          linkedin: profile.linkedin ?? "",
          github: profile.github ?? "",
          portfolio: profile.portfolio ?? "",
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyze = async () => {
    if (!jd.trim() || !proposedResume || !scores) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobDescription: jd,
          proposedResume,
          currentScores: {
            overall: scores.overall,
            keywordMatch: scores.keywordMatch,
            experienceRelevance: scores.experienceRelevance,
            skillsAlignment: scores.skillsAlignment,
            educationFit: scores.educationFit,
          },
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(formatAnalyzeApiError(data));
      }

      const data = await res.json();
      setRescoreResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const displayJobTitle =
    jobTitle.trim() || analyzedJobTitle.trim() || undefined;
  const displayCompany =
    company.trim() || analyzedCompanyName.trim() || undefined;

  const pdfFileContext = {
    company: displayCompany,
    jobTitle: displayJobTitle,
  };

  const buildPdfSectionOpts = () => ({
    includeSkills,
    includeProjects,
    includeCertifications,
    excludedExperiences,
    isTechJob,
    fileNameContext: pdfFileContext,
  });

  const recordResumeApplication = () => {
    if (!proposedResume || !editableProfile) return;
    const jobDescription = (jd.trim() || storeJd).trim();
    if (!jobDescription) return;
    recordApplicationDownload({
      appliedAt: new Date().toISOString(),
      jobDescription,
      jobTitle: displayJobTitle,
      company: displayCompany,
      proposedResume: cloneForHistory(proposedResume),
      profile: cloneForHistory(editableProfile),
      sectionOptions: pdfSectionOptionsToStored(buildPdfSectionOpts()),
      downloadKind: "resume",
    });
  };

  const recordMergedApplication = (coverLetter: string) => {
    if (!proposedResume || !editableProfile) return;
    const jobDescription = (jd.trim() || storeJd).trim();
    if (!jobDescription) return;
    recordApplicationDownload({
      appliedAt: new Date().toISOString(),
      jobDescription,
      jobTitle: displayJobTitle,
      company: displayCompany,
      proposedResume: cloneForHistory(proposedResume),
      profile: cloneForHistory(editableProfile),
      sectionOptions: pdfSectionOptionsToStored(buildPdfSectionOpts()),
      downloadKind: "resume_with_cover",
      coverLetter,
    });
  };

  const handleDownload = () => {
    if (!proposedResume || !editableProfile) return;
    generateResumePdf(proposedResume, editableProfile, {
      includeSkills,
      includeProjects,
      includeCertifications,
      excludedExperiences,
      isTechJob,
      fileNameContext: pdfFileContext,
    });
    recordResumeApplication();
  };

  const hasResult = proposedResume && scores && editableProfile;
  const hasKnockoutFailures =
    knockoutCriteria.length > 0 && knockoutCriteria.some((k) => !k.met);

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">
        Resume Analyzer
      </h1>
      <p className="text-slate-500 text-sm mb-6">
        Paste a job description to generate a tailored, ATS-optimized resume
      </p>

      {/* Job meta from Job Search and/or JD analysis */}
      {displayJobTitle && (
        <div className="mb-4 flex items-center gap-3 p-3 bg-indigo-50 border border-indigo-100 rounded-lg">
          <svg className="w-5 h-5 text-indigo-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <div className="min-w-0">
            <p className="text-sm font-medium text-indigo-900">{displayJobTitle}</p>
            <p className="text-xs text-indigo-600">
              {displayCompany ?? "—"}
              {jobSource && <span> · via {jobSource}</span>}
            </p>
          </div>
          {jobApplyUrl && (
            <a
              href={jobApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto text-xs px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-colors shrink-0"
            >
              Apply Link
            </a>
          )}
        </div>
      )}

      <div className="mb-8">
        <textarea
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={5}
          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 placeholder:text-slate-400 bg-white shadow-sm transition-colors"
          placeholder="Paste the full job description here..."
        />
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setIsTechJob(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isTechJob
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Tech Job
            </button>
            <button
              type="button"
              onClick={() => setIsTechJob(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                !isTechJob
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Non-Tech Job
            </button>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={isLoading || !jd.trim()}
            className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
          >
            {isLoading && !hasResult && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {isLoading && !hasResult ? "Analyzing..." : "Analyze Resume"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {isLoading && !hasResult && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <div className="w-10 h-10 border-2 border-slate-300 border-t-indigo-600 rounded-full animate-spin mb-4" />
          <p className="text-sm font-medium text-slate-600">
            Analyzing your profile against the job description...
          </p>
          <p className="text-xs mt-1 text-slate-400">
            This may take 10-20 seconds
          </p>
        </div>
      )}

      {hasResult && (
        <div className="flex flex-col lg:flex-row gap-6">
          {/* LEFT PANEL */}
          <div className="w-full lg:w-[420px] shrink-0 space-y-5">
            {/* Knockout Criteria */}
            {knockoutCriteria.length > 0 && (
              <KnockoutPanel criteria={knockoutCriteria} />
            )}

            {/* Score Ring */}
            <div className="border border-slate-200 rounded-xl p-6 bg-white shadow-sm flex justify-center">
              <ScoreRing
                score={scores.overall}
                hasKnockoutFailure={hasKnockoutFailures}
              />
            </div>

            {/* Score Breakdown */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm space-y-3">
              <h3 className="font-semibold text-sm text-slate-900 mb-1">
                Score Breakdown
              </h3>
              <ScoreBar
                score={scores.keywordMatch}
                label="Keyword Match"
                weight="40%"
              />
              <ScoreBar
                score={scores.experienceRelevance}
                label="Experience Relevance"
                weight="30%"
              />
              <ScoreBar
                score={scores.skillsAlignment}
                label="Skills Alignment"
                weight="20%"
              />
              <ScoreBar
                score={scores.educationFit}
                label="Education Fit"
                weight="10%"
              />
            </div>

            {/* Keywords */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
              <KeywordTags
                matched={matchedKeywords}
                missing={missingKeywords}
                classification={keywordClassification}
              />
            </div>

            {/* Gap Analysis */}
            {gapAnalysis.length > 0 && (
              <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
                <GapAnalysisPanel gaps={gapAnalysis} />
              </div>
            )}

            {(multiSectorAssessment || reframingTransparency) && (
              <TailoringTransparencyPanel
                assessment={multiSectorAssessment ?? undefined}
                transparency={reframingTransparency ?? undefined}
              />
            )}

            {/* ATS Red Flags */}
            {atsRedFlags.length > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl shadow-sm">
                <h4 className="text-sm font-semibold text-amber-800 mb-2">
                  ATS Red Flags
                </h4>
                <ul className="text-sm text-amber-700 space-y-1">
                  {atsRedFlags.map((flag, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="shrink-0">&#9888;</span>
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggestions */}
            <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
              <SuggestionsPanel
                suggestions={suggestions}
                onApply={applySuggestion}
              />
            </div>

            {/* Score Targets Roadmap */}
            {scoreTargets.length > 0 && (
              <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
                <ScoreTargetsPanel
                  targets={scoreTargets}
                  currentScore={scores.overall}
                  onApply={applyScoreTargetItem}
                />
              </div>
            )}
          </div>

          {/* RIGHT PANEL */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between sticky top-0 bg-slate-50/95 backdrop-blur-sm z-10 py-3 -mt-3 border-b border-slate-200 gap-2">
              <h3 className="font-semibold text-sm text-slate-900">
                Proposed Resume
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleReanalyze}
                  disabled={isLoading}
                  className="px-3 sm:px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  {isLoading && (
                    <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-indigo-600 rounded-full animate-spin" />
                  )}
                  {isLoading ? "Re-analyzing..." : "Re-analyze"}
                </button>
                <button
                  onClick={() => setShowCoverLetter(true)}
                  className="px-3 sm:px-4 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs sm:text-sm font-medium text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300 transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Cover Letter
                </button>
                <button
                  onClick={() => setShowPreview(true)}
                  className="px-3 sm:px-4 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs sm:text-sm font-medium text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                  Preview
                </button>
                <button
                  onClick={handleDownload}
                  className="px-3 sm:px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs sm:text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Download
                </button>
              </div>
            </div>

            {/* Editable Resume */}
            <ResumeEditor
              resume={proposedResume}
              personalInfo={editableProfile}
              onUpdate={updateProposedResume}
              onUpdatePersonal={updateEditableProfile}
              changedSummary={changedSummary}
              addedSkills={addedSkills}
              improvedBullets={improvedBullets}
              includeSkills={includeSkills}
              includeProjects={includeProjects}
              includeCertifications={includeCertifications}
              excludedExperiences={excludedExperiences}
              onToggleSkills={setIncludeSkills}
              onToggleProjects={setIncludeProjects}
              onToggleCertifications={setIncludeCertifications}
              onToggleExperience={toggleExperience}
            />
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {showPreview && proposedResume && editableProfile && (
        <PdfPreviewModal
          resume={proposedResume}
          profile={editableProfile}
          onClose={() => setShowPreview(false)}
          onResumePdfDownloaded={recordResumeApplication}
          sectionOptions={{
            includeSkills,
            includeProjects,
            includeCertifications,
            excludedExperiences,
            isTechJob,
            fileNameContext: pdfFileContext,
          }}
        />
      )}

      {/* Cover Letter Modal */}
      {showCoverLetter && proposedResume && editableProfile && (
        <CoverLetterModal
          resume={proposedResume}
          profile={editableProfile}
          jobDescription={jd || storeJd}
          jobTitle={displayJobTitle}
          company={displayCompany}
          isTechJob={isTechJob}
          sectionOptions={{
            includeSkills,
            includeProjects,
            includeCertifications,
            excludedExperiences,
            isTechJob,
            fileNameContext: pdfFileContext,
          }}
          onMergedPdfDownloaded={recordMergedApplication}
          onClose={() => setShowCoverLetter(false)}
        />
      )}
    </div>
  );
}
