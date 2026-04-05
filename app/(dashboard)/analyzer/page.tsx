"use client";

import { useState } from "react";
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
import ScoreTargetsPanel from "./_components/ScoreTargetsPanel";
import TailoringTransparencyPanel from "./_components/TailoringTransparencyPanel";
import { generateResumePdf } from "@/lib/pdf";

export default function AnalyzerPage() {
  const [jd, setJd] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const profile = useProfileStore((s) => s.profile);

  const {
    proposedResume,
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
    applySuggestion,
    applyScoreTargetItem,
    reset,
  } = useAnalysisStore();

  const handleAnalyze = async () => {
    if (!jd.trim()) return;

    reset();
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jd }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Analysis failed");
      }

      const data = await res.json();
      setResult(data);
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
        throw new Error(data.error || "Re-analysis failed");
      }

      const data = await res.json();
      setRescoreResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!proposedResume || !profile) return;
    generateResumePdf(proposedResume, profile);
  };

  const hasResult = proposedResume && scores && profile;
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

      <div className="mb-8">
        <textarea
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={5}
          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 placeholder:text-slate-400 bg-white shadow-sm transition-colors"
          placeholder="Paste the full job description here..."
        />
        <div className="flex justify-end mt-3">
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
        <div className="flex gap-6">
          {/* LEFT PANEL */}
          <div className="w-[420px] shrink-0 space-y-5">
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
            <div className="flex items-center justify-between sticky top-0 bg-slate-50/95 backdrop-blur-sm z-10 py-3 -mt-3 border-b border-slate-200">
              <h3 className="font-semibold text-sm text-slate-900">
                Proposed Resume
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleReanalyze}
                  disabled={isLoading}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-sm"
                >
                  {isLoading && (
                    <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-indigo-600 rounded-full animate-spin" />
                  )}
                  {isLoading ? "Re-analyzing..." : "Re-analyze"}
                </button>
                <button
                  onClick={() => setShowPreview(true)}
                  className="px-4 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-sm font-medium text-indigo-700 hover:bg-indigo-100 hover:border-indigo-300 transition-colors flex items-center gap-1.5 shadow-sm"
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
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-1.5 shadow-sm"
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
              onUpdate={updateProposedResume}
              changedSummary={changedSummary}
              addedSkills={addedSkills}
              improvedBullets={improvedBullets}
            />
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {showPreview && proposedResume && profile && (
        <PdfPreviewModal
          resume={proposedResume}
          profile={profile}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}
