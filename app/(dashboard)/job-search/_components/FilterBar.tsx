"use client";

import { useState } from "react";
import {
  SECTORS,
  PRESET_LOCATIONS,
  DATE_POSTED_OPTIONS,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  type JobFilters,
} from "@/types/job";

interface FilterBarProps {
  filters: JobFilters;
  onFilterChange: (filters: Partial<JobFilters>) => void;
  onSearch: () => void;
  isLoading: boolean;
  totalResults: number;
}

export default function FilterBar({
  filters,
  onFilterChange,
  onSearch,
  isLoading,
  totalResults,
}: FilterBarProps) {
  const [customLocation, setCustomLocation] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  const handleLocationSelect = (value: string) => {
    if (value === "__custom__") {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    onFilterChange({ location: value, page: 1 });
  };

  const handleCustomLocationSubmit = () => {
    if (customLocation.trim()) {
      onFilterChange({ location: customLocation.trim(), page: 1 });
    }
  };

  const toggleEmploymentType = (type: string) => {
    const current = filters.employmentType;
    const next = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    onFilterChange({ employmentType: next, page: 1 });
  };

  const toggleExperienceLevel = (level: string) => {
    const current = filters.experienceLevel;
    const next = current.includes(level)
      ? current.filter((l) => l !== level)
      : [...current, level];
    onFilterChange({ experienceLevel: next, page: 1 });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Sector */}
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Sector</label>
          <select
            value={filters.sector}
            onChange={(e) => onFilterChange({ sector: e.target.value, page: 1 })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          >
            {SECTORS.map((s) => (
              <option key={s.label} value={s.label}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Location */}
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Location</label>
          {showCustom ? (
            <div className="flex gap-1">
              <input
                type="text"
                value={customLocation}
                onChange={(e) => setCustomLocation(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCustomLocationSubmit()}
                placeholder="City, Province"
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
              />
              <button
                onClick={() => setShowCustom(false)}
                className="px-2 py-2 text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          ) : (
            <select
              value={filters.location}
              onChange={(e) => handleLocationSelect(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
            >
              {PRESET_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
              <option value="__custom__">Custom location...</option>
            </select>
          )}
        </div>

        {/* Date posted */}
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Date Posted</label>
          <select
            value={filters.datePosted}
            onChange={(e) => onFilterChange({ datePosted: e.target.value, page: 1 })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300"
          >
            {DATE_POSTED_OPTIONS.map((opt) => (
              <option key={opt.jsearchValue} value={opt.jsearchValue}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Search button */}
        <div className="flex items-end">
          <button
            onClick={onSearch}
            disabled={isLoading}
            className="w-full px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
          >
            {isLoading && (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {isLoading ? "Searching..." : "Search Jobs"}
          </button>
        </div>
      </div>

      {/* Employment type + Experience level filters */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider w-14 shrink-0">Type</span>
          {EMPLOYMENT_TYPES.map((type) => (
            <label key={type.value} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.employmentType.includes(type.value)}
                onChange={() => toggleEmploymentType(type.value)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-600">{type.label}</span>
            </label>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider w-14 shrink-0">Exp.</span>
          {EXPERIENCE_LEVELS.map((lvl) => (
            <label key={lvl.value} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.experienceLevel.includes(lvl.value)}
                onChange={() => toggleExperienceLevel(lvl.value)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-600">{lvl.label}</span>
            </label>
          ))}
        </div>

        {totalResults > 0 && (
          <span className="text-xs text-slate-400 font-medium text-right">
            {totalResults} jobs found
          </span>
        )}
      </div>
    </div>
  );
}
