import { KnockoutCheck } from "@/types/analysis";

export default function KnockoutPanel({
  criteria,
}: {
  criteria: KnockoutCheck[];
}) {
  const failures = criteria.filter((c) => !c.met);
  const passes = criteria.filter((c) => c.met);
  const hasFailures = failures.length > 0;

  return (
    <div
      className={`p-4 rounded-xl border shadow-sm ${
        hasFailures
          ? "bg-red-50 border-red-200"
          : "bg-emerald-50 border-emerald-200"
      }`}
    >
      <h4
        className={`text-sm font-semibold mb-2 ${
          hasFailures ? "text-red-800" : "text-emerald-800"
        }`}
      >
        {hasFailures
          ? "Knockout Criteria — Action Required"
          : "Knockout Criteria — All Passed"}
      </h4>
      <ul className="space-y-1.5">
        {failures.map((c, i) => (
          <li key={`f-${i}`} className="text-sm flex gap-2">
            <span className="shrink-0 text-red-500 mt-px">&#10007;</span>
            <div>
              <span className="text-red-700 font-medium">{c.criterion}</span>
              {c.note && (
                <span className="text-red-600 block text-xs mt-0.5">
                  {c.note}
                </span>
              )}
            </div>
          </li>
        ))}
        {passes.map((c, i) => (
          <li key={`p-${i}`} className="text-sm flex gap-2">
            <span className="shrink-0 text-emerald-500 mt-px">&#10003;</span>
            <div>
              <span className="text-emerald-700">{c.criterion}</span>
              {c.note && (
                <span className="text-emerald-600 block text-xs mt-0.5">
                  {c.note}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      {hasFailures && (
        <p className="text-xs text-red-600 mt-3 border-t border-red-200 pt-2">
          Failing knockout criteria means automatic rejection before scoring.
          These cannot be overcome by keyword optimization.
        </p>
      )}
    </div>
  );
}
