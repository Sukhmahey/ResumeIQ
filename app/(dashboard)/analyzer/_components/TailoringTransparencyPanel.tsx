"use client";

import { useState } from "react";
import type {
  MultiSectorAssessment,
  ReframingTransparencyReport,
} from "@/types/analysis";

type Props = {
  assessment?: MultiSectorAssessment;
  transparency?: ReframingTransparencyReport;
};

export default function TailoringTransparencyPanel({
  assessment,
  transparency,
}: Props) {
  const [open, setOpen] = useState(false);

  if (!assessment && !transparency) return null;

  const hasTransparency =
    transparency &&
    (transparency.titleChanges?.length > 0 ||
      transparency.bulletPairs?.length > 0 ||
      transparency.suppressedBullets?.length > 0 ||
      transparency.inferredQuantifications?.length > 0 ||
      transparency.excludedExperiences?.length > 0);

  return (
    <div className="border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <div>
          <h3 className="font-semibold text-sm text-slate-900">
            Tailoring & transparency
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-sector plan, title changes, and what was left off this resume
          </p>
        </div>
        <span className="text-slate-400 text-lg shrink-0 ml-2">
          {open ? "−" : "+"}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-5 border-t border-slate-100 pt-4 text-sm">
          {assessment && (
            <section>
              <h4 className="font-medium text-slate-800 text-xs uppercase tracking-wide mb-2">
                Target & plan
              </h4>
              <p className="text-slate-600 text-xs mb-2">
                <span className="font-medium text-slate-700">Sector:</span>{" "}
                {assessment.targetSector}
                {assessment.careerChangeOrTransition && (
                  <span className="ml-2 text-amber-700">
                    Career transition — see summary framing note below
                  </span>
                )}
              </p>
              {assessment.careerChangeNote && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg p-2 mb-2">
                  {assessment.careerChangeNote}
                </p>
              )}
              {assessment.summaryFramingNote && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2 mb-2">
                  <span className="font-medium text-slate-700">Summary:</span>{" "}
                  {assessment.summaryFramingNote}
                </p>
              )}
              <ul className="space-y-2 text-xs text-slate-600">
                {assessment.experiencePlans?.map((p, i) => (
                  <li
                    key={`${p.company}-${p.originalRole}-${i}`}
                    className="border border-slate-100 rounded-lg p-2 bg-slate-50/50"
                  >
                    <span className="font-medium text-slate-800">
                      {p.originalRole}
                    </span>{" "}
                    @ {p.company}
                    <span className="text-slate-400"> · </span>
                    <span className="text-indigo-700">{p.includeMode}</span>
                    <span className="text-slate-400"> · </span>
                    {p.proximity}
                    {p.includeMode === "full" && (
                      <>
                        <span className="text-slate-400"> → </span>
                        <span className="text-slate-700">{p.recommendedTitle}</span>
                        <span className="text-slate-400 text-[10px] ml-1">
                          ({p.titleReframeTier})
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hasTransparency && transparency && (
            <section className="space-y-4">
              <h4 className="font-medium text-slate-800 text-xs uppercase tracking-wide">
                Changes vs your profile
              </h4>

              {transparency.titleChanges &&
                transparency.titleChanges.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1">
                      Job titles
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {transparency.titleChanges.map((t, i) => (
                        <li key={i} className="pl-2 border-l-2 border-indigo-200">
                          <span className="line-through text-slate-400">
                            {t.originalTitle}
                          </span>{" "}
                          → <span className="font-medium">{t.newTitle}</span>
                          <span className="text-slate-400"> ({t.company})</span>
                          <p className="text-slate-500 mt-0.5">{t.reason}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {transparency.excludedExperiences &&
                transparency.excludedExperiences.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1">
                      Excluded from this resume
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {transparency.excludedExperiences.map((e, i) => (
                        <li key={i}>
                          <span className="font-medium">
                            {e.role} — {e.company}
                          </span>
                          <p className="text-slate-500">{e.reason}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {transparency.suppressedBullets &&
                transparency.suppressedBullets.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1">
                      Bullets removed (not transferable)
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {transparency.suppressedBullets.map((s, i) => (
                        <li key={i}>
                          <span className="italic text-slate-500 line-clamp-2">
                            {s.bullet}
                          </span>
                          <p className="text-slate-500">{s.reason}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {transparency.inferredQuantifications &&
                transparency.inferredQuantifications.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-amber-800 mb-1">
                      Verify inferred numbers
                    </p>
                    <ul className="space-y-1 text-xs text-amber-900/90 bg-amber-50 border border-amber-100 rounded-lg p-2">
                      {transparency.inferredQuantifications.map((q, i) => (
                        <li key={i}>
                          <span className="font-medium">{q.context}</span>:{" "}
                          {q.note}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </section>
          )}

          {!hasTransparency && assessment && (
            <p className="text-xs text-slate-500">
              No detailed change log returned — see the plan above. Re-run
              analysis for a full transparency report.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
