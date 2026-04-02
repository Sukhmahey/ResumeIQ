import { create } from "zustand";
import { AnalysisResult } from "@/types/analysis";

interface AnalysisStore {
  jobDescription: string;
  result: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  setJobDescription: (jd: string) => void;
  setResult: (result: AnalysisResult) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useAnalysisStore = create<AnalysisStore>()((set) => ({
  jobDescription: "",
  result: null,
  isLoading: false,
  error: null,
  setJobDescription: (jd) => set({ jobDescription: jd }),
  setResult: (result) => set({ result }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () =>
    set({ jobDescription: "", result: null, isLoading: false, error: null }),
}));
