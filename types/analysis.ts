export interface AnalysisResult {
  overall_score: number;
  keyword_match_score: number;
  experience_relevance_score: number;
  skills_gap: string[];
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: string[];
  ats_red_flags: string[];
  tailored_summary: string;
  priority_actions: string[];
}

export interface AnalysisState {
  jobDescription: string;
  result: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;
}
