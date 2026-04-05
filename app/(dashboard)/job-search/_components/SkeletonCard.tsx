"use client";

export default function SkeletonCard() {
  return (
    <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm animate-pulse">
      <div className="flex gap-3.5 mb-3">
        <div className="w-10 h-10 rounded-lg bg-slate-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
          <div className="h-3 bg-slate-100 rounded w-1/2" />
        </div>
      </div>
      <div className="flex gap-1.5 mb-3">
        <div className="h-5 w-20 bg-slate-100 rounded-full" />
        <div className="h-5 w-16 bg-slate-100 rounded-full" />
      </div>
      <div className="h-3 bg-slate-100 rounded w-1/3 mb-3" />
      <div className="space-y-1.5 mb-4">
        <div className="h-3 bg-slate-100 rounded w-full" />
        <div className="h-3 bg-slate-100 rounded w-4/5" />
      </div>
      <div className="flex gap-2">
        <div className="h-9 flex-1 bg-slate-100 rounded-lg" />
        <div className="h-9 flex-1 bg-slate-200 rounded-lg" />
      </div>
    </div>
  );
}
