import { create } from "zustand";
import { UnifiedJob, JobFilters } from "@/types/job";

interface JobSearchStore {
  jobs: UnifiedJob[];
  isLoading: boolean;
  error: string | null;
  filters: JobFilters;
  totalResults: number;
  savedJobIds: Set<string>;
  selectedJob: UnifiedJob | null;

  setJobs: (jobs: UnifiedJob[], total: number) => void;
  appendJobs: (jobs: UnifiedJob[], total: number) => void;
  setFilters: (filters: Partial<JobFilters>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedJob: (job: UnifiedJob | null) => void;
  toggleSaved: (jobId: string) => void;
  setSavedJobIds: (ids: string[]) => void;
  reset: () => void;
}

const defaultFilters: JobFilters = {
  sector: "All Sectors",
  location: "Surrey, BC",
  datePosted: "week",
  employmentType: [],
  experienceLevel: [],
  page: 1,
};

export const useJobSearchStore = create<JobSearchStore>()((set) => ({
  jobs: [],
  isLoading: false,
  error: null,
  filters: defaultFilters,
  totalResults: 0,
  savedJobIds: new Set(),
  selectedJob: null,

  setJobs: (jobs, total) => set({ jobs, totalResults: total }),

  appendJobs: (newJobs, total) =>
    set((state) => ({
      jobs: [...state.jobs, ...newJobs],
      totalResults: total,
    })),

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setSelectedJob: (selectedJob) => set({ selectedJob }),

  toggleSaved: (jobId) =>
    set((state) => {
      const next = new Set(state.savedJobIds);
      if (next.has(jobId)) {
        next.delete(jobId);
      } else {
        next.add(jobId);
      }
      return { savedJobIds: next };
    }),

  setSavedJobIds: (ids) => set({ savedJobIds: new Set(ids) }),

  reset: () =>
    set({
      jobs: [],
      isLoading: false,
      error: null,
      filters: defaultFilters,
      totalResults: 0,
      selectedJob: null,
    }),
}));
