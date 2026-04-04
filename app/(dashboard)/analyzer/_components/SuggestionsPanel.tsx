import { Suggestion } from "@/types/analysis";

const priorityOrder: Record<string, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const typeLabel: Record<string, string> = {
  improve_bullet: "Bullet",
  add_keyword: "Keyword",
  add_skill: "Skill",
  rewrite_summary: "Summary",
  add_experience: "Experience",
  add_education: "Education",
  add_project: "Project",
  add_certification: "Certification",
};

const typeColor: Record<string, string> = {
  improve_bullet: "bg-purple-50 text-purple-700 border-purple-200",
  add_keyword: "bg-indigo-50 text-indigo-700 border-indigo-200",
  add_skill: "bg-blue-50 text-blue-700 border-blue-200",
  rewrite_summary: "bg-amber-50 text-amber-700 border-amber-200",
  add_experience: "bg-violet-50 text-violet-700 border-violet-200",
  add_education: "bg-emerald-50 text-emerald-700 border-emerald-200",
  add_project: "bg-cyan-50 text-cyan-700 border-cyan-200",
  add_certification: "bg-orange-50 text-orange-700 border-orange-200",
};

const priorityColor: Record<string, string> = {
  high: "text-red-600 bg-red-50",
  medium: "text-amber-600 bg-amber-50",
  low: "text-slate-500 bg-slate-50",
};

export default function SuggestionsPanel({
  suggestions,
  onApply,
}: {
  suggestions: Suggestion[];
  onApply: (id: string) => void;
}) {
  const sorted = [...suggestions].sort(
    (a, b) =>
      (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2),
  );

  return (
    <div>
      <h3 className="font-semibold text-sm text-slate-900 mb-3">
        Suggestions{" "}
        <span className="text-slate-400 font-normal">
          ({suggestions.length})
        </span>
      </h3>
      {sorted.length === 0 && (
        <p className="text-sm text-slate-400 py-4 text-center">
          All suggestions have been applied.
        </p>
      )}
      <div className="space-y-2">
        {sorted.map((s) => (
          <div
            key={s.id}
            className="p-3 rounded-lg border border-slate-200 bg-white hover:border-indigo-200 hover:shadow-sm transition-all animate-slide-in"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${typeColor[s.type] ?? "bg-slate-50 text-slate-600 border-slate-200"}`}
                  >
                    {typeLabel[s.type] ?? s.type}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${priorityColor[s.priority] ?? ""}`}
                  >
                    {s.priority}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800 mb-0.5">
                  {s.label}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {s.description}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  +{s.scoreImpact} pts
                </span>
                <button
                  onClick={() => onApply(s.id)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
