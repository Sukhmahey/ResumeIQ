"use client";

import { UnifiedJob } from "@/types/job";

interface JobDetailDrawerProps {
  job: UnifiedJob;
  onClose: () => void;
  onAnalyze: (job: UnifiedJob) => void;
}

export default function JobDetailDrawer({ job, onClose, onAnalyze }: JobDetailDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-full max-w-xl bg-white shadow-2xl overflow-y-auto animate-in slide-in-from-right">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 z-10">
          <div className="flex items-start justify-between">
            <div className="flex gap-3 min-w-0">
              {job.companyLogo ? (
                <img
                  src={job.companyLogo}
                  alt={job.company}
                  className="w-12 h-12 rounded-lg object-contain bg-slate-50 border border-slate-100 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-indigo-100 to-indigo-200 flex items-center justify-center text-indigo-600 font-bold text-lg shrink-0">
                  {job.company.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 leading-tight">{job.title}</h2>
                <p className="text-sm text-slate-500">{job.company}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {job.location}
                  </span>
                  {job.isRemote && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      Remote
                    </span>
                  )}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                    {job.employmentType}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {job.salary && (
            <div className="mt-3 text-sm font-medium text-emerald-600">{job.salary}</div>
          )}
          <div className="mt-1 text-xs text-slate-400">
            Posted {job.postedAgo} · via {job.source}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-5 space-y-6">
          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Job Description</h3>
            <div className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed max-h-[40vh] overflow-y-auto pr-2">
              {job.description.replace(/<[^>]*>/g, "")}
            </div>
          </div>

          {/* Qualifications */}
          {job.qualifications.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Qualifications</h3>
              <ul className="space-y-1.5">
                {job.qualifications.map((q, i) => (
                  <li key={i} className="text-sm text-slate-600 flex gap-2">
                    <span className="text-indigo-400 shrink-0 mt-1">•</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Responsibilities */}
          {job.responsibilities.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Responsibilities</h3>
              <ul className="space-y-1.5">
                {job.responsibilities.map((r, i) => (
                  <li key={i} className="text-sm text-slate-600 flex gap-2">
                    <span className="text-indigo-400 shrink-0 mt-1">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Apply options */}
          {job.applyOptions.length > 1 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">Apply On</h3>
              <div className="space-y-2">
                {job.applyOptions.map((opt, i) => (
                  <a
                    key={i}
                    href={opt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 text-sm hover:bg-slate-50 hover:border-slate-300 transition-colors"
                  >
                    <span className="text-slate-700">{opt.publisher}</span>
                    {opt.isDirect && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-50 text-green-600 border border-green-100">
                        Direct
                      </span>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTAs */}
        <div className="sticky bottom-0 bg-white border-t border-slate-200 px-6 py-4 flex gap-3">
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            Apply on {job.source}
          </a>
          <button
            onClick={() => onAnalyze(job)}
            className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Analyze & Build Resume
          </button>
        </div>
      </div>
    </div>
  );
}
