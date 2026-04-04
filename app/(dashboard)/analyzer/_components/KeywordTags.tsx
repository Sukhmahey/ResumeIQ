import { KeywordClassification } from "@/types/analysis";

function classifyKeyword(
  keyword: string,
  classification: KeywordClassification | null,
): "required" | "preferred" | "implicit" | null {
  if (!classification) return null;
  const lower = keyword.toLowerCase();
  if (classification.required.some((k) => k.toLowerCase() === lower))
    return "required";
  if (classification.preferred.some((k) => k.toLowerCase() === lower))
    return "preferred";
  if (classification.implicit.some((k) => k.toLowerCase() === lower))
    return "implicit";
  return null;
}

const classificationBorder: Record<string, string> = {
  required: "border-emerald-400",
  preferred: "border-emerald-300",
  implicit: "border-emerald-200",
};

const missingClassificationStyle: Record<string, string> = {
  required: "border-red-400 bg-red-100",
  preferred: "border-red-200 bg-red-50",
  implicit: "border-red-200 bg-red-50",
};

export default function KeywordTags({
  matched,
  missing,
  classification,
}: {
  matched: string[];
  missing: string[];
  classification: KeywordClassification | null;
}) {
  return (
    <div className="space-y-4">
      {matched.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Matched Keywords
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {matched.map((k) => {
              const cls = classifyKeyword(k, classification);
              return (
                <span
                  key={k}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border ${
                    cls
                      ? classificationBorder[cls]
                      : "border-emerald-200"
                  }`}
                  title={cls ? `${cls} keyword` : undefined}
                >
                  {k}
                  {cls === "required" && (
                    <span className="ml-1 text-[10px] font-bold text-emerald-500">
                      REQ
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}
      {missing.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
            Missing Keywords
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((k) => {
              const cls = classifyKeyword(k, classification);
              return (
                <span
                  key={k}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium text-red-600 border ${
                    cls
                      ? missingClassificationStyle[cls]
                      : "bg-red-50 border-red-200"
                  }`}
                  title={cls ? `${cls} keyword` : undefined}
                >
                  {k}
                  {cls === "required" && (
                    <span className="ml-1 text-[10px] font-bold text-red-400">
                      REQ
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
