import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AnalysisResult,
  GapAnalysisItem,
  KeywordClassification,
  KnockoutCheck,
  MultiSectorAssessment,
  ProposedResume,
  ReframingTransparencyReport,
  ScoreBreakdown,
  ScoreTarget,
  Suggestion,
  SuggestionPatch,
} from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";

function applyPatch(
  resume: ProposedResume,
  patch: SuggestionPatch,
  typeHint: string | undefined,
  prevChangedSummary: boolean,
  prevAddedSkills: string[],
  prevImprovedBullets: string[],
) {
  let nextResume = { ...resume };
  let changedSummary = prevChangedSummary;
  const addedSkills = [...prevAddedSkills];
  const improvedBullets = [...prevImprovedBullets];

  const field = patch.field;

  const isSummary = typeHint === "rewrite_summary" || field === "summary";
  const isSkill = typeHint === "add_skill" || field === "skills";
  const isBullet =
    typeHint === "improve_bullet" ||
    typeHint === "add_keyword" ||
    field === "workBullet";
  const isExperience =
    typeHint === "add_experience" || field === "workExperience";
  const isEducation = typeHint === "add_education" || field === "education";
  const isProject = typeHint === "add_project" || field === "project";
  const isCertification =
    typeHint === "add_certification" || field === "certification";

  if (isSummary && patch.value) {
    nextResume = { ...nextResume, summary: patch.value };
    changedSummary = true;
  } else if (isSkill && patch.value) {
    if (!nextResume.skills.includes(patch.value)) {
      nextResume = {
        ...nextResume,
        skills: [...nextResume.skills, patch.value],
      };
      addedSkills.push(patch.value);
    }
  } else if (isBullet && patch.bulletPatch) {
    const { company, originalBullet, improvedBullet } = patch.bulletPatch;
    nextResume = {
      ...nextResume,
      workExperience: nextResume.workExperience.map((w) => {
        if (w.company !== company) return w;
        const bulletIdx = w.bullets.indexOf(originalBullet);
        if (bulletIdx === -1) return w;
        const bullets = [...w.bullets];
        bullets[bulletIdx] = improvedBullet;
        return { ...w, bullets };
      }),
    };
    improvedBullets.push(patch.bulletPatch.improvedBullet);
  } else if (isExperience && patch.experiencePatch) {
    const ep = patch.experiencePatch;
    nextResume = {
      ...nextResume,
      workExperience: [
        ...nextResume.workExperience,
        {
          company: ep.company,
          role: ep.role,
          city: ep.city,
          country: ep.country,
          startDate: ep.startDate,
          endDate: ep.endDate,
          current: ep.current,
          bullets: ep.bullets,
        },
      ],
    };
  } else if (isEducation && patch.educationPatch) {
    const edp = patch.educationPatch;
    nextResume = {
      ...nextResume,
      education: [
        ...nextResume.education,
        {
          institution: edp.institution,
          degree: edp.degree,
          field: edp.field,
          startDate: edp.startDate,
          endDate: edp.endDate,
          graduationYear: edp.graduationYear,
          ...(edp.gpa?.trim() ? { gpa: edp.gpa.trim() } : {}),
          city: edp.city,
          country: edp.country,
        },
      ],
    };
  } else if (isProject && patch.projectPatch) {
    const pp = patch.projectPatch;
    nextResume = {
      ...nextResume,
      projects: [
        ...nextResume.projects,
        {
          name: pp.name,
          description: pp.description,
          bullets: pp.bullets ?? [],
          techStack: pp.techStack,
          url: pp.url ?? "",
        },
      ],
    };
  } else if (isCertification && patch.certificationPatch) {
    const cp = patch.certificationPatch;
    nextResume = {
      ...nextResume,
      certifications: [
        ...nextResume.certifications,
        { name: cp.name, issuer: cp.issuer, year: cp.year },
      ],
    };
  }

  return { resume: nextResume, changedSummary, addedSkills, improvedBullets };
}

interface AnalysisStore {
  jobDescription: string;
  jobTitle: string;
  company: string;
  /** From last analyze API (JD parsing) when Job Search meta is empty */
  analyzedJobTitle: string;
  analyzedCompanyName: string;
  applyUrl: string;
  source: string;
  originalResult: AnalysisResult | null;
  proposedResume: ProposedResume | null;
  editableProfile: ResumePersonalInfo | null;
  scores: ScoreBreakdown | null;
  suggestions: Suggestion[];
  matchedKeywords: string[];
  missingKeywords: string[];
  missingSkills: string[];
  atsRedFlags: string[];
  knockoutCriteria: KnockoutCheck[];
  keywordClassification: KeywordClassification | null;
  gapAnalysis: GapAnalysisItem[];
  scoreTargets: ScoreTarget[];
  multiSectorAssessment: MultiSectorAssessment | null;
  reframingTransparency: ReframingTransparencyReport | null;
  isLoading: boolean;
  error: string | null;

  changedSummary: boolean;
  addedSkills: string[];
  improvedBullets: string[];

  isTechJob: boolean;
  includeSkills: boolean;
  includeProjects: boolean;
  includeCertifications: boolean;
  excludedExperiences: Set<number>;

  setIsTechJob: (v: boolean) => void;
  setJobDescription: (jd: string) => void;
  setJobMeta: (meta: { jobTitle: string; company: string; applyUrl: string; source: string }) => void;
  setResult: (result: AnalysisResult) => void;
  setRescoreResult: (result: AnalysisResult) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateProposedResume: (updates: Partial<ProposedResume>) => void;
  updateEditableProfile: (updates: Partial<ResumePersonalInfo>) => void;
  initEditableProfile: (profile: ResumePersonalInfo) => void;
  applySuggestion: (id: string) => void;
  applyScoreTargetItem: (target: number, itemIndex: number) => void;
  setIncludeSkills: (v: boolean) => void;
  setIncludeProjects: (v: boolean) => void;
  setIncludeCertifications: (v: boolean) => void;
  toggleExperience: (index: number) => void;
  reset: () => void;
}

export const useAnalysisStore = create<AnalysisStore>()(
  persist(
    (set, get) => ({
  jobDescription: "",
  jobTitle: "",
  company: "",
  analyzedJobTitle: "",
  analyzedCompanyName: "",
  applyUrl: "",
  source: "",
  originalResult: null,
  proposedResume: null,
  editableProfile: null,
  scores: null,
  suggestions: [],
  matchedKeywords: [],
  missingKeywords: [],
  missingSkills: [],
  atsRedFlags: [],
  knockoutCriteria: [],
  keywordClassification: null,
  gapAnalysis: [],
  scoreTargets: [],
  multiSectorAssessment: null,
  reframingTransparency: null,
  isLoading: false,
  error: null,

  changedSummary: false,
  addedSkills: [] as string[],
  improvedBullets: [] as string[],

  isTechJob: false,
  includeSkills: true,
  includeProjects: true,
  includeCertifications: true,
  excludedExperiences: new Set<number>(),

  setIsTechJob: (v) => set({ isTechJob: v }),
  setJobDescription: (jd) => set({ jobDescription: jd }),
  setJobMeta: (meta) => set(meta),

  setResult: (result) =>
    set({
      originalResult: result,
      proposedResume: structuredClone(result.proposedResume),
      scores: { ...result.scores },
      suggestions: [...result.suggestions],
      matchedKeywords: result.matchedKeywords,
      missingKeywords: result.missingKeywords,
      missingSkills: result.missingSkills,
      atsRedFlags: result.atsRedFlags,
      knockoutCriteria: result.knockoutCriteria ?? [],
      keywordClassification: result.keywordClassification ?? null,
      gapAnalysis: result.gapAnalysis ?? [],
      scoreTargets: result.scoreTargets ?? [],
      multiSectorAssessment: result.multiSectorAssessment ?? null,
      reframingTransparency: result.reframingTransparency ?? null,
      analyzedJobTitle: result.analyzedJobTitle ?? "",
      analyzedCompanyName: result.analyzedCompanyName ?? "",
      changedSummary: false,
      addedSkills: [],
      improvedBullets: [],
      error: null,
    }),

  setRescoreResult: (result) =>
    set((state) => ({
      scores: { ...result.scores },
      suggestions: [...result.suggestions],
      matchedKeywords: result.matchedKeywords,
      missingKeywords: result.missingKeywords,
      missingSkills: result.missingSkills,
      atsRedFlags: result.atsRedFlags,
      knockoutCriteria: result.knockoutCriteria ?? [],
      keywordClassification: result.keywordClassification ?? null,
      gapAnalysis: result.gapAnalysis ?? [],
      scoreTargets: result.scoreTargets ?? [],
      multiSectorAssessment:
        result.multiSectorAssessment ?? state.multiSectorAssessment,
      reframingTransparency:
        result.reframingTransparency ?? state.reframingTransparency,
      analyzedJobTitle: result.analyzedJobTitle ?? state.analyzedJobTitle,
      analyzedCompanyName:
        result.analyzedCompanyName ?? state.analyzedCompanyName,
      changedSummary: false,
      addedSkills: [],
      improvedBullets: [],
      error: null,
    })),

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  updateProposedResume: (updates) => {
    const { proposedResume } = get();
    if (!proposedResume) return;
    set({ proposedResume: { ...proposedResume, ...updates } });
  },

  updateEditableProfile: (updates) => {
    const { editableProfile } = get();
    if (!editableProfile) return;
    set({ editableProfile: { ...editableProfile, ...updates } });
  },

  initEditableProfile: (profile) => set({ editableProfile: { ...profile } }),

  applySuggestion: (id) => {
    const { proposedResume, scores, suggestions, addedSkills, improvedBullets } =
      get();
    if (!proposedResume || !scores) return;

    const idx = suggestions.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const suggestion = suggestions[idx];

    const result = applyPatch(
      proposedResume,
      suggestion.patch,
      suggestion.type,
      get().changedSummary,
      addedSkills,
      improvedBullets,
    );

    set({
      proposedResume: result.resume,
      suggestions: suggestions.filter((s) => s.id !== id),
      changedSummary: result.changedSummary,
      addedSkills: result.addedSkills,
      improvedBullets: result.improvedBullets,
    });
  },

  applyScoreTargetItem: (target, itemIndex) => {
    const { proposedResume, scores, scoreTargets, addedSkills, improvedBullets } =
      get();
    if (!proposedResume || !scores) return;

    const targetObj = scoreTargets.find((t) => t.target === target);
    if (!targetObj) return;
    const item = targetObj.items[itemIndex];
    if (!item?.patch) return;

    const result = applyPatch(
      proposedResume,
      item.patch,
      undefined,
      get().changedSummary,
      addedSkills,
      improvedBullets,
    );

    const nextTargets = scoreTargets.map((t) => {
      if (t.target !== target) return t;
      return {
        ...t,
        items: t.items.filter((_, i) => i !== itemIndex),
      };
    });

    set({
      proposedResume: result.resume,
      scoreTargets: nextTargets,
      changedSummary: result.changedSummary,
      addedSkills: result.addedSkills,
      improvedBullets: result.improvedBullets,
    });
  },

  setIncludeSkills: (v) => set({ includeSkills: v }),
  setIncludeProjects: (v) => set({ includeProjects: v }),
  setIncludeCertifications: (v) => set({ includeCertifications: v }),
  toggleExperience: (index) => {
    const prev = get().excludedExperiences;
    const next = new Set(prev);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    set({ excludedExperiences: next });
  },

  reset: () =>
    set({
      jobDescription: "",
      jobTitle: "",
      company: "",
      analyzedJobTitle: "",
      analyzedCompanyName: "",
      applyUrl: "",
      source: "",
      originalResult: null,
      proposedResume: null,
      editableProfile: null,
      scores: null,
      suggestions: [],
      matchedKeywords: [],
      missingKeywords: [],
      missingSkills: [],
      atsRedFlags: [],
      knockoutCriteria: [],
      keywordClassification: null,
      gapAnalysis: [],
      scoreTargets: [],
      multiSectorAssessment: null,
      reframingTransparency: null,
      isLoading: false,
      error: null,
      changedSummary: false,
      addedSkills: [],
      improvedBullets: [],
      includeSkills: true,
      includeProjects: true,
      includeCertifications: true,
      excludedExperiences: new Set<number>(),
    }),
    }),
    {
      name: "resumeiq-analyzer-tech-job",
      partialize: (state) => ({ isTechJob: state.isTechJob }),
    },
  ),
);
