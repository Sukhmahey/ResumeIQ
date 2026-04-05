"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useJobSearchStore } from "@/store/jobSearchStore";
import { useAnalysisStore } from "@/store/analysisStore";
import { UnifiedJob, SavedJobRecord, JOB_STATUS_COLORS, type JobStatus } from "@/types/job";
import FilterBar from "./_components/FilterBar";
import JobCard from "./_components/JobCard";
import JobDetailDrawer from "./_components/JobDetailDrawer";
import SkeletonCard from "./_components/SkeletonCard";

type Tab = "search" | "saved";

export default function JobSearchPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("search");
  const [savedJobs, setSavedJobs] = useState<SavedJobRecord[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const {
    jobs,
    isLoading,
    error,
    filters,
    totalResults,
    savedJobIds,
    selectedJob,
    setJobs,
    appendJobs,
    setFilters,
    setLoading,
    setError,
    setSelectedJob,
    toggleSaved,
    setSavedJobIds,
  } = useJobSearchStore();

  const { setJobDescription, setJobMeta, reset: resetAnalysis } = useAnalysisStore();

  const fetchJobs = useCallback(
    async (append = false) => {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        sector: filters.sector,
        location: filters.location,
        datePosted: filters.datePosted,
        page: String(append ? filters.page : 1),
      });
      if (filters.employmentType.length > 0) {
        params.set("employmentType", filters.employmentType.join(","));
      }
      if (filters.experienceLevel.length > 0) {
        params.set("experienceLevel", filters.experienceLevel.join(","));
      }

      try {
        const res = await fetch(`/api/jobs/search?${params}`);
        if (!res.ok) throw new Error("Failed to fetch jobs");
        const data = await res.json();

        if (append) {
          appendJobs(data.jobs, data.total);
        } else {
          setJobs(data.jobs, data.total);
          setFilters({ page: 1 });
        }
      } catch {
        setError("Unable to load jobs right now. Please try again in a moment.");
      } finally {
        setLoading(false);
      }
    },
    [filters, setLoading, setError, setJobs, appendJobs, setFilters],
  );

  const fetchSavedJobs = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await fetch("/api/jobs/saved");
      if (!res.ok) return;
      const data: SavedJobRecord[] = await res.json();
      setSavedJobs(data);
      setSavedJobIds(data.map((j) => j.jobId));
    } catch {
      // non-critical
    } finally {
      setLoadingSaved(false);
    }
  }, [setSavedJobIds]);

  useEffect(() => {
    fetchSavedJobs();
  }, [fetchSavedJobs]);

  const handleSearch = () => {
    setFilters({ page: 1 });
    fetchJobs(false);
  };

  const handleLoadMore = () => {
    const nextPage = filters.page + 1;
    setFilters({ page: nextPage });
    fetchJobs(true);
  };

  const handleSave = async (job: UnifiedJob) => {
    const jobId = job.id;
    const wasSaved = savedJobIds.has(jobId);
    toggleSaved(jobId);

    try {
      if (wasSaved) {
        await fetch("/api/jobs/save", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId }),
        });
        setSavedJobs((prev) => prev.filter((j) => j.jobId !== jobId));
      } else {
        await fetch("/api/jobs/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId, jobData: job }),
        });
        fetchSavedJobs();
      }
    } catch {
      toggleSaved(jobId);
    }
  };

  const handleAnalyze = (job: UnifiedJob) => {
    resetAnalysis();
    setJobDescription(job.description);
    setJobMeta({
      jobTitle: job.title,
      company: job.company,
      applyUrl: job.applyUrl,
      source: job.source,
    });
    router.push("/analyzer");
  };

  const handleStatusUpdate = async (jobId: string, status: JobStatus) => {
    try {
      await fetch(`/api/jobs/saved/${encodeURIComponent(jobId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setSavedJobs((prev) =>
        prev.map((j) => (j.jobId === jobId ? { ...j, status } : j)),
      );
    } catch {
      // non-critical
    }
  };

  const savedJobStatusMap = new Map(savedJobs.map((j) => [j.jobId, j.status as JobStatus]));

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Job Search</h1>
      <p className="text-slate-500 text-sm mb-6">
        Find jobs across Canadian platforms and analyze them with ResumeIQ
      </p>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-slate-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => setActiveTab("search")}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
            activeTab === "search"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Search
        </button>
        <button
          onClick={() => {
            setActiveTab("saved");
            fetchSavedJobs();
          }}
          className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
            activeTab === "saved"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Saved
          {savedJobs.length > 0 && (
            <span className="text-[10px] bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full font-semibold">
              {savedJobs.length}
            </span>
          )}
        </button>
      </div>

      {/* Search tab */}
      {activeTab === "search" && (
        <>
          <FilterBar
            filters={filters}
            onFilterChange={setFilters}
            onSearch={handleSearch}
            isLoading={isLoading}
            totalResults={totalResults}
          />

          {/* Loading */}
          {isLoading && jobs.length === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="text-center py-16">
              <p className="text-sm text-slate-500 mb-4">{error}</p>
              <button
                onClick={handleSearch}
                className="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!isLoading && !error && jobs.length === 0 && totalResults === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <p className="text-sm text-slate-500">
                Search for jobs to get started, or try expanding your date range or selecting a broader sector.
              </p>
            </div>
          )}

          {/* Results */}
          {jobs.length > 0 && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {jobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isSaved={savedJobIds.has(job.id)}
                    savedStatus={savedJobStatusMap.get(job.id)}
                    onSelect={setSelectedJob}
                    onSave={handleSave}
                    onAnalyze={handleAnalyze}
                  />
                ))}
              </div>

              {/* Load more */}
              <div className="text-center mt-8 mb-4">
                <p className="text-xs text-slate-400 mb-3">
                  Showing {jobs.length} of {totalResults} jobs
                </p>
                {jobs.length < totalResults && (
                  <button
                    onClick={handleLoadMore}
                    disabled={isLoading}
                    className="px-6 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {isLoading ? "Loading..." : "Load More"}
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Saved tab */}
      {activeTab === "saved" && (
        <>
          {loadingSaved && savedJobs.length === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {!loadingSaved && savedJobs.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </div>
              <p className="text-sm text-slate-500">
                No saved jobs yet. Save jobs from search results to track them here.
              </p>
            </div>
          )}

          {savedJobs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedJobs.map((saved) => {
                const job = saved.jobData as unknown as UnifiedJob;
                return (
                  <div key={saved.id} className="relative">
                    <JobCard
                      job={job}
                      isSaved={true}
                      savedStatus={saved.status as JobStatus}
                      onSelect={setSelectedJob}
                      onSave={() => handleSave(job)}
                      onAnalyze={handleAnalyze}
                    />
                    {/* Status update dropdown */}
                    <div className="absolute top-12 right-4">
                      <select
                        value={saved.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleStatusUpdate(saved.jobId, e.target.value as JobStatus);
                        }}
                        className={`text-[10px] px-1.5 py-0.5 rounded border-0 cursor-pointer font-medium ${JOB_STATUS_COLORS[saved.status as JobStatus].bg} ${JOB_STATUS_COLORS[saved.status as JobStatus].text}`}
                      >
                        <option value="saved">Saved</option>
                        <option value="applied">Applied</option>
                        <option value="interviewing">Interviewing</option>
                        <option value="rejected">Rejected</option>
                        <option value="offer">Offer</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Detail drawer */}
      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onAnalyze={handleAnalyze}
        />
      )}
    </div>
  );
}
