import { create } from "zustand";
import { AnalysisResult } from "@/types/analysis";

interface AnalysisStore {
  analysis: AnalysisResult | null;
  setAnalysis: (analysis: AnalysisResult) => void;
  updateAnalysis: (partial: Partial<AnalysisResult>) => void;
  resetAnalysis: () => void;
}

export const useAnalysisStore = create<AnalysisStore>()(
  persist(