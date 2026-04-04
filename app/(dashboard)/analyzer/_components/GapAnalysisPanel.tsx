import { GapAnalysisItem } from "@/types/analysis";

const statusConfig: Record<
  GapAnalysisItem["status"],
  { label: string; color: string; bgColor: string }
> = {
  present: {
    label: "Covered",
    color: "text-emerald-700",
    bgColor: "bg-emerald-50 border-emerald-200",
  },
  weak: {
    label: "Needs Amplification",
    color: "text-amber-700",
    bgColor: "bg-amber-50 border-amber-200",
  },
  acquirable: {
    label: "Can Add",
    color: "text-blue-700",
    bgColor: "bg-blue-50 border-blue-200",
  },
  absent: {
    label: "Gap",
    color: "text-red-700",
    bgColor: "bg-red-50 border-red-200",
  },
};

export default function GapAnalysisPanel({
  gaps,
}: {
  gaps: GapAnalysisItem[];
}) {
  const grouped = {
    absent: gaps.filter((g) => g.status === "absent"),
    weak: gaps.filter((g) => g.status === "weak"),
    acquirable: gaps.filter((g) => g.status === "acquirable"),
    present: gaps.filter((g) => g.status === "present"),
  };

  const sections = (
    ["absent", "weak", "acquirable", "present"] as const
  ).filter((s) => grouped[s].length > 0);

  return (
    <div>
      <h3 className="font-semibold text-sm text-slate-900 mb-3">
        Gap Analysis{" "}
        <span className="text-slate-400 font-normal">({gaps.length})</span>
      </h3>
      <div className="space-y-3">
        {sections.map((status) => {
          const config = statusConfig[status];
          const items = grouped[status];
          return (
            <div key={status}>
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${config.bgColor} ${config.color}`}
                >
                  {config.label}
                </span>
                <span className="text-xs text-slate-400">{items.length}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {items.map((item) => (
                  <span
                    key={item.keyword}
                    className={`px-2 py-0.5 rounded text-xs font-medium border ${config.bgColor} ${config.color}`}
                    title={item.note || undefined}
                  >
                    {item.keyword}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
