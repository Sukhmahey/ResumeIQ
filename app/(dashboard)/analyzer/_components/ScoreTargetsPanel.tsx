"use client";

import { useState } from "react";
import { ScoreTarget, ScoreTargetItem } from "@/types/analysis";

const categoryIcon: Record<ScoreTargetItem["category"], string> = {
  skill: "S",
  experience: "E",
  project: "P",
  certification: "C",
  education: "D",
  summary: "W",
  keyword: "K",
};

const categoryLabel: Record<ScoreTargetItem["category"], string> = {
  skill: "Skill",
  experience: "Experience",
  project: "Project",
  certification: "Certification",
  education: "Education",
  summary: "Summary",
  keyword: "Keyword",
};

const categoryColor: Record<ScoreTargetItem["category"], string> = {
  skill: "bg-blue-100 text-blue-700",
  experience: "bg-purple-100 text-purple-700",
  project: "bg-cyan-100 text-cyan-700",
  certification: "bg-amber-100 text-amber-700",
  education: "bg-emerald-100 text-emerald-700",
  summary: "bg-rose-100 text-rose-700",
  keyword: "bg-indigo-100 text-indigo-700",
};

function targetLabel(target: number): string {
  if (target >= 100) return "Ideal Candidate";
  if (target >= 90) return "Strong Match";
  return "ATS Threshold";
}

function targetColor(target: number): string {
  if (target >= 100) return "text-emerald-700";
  if (target >= 90) return "text-indigo-700";
  return "text-amber-700";
}

function targetBorder(target: number): string {
  if (target >= 100) return "border-emerald-200";
  if (target >= 90) return "border-indigo-200";
  return "border-amber-200";
}

function targetBg(target: number): string {
  if (target >= 100) return "bg-emerald-50/60";
  if (target >= 90) return "bg-indigo-50/60";
  return "bg-amber-50/60";
}

export default function ScoreTargetsPanel({
  targets,
  currentScore,
  onApply,
}: {
  targets: ScoreTarget[];
  currentScore: number;
  onApply: (target: number, itemIndex: number) => void;
}) {
  const [expandedTarget, setExpandedTarget] = useState<number | null>(
    targets.length > 0 ? targets[0].target : null,
  );

  if (targets.length === 0) return null;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-sm text-slate-900 mb-1">
          Score Roadmap
        </h3>
        <p className="text-xs text-slate-400">
          What it takes to reach each score tier
        </p>
      </div>

      {targets.map((t) => {
        const isExpanded = expandedTarget === t.target;
        const achievableItems: [ScoreTargetItem, number][] = [];
        const aspirationalItems: [ScoreTargetItem, number][] = [];
        t.items.forEach((item, idx) => {
          if (item.achievable) {
            achievableItems.push([item, idx]);
          } else {
            aspirationalItems.push([item, idx]);
          }
        });

        return (
          <div
            key={t.target}
            className={`rounded-xl border ${targetBorder(t.target)} overflow-hidden shadow-sm`}
          >
            <button
              type="button"
              onClick={() =>
                setExpandedTarget(isExpanded ? null : t.target)
              }
              className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors ${
                isExpanded ? targetBg(t.target) : "bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`text-lg font-bold ${targetColor(t.target)}`}
                >
                  {t.target}%
                </span>
                <div>
                  <span className="text-sm font-medium text-slate-800">
                    {targetLabel(t.target)}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    {t.gap > 0 ? `+${t.gap} pts needed` : "reached"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  {t.items.length} actions
                </span>
                <span
                  className={`text-slate-400 transition-transform ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                >
                  &#9662;
                </span>
              </div>
            </button>

            {isExpanded && (
              <div className="px-4 pb-4 pt-2 bg-white space-y-4">
                {achievableItems.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                      You can do now
                    </p>
                    <div className="space-y-1.5">
                      {achievableItems.map(([item, originalIdx]) => (
                        <TargetItem
                          key={`a-${originalIdx}`}
                          item={item}
                          onApply={
                            item.patch
                              ? () => onApply(t.target, originalIdx)
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {aspirationalItems.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" />
                      Ideal candidate would have
                    </p>
                    <div className="space-y-1.5">
                      {aspirationalItems.map(([item, originalIdx]) => (
                        <TargetItem
                          key={`b-${originalIdx}`}
                          item={item}
                          onApply={
                            item.patch
                              ? () => onApply(t.target, originalIdx)
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function TargetItem({
  item,
  onApply,
}: {
  item: ScoreTargetItem;
  onApply?: () => void;
}) {
  return (
    <div
      className={`flex items-start gap-2.5 p-2.5 rounded-lg ${
        item.achievable ? "bg-emerald-50/60" : "bg-slate-50"
      }`}
    >
      <span
        className={`shrink-0 w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold ${
          categoryColor[item.category] ?? "bg-slate-100 text-slate-600"
        }`}
      >
        {categoryIcon[item.category] ?? "?"}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-slate-700 leading-snug">{item.action}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[10px] font-medium text-slate-400 uppercase">
            {categoryLabel[item.category] ?? item.category}
          </span>
          <span className="text-[10px] font-semibold text-emerald-600">
            +{item.impact} pts
          </span>
        </div>
      </div>
      {onApply && (
        <button
          type="button"
          onClick={onApply}
          className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors mt-0.5 shadow-sm"
        >
          Apply
        </button>
      )}
    </div>
  );
}
