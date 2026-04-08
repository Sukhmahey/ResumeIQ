"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PdfPreviewModal from "../analyzer/_components/PdfPreviewModal";
import {
  APPLICATION_HISTORY_EVENT,
  type ApplicationHistoryEntry,
  type HistorySortOption,
  filterAndSortHistory,
  loadApplicationHistory,
  storedSectionOptionsToPdf,
} from "@/lib/applicationHistory";
import { generateMergedPdf, generateResumePdf } from "@/lib/pdf";
import { historyEntryDisplayLabels } from "@/lib/jobPostingLabels";

function formatAppliedAt(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function downloadResumeFromEntry(entry: ApplicationHistoryEntry) {
  generateResumePdf(
    entry.proposedResume,
    entry.profile,
    storedSectionOptionsToPdf(entry.sectionOptions),
  );
}

function downloadMergedFromEntry(entry: ApplicationHistoryEntry) {
  const letter = entry.coverLetter?.trim();
  if (!letter) return;
  generateMergedPdf(
    entry.proposedResume,
    entry.profile,
    letter,
    storedSectionOptionsToPdf(entry.sectionOptions),
  );
}

export default function HistoryPage() {
  const [entries, setEntries] = useState<ApplicationHistoryEntry[]>([]);
  const [keyword, setKeyword] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState<HistorySortOption>("date_desc");
  const [selectedEntry, setSelectedEntry] =
    useState<ApplicationHistoryEntry | null>(null);
  const [previewEntry, setPreviewEntry] =
    useState<ApplicationHistoryEntry | null>(null);

  const refresh = useCallback(() => {
    setEntries(loadApplicationHistory());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(APPLICATION_HISTORY_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(APPLICATION_HISTORY_EVENT, refresh);
    };
  }, [refresh]);

  const filtered = useMemo(
    () => filterAndSortHistory(entries, { keyword, dateFrom, dateTo, sort }),
    [entries, keyword, dateFrom, dateTo, sort],
  );

  const detailLabels = selectedEntry
    ? historyEntryDisplayLabels(selectedEntry)
    : null;

  const pdfOpts = previewEntry
    ? storedSectionOptionsToPdf(previewEntry.sectionOptions)
    : undefined;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">
        Application history
      </h1>
      <p className="text-slate-500 text-sm mb-6">
        Saved when you download a resume from the Analyzer. Re-download the same
        PDF for interviews or follow-ups.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end mb-6">
        <div className="flex-1 min-w-[200px]">
          <label
            htmlFor="history-search"
            className="block text-xs font-medium text-slate-500 mb-1"
          >
            Search (job description, title, company)
          </label>
          <input
            id="history-search"
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Keywords…"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          />
        </div>
        <div className="w-full sm:w-auto sm:min-w-[140px]">
          <label
            htmlFor="history-from"
            className="block text-xs font-medium text-slate-500 mb-1"
          >
            From
          </label>
          <input
            id="history-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          />
        </div>
        <div className="w-full sm:w-auto sm:min-w-[140px]">
          <label
            htmlFor="history-to"
            className="block text-xs font-medium text-slate-500 mb-1"
          >
            To
          </label>
          <input
            id="history-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          />
        </div>
        <div className="w-full sm:w-auto sm:min-w-[180px]">
          <label
            htmlFor="history-sort"
            className="block text-xs font-medium text-slate-500 mb-1"
          >
            Sort
          </label>
          <select
            id="history-sort"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as HistorySortOption)
            }
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="company_asc">Company A–Z</option>
            <option value="company_desc">Company Z–A</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-slate-200 rounded-xl p-10 bg-white text-center shadow-sm">
          <p className="text-slate-600 text-sm mb-2">
            {entries.length === 0
              ? "Nothing here yet. Download a resume from the Analyzer to save an application."
              : "No entries match your filters."}
          </p>
          {entries.length === 0 && (
            <a
              href="/analyzer"
              className="inline-flex text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Go to Analyzer
            </a>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((entry) => {
            const { title: cardTitle, company: cardCompany } =
              historyEntryDisplayLabels(entry);
            return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => setSelectedEntry(entry)}
                className="w-full text-left border border-slate-200 rounded-xl p-4 bg-white shadow-sm hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 line-clamp-2">
                      {cardTitle}
                    </p>
                    <p className="text-sm text-slate-600 mt-0.5 line-clamp-1">
                      {cardCompany}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-full ${
                        entry.downloadKind === "resume_with_cover"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {entry.downloadKind === "resume_with_cover"
                        ? "Resume + cover"
                        : "Resume"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatAppliedAt(entry.appliedAt)}
                    </span>
                  </div>
                </div>
              </button>
            </li>
            );
          })}
        </ul>
      )}

      {selectedEntry && detailLabels && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelectedEntry(null)}
            aria-hidden
          />
          <div
            className="relative w-full max-w-2xl max-h-[min(90vh,720px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            role="dialog"
            aria-labelledby="history-detail-title"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/80 shrink-0">
              <div className="min-w-0">
                <h2
                  id="history-detail-title"
                  className="font-semibold text-slate-900 line-clamp-2"
                >
                  {detailLabels.title}
                </h2>
                <p className="text-sm text-slate-500 line-clamp-1 mt-0.5">
                  {detailLabels.company} ·{" "}
                  {formatAppliedAt(selectedEntry.appliedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-colors shrink-0"
                aria-label="Close"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  Job description
                </h3>
                <pre className="whitespace-pre-wrap text-sm text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3 max-h-48 overflow-y-auto font-sans">
                  {selectedEntry.jobDescription}
                </pre>
              </div>
              {selectedEntry.coverLetter?.trim() && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    Cover letter (saved with merge)
                  </h3>
                  <pre className="whitespace-pre-wrap text-sm text-slate-700 bg-emerald-50/50 border border-emerald-100 rounded-lg p-3 max-h-40 overflow-y-auto font-sans">
                    {selectedEntry.coverLetter}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 px-5 py-4 border-t border-slate-100 bg-white shrink-0">
              <button
                type="button"
                onClick={() => downloadResumeFromEntry(selectedEntry)}
                className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
              >
                Download resume PDF
              </button>
              <button
                type="button"
                disabled={!selectedEntry.coverLetter?.trim()}
                onClick={() => downloadMergedFromEntry(selectedEntry)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm font-medium hover:bg-emerald-100 transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                Download resume + cover PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewEntry(selectedEntry);
                }}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
              >
                Preview PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {previewEntry && pdfOpts && (
        <PdfPreviewModal
          resume={previewEntry.proposedResume}
          profile={previewEntry.profile}
          sectionOptions={pdfOpts}
          onClose={() => setPreviewEntry(null)}
        />
      )}
    </div>
  );
}
