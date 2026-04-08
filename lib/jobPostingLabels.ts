import type { ApplicationHistoryEntry } from "@/lib/applicationHistory";

/**
 * Best-effort labels for history cards when explicit title/company were not saved
 * (older entries or AI omitted company).
 */
export function fallbackLabelsFromJobDescription(jd: string): {
  title: string;
  company?: string;
} {
  const text = jd.trim();
  if (!text) return { title: "Saved application" };

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const first = lines[0] ?? "";
  const title =
    first.length <= 120
      ? first
      : `${first.slice(0, 117).trimEnd()}…`;

  let company: string | undefined;
  const second = lines[1];
  if (second && second.length >= 2 && second.length <= 100) {
    const looksLikeProse =
      second.includes(". ") ||
      /^we |^our |^the |^this |^join |^looking /i.test(second);
    if (!looksLikeProse) company = second;
  }

  return { title: title || "Saved application", company };
}

export function historyEntryDisplayLabels(entry: ApplicationHistoryEntry): {
  title: string;
  company: string;
} {
  const fc = entry.sectionOptions.fileNameContext;
  const explicitTitle = entry.jobTitle?.trim();
  const explicitCompany = entry.company?.trim();
  const fromFcTitle = fc?.jobTitle?.trim();
  const fromFcCompany = fc?.company?.trim();

  if (explicitTitle && explicitCompany) {
    return { title: explicitTitle, company: explicitCompany };
  }

  const fb = fallbackLabelsFromJobDescription(entry.jobDescription);
  return {
    title: explicitTitle || fromFcTitle || fb.title,
    company:
      explicitCompany || fromFcCompany || fb.company || "—",
  };
}
