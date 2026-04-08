const STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "for",
  "at",
  "in",
  "to",
  "inc",
  "llc",
  "ltd",
  "corp",
  "co",
  "llp",
]);

/** Short label for filenames: multi-word → initials (e.g. Customer Service → CS); single word → truncated. */
export function abbreviateForFilename(text: string, maxChars = 5): string {
  const raw = text.trim();
  if (!raw) return "";
  const words = raw
    .split(/[\s/|,#]+/)
    .map((w) => w.replace(/[^\w]/g, ""))
    .filter(
      (w) =>
        w.length > 0 &&
        !STOP_WORDS.has(w.toLowerCase()) &&
        !/^\d+$/.test(w),
    );
  if (words.length === 0) {
    return raw
      .replace(/[^\w]/g, "")
      .slice(0, maxChars)
      .replace(/^$/, "");
  }
  if (words.length === 1) {
    return words[0].slice(0, maxChars);
  }
  let initials = "";
  for (const w of words) {
    if (initials.length >= maxChars) break;
    initials += w[0]!.toUpperCase();
  }
  return initials.slice(0, maxChars);
}

/** First + last name with underscores, filesystem-safe, capped length. */
export function nameStemForDownload(fullName: string, maxLen = 24): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Candidate";
  const first = parts[0]!.replace(/[^\w\-]/g, "");
  const last =
    parts.length > 1 ? parts[parts.length - 1]!.replace(/[^\w\-]/g, "") : "";
  let stem = last ? `${first}_${last}` : first;
  stem = stem.replace(/_+/g, "_").replace(/^_|_$/g, "");
  if (stem.length > maxLen) stem = stem.slice(0, maxLen).replace(/_$/, "");
  return stem || "Candidate";
}

export type ApplicationFileNameContext = {
  company?: string;
  jobTitle?: string;
};

/**
 * e.g. John_Smith_CS_WA (name, company abbr, position abbr). Omits empty parts.
 * Total stem capped to keep paths reasonable.
 */
export function buildApplicationDownloadStem(
  fullName: string,
  context?: ApplicationFileNameContext | null,
  opts?: { maxStemLength?: number },
): string {
  const maxStem = opts?.maxStemLength ?? 72;
  const name = nameStemForDownload(fullName);
  const co = abbreviateForFilename(context?.company ?? "", 5);
  const role = abbreviateForFilename(context?.jobTitle ?? "", 6);
  const parts = [name, co, role].filter((p) => p.length > 0);
  let stem = parts.join("_").replace(/_+/g, "_");
  if (stem.length > maxStem) stem = stem.slice(0, maxStem).replace(/_+$/, "");
  return stem || name;
}
