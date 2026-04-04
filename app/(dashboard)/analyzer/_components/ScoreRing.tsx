"use client";

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function scoreColor(score: number, hasKnockoutFailure: boolean): string {
  if (hasKnockoutFailure) return "#ef4444";
  if (score >= 80) return "#10b981";
  if (score >= 60) return "#f59e0b";
  return "#ef4444";
}

function scoreBg(score: number, hasKnockoutFailure: boolean): string {
  if (hasKnockoutFailure) return "#fef2f2";
  if (score >= 80) return "#ecfdf5";
  if (score >= 60) return "#fffbeb";
  return "#fef2f2";
}

export default function ScoreRing({
  score,
  hasKnockoutFailure = false,
}: {
  score: number;
  hasKnockoutFailure?: boolean;
}) {
  const offset = CIRCUMFERENCE * (1 - score / 100);
  const color = scoreColor(score, hasKnockoutFailure);
  const bg = scoreBg(score, hasKnockoutFailure);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg
          width="150"
          height="150"
          viewBox="0 0 120 120"
          className="-rotate-90"
        >
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="text-4xl font-bold transition-colors duration-500"
            style={{ color }}
          >
            {score}
          </span>
          <span className="text-xs text-slate-400 font-medium">/ 100</span>
        </div>
      </div>
      <div
        className="mt-3 px-3 py-1 rounded-full text-xs font-semibold"
        style={{ backgroundColor: bg, color }}
      >
        {hasKnockoutFailure
          ? "Knockout Risk"
          : score >= 80
            ? "Strong Match"
            : score >= 60
              ? "Needs Improvement"
              : "Low Match"}
      </div>
    </div>
  );
}
