export default function ScoreBar({
  score,
  label,
  weight,
}: {
  score: number;
  label: string;
  weight: string;
}) {
  const color =
    score >= 80
      ? "bg-emerald-500"
      : score >= 60
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium text-slate-700">
          {label}{" "}
          <span className="text-slate-400 font-normal text-xs">({weight})</span>
        </span>
        <span className="font-bold text-slate-900">{score}</span>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(100, score)}%` }}
        />
      </div>
    </div>
  );
}
