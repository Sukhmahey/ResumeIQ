const COMPANY_SKIP = new Set([
  "inc",
  "incorporated",
  "llc",
  "ltd",
  "limited",
  "corp",
  "corporation",
  "company",
  "co",
  "plc",
  "gmbh",
  "pvt",
  "private",
  "the",
  "group",
  "holdings",
  "technologies",
  "technology",
  "solutions",
  "services",
  "international",
  "college",
  "university",
  "institute",
  "of",
  "and",
]);

const ROLE_SKIP = new Set([
  "of",
  "and",
  "the",
  "a",
  "an",
  "for",
  "in",
  "at",
  "to",
  "on",
  "with",
]);

function words(value: string): string[] {
  return value
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

function usable(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "not specified") return "";
  return trimmed;
}

export function shortCompanyName(company: string): string {
  const kept = words(company).filter(
    (word) => !COMPANY_SKIP.has(word.toLowerCase()),
  );
  const token = kept[0] ?? "Company";
  return token.slice(0, 24);
}

export function roleInitials(role: string): string {
  const letters = words(role)
    .filter((word) => !ROLE_SKIP.has(word.toLowerCase()))
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
  return letters.slice(0, 6) || "Role";
}

function dateStamp(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}${month}`;
}

export function resumeDownloadFilename(
  company: string,
  role: string,
  date = new Date(),
): string {
  const shortCompany = shortCompanyName(usable(company));
  const initials = roleInitials(usable(role));
  return `${shortCompany}_${initials}_${dateStamp(date)}.pdf`;
}

export function coverLetterDownloadFilename(
  company: string,
  role: string,
  date = new Date(),
): string {
  const shortCompany = shortCompanyName(usable(company));
  const initials = roleInitials(usable(role));
  return `${shortCompany}_${initials}_CL_${dateStamp(date)}.pdf`;
}
