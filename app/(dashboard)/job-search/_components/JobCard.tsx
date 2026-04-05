"use client";

import { UnifiedJob, JOB_STATUS_COLORS, JobStatus } from "@/types/job";

interface JobCardProps {
  job: UnifiedJob;
  isSaved: boolean;
  savedStatus?: JobStatus;
  onSelect: (job: UnifiedJob) => void;
  onSave: (job: UnifiedJob) => void;
  onAnalyze: (job: UnifiedJob) => void;
}

export default function JobCard({
  job,
  isSaved,
  savedStatus,
  onSelect,
  onSave,
  onAnalyze,
}: JobCardProps) {
  return (
    <div
      onClick={() => onSelect(job)}
      className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group relative"
    >
      {/* Save button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onSave(job);
        }}
        className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors ${
          isSaved
            ? "text-indigo-600 bg-indigo-50"
            : "text-slate-300 hover:text-slate-500 hover:bg-slate-50"
        }`}
        title={isSaved ? "Unsave" : "Save job"}
      >
        <svg className="w-4 h-4" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>

      <div className="flex gap-3.5 mb-3">
        {/* Company logo */}
        {job.companyLogo ? (
          <img
            src={job.companyLogo}
            alt={job.company}
            className="w-10 h-10 rounded-lg object-contain bg-slate-50 border border-slate-100 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-100 to-indigo-200 flex items-center justify-center text-indigo-600 font-semibold text-sm shrink-0">
            {job.company.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1 pr-6">
          <h3 className="font-semibold text-sm text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
            {job.title}
          </h3>
          <p className="text-xs text-slate-500 truncate">{job.company}</p>
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-1.5 mb-3">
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
        {savedStatus && (
          <span className={`text-xs px-2 py-0.5 rounded-full ${JOB_STATUS_COLORS[savedStatus].bg} ${JOB_STATUS_COLORS[savedStatus].text}`}>
            {savedStatus.charAt(0).toUpperCase() + savedStatus.slice(1)}
          </span>
        )}
      </div>

      {/* Salary + posted time */}
      <div className="flex items-center gap-2 mb-3 text-xs text-slate-400">
        <span>{job.postedAgo}</span>
        {job.salary && (
          <>
            <span>·</span>
            <span className="text-emerald-600 font-medium">{job.salary}</span>
          </>
        )}
      </div>

      {/* Source badge */}
      <div className="mb-3">
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 text-slate-400 border border-slate-100">
          via {job.source}
        </span>
      </div>

      {/* Description snippet */}
      <p className="text-xs text-slate-500 line-clamp-2 mb-4">
        {job.description.replace(/<[^>]*>/g, "")}
      </p>

      {/* Actions */}
      <div className="flex gap-2">
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
        >
          Apply Now
        </a>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAnalyze(job);
          }}
          className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors"
        >
          Analyze & Build Resume
        </button>
      </div>
    </div>
  );
}
