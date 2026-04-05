import { UnifiedJob, SECTORS, DATE_POSTED_OPTIONS } from "@/types/job";

function formatTimeAgo(dateStr: string): string {
  const now = Date.now();
  const posted = new Date(dateStr).getTime();
  const diffMs = now - posted;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
}

function formatSalary(
  min: number | null | undefined,
  max: number | null | undefined,
  currency?: string | null,
  period?: string | null,
): string | null {
  if (!min && !max) return null;
  const cur = currency || "CAD";
  const per = period || "year";
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 0,
    }).format(n);

  if (min && max) return `${fmt(min)} – ${fmt(max)}/${per}`;
  if (min) return `${fmt(min)}+/${per}`;
  return `Up to ${fmt(max!)}/${per}`;
}

function normaliseEmploymentType(raw: string | null | undefined): string {
  if (!raw) return "Full Time";
  const upper = raw.toUpperCase().replace(/[_-]/g, "");
  if (upper.includes("FULLTIME") || upper.includes("FULL TIME") || upper === "PERMANENT") return "Full Time";
  if (upper.includes("PARTTIME") || upper.includes("PART TIME")) return "Part Time";
  if (upper.includes("CONTRACT") || upper.includes("TEMPORARY")) return "Contract";
  if (upper.includes("INTERN")) return "Internship";
  return "Full Time";
}

function detectSource(publisher: string | undefined): string {
  if (!publisher) return "Other";
  const p = publisher.toLowerCase();
  if (p.includes("linkedin")) return "LinkedIn";
  if (p.includes("indeed")) return "Indeed";
  if (p.includes("glassdoor")) return "Glassdoor";
  if (p.includes("ziprecruiter")) return "ZipRecruiter";
  if (p.includes("monster")) return "Monster";
  return publisher;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseJSearchJob(job: any): UnifiedJob {
  const applyOptions = (job.apply_options || []).map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (opt: any) => ({
      publisher: opt.publisher || "",
      url: opt.apply_link || "",
      isDirect: opt.is_direct || false,
    }),
  );

  const primarySource = applyOptions[0]?.publisher || "";
  const postedAt = job.job_posted_at_datetime_utc || new Date().toISOString();

  return {
    id: `jsearch_${job.job_id}`,
    title: job.job_title || "",
    company: job.employer_name || "",
    companyLogo: job.employer_logo || null,
    location: [job.job_city, job.job_state].filter(Boolean).join(", ") || "Canada",
    isRemote: job.job_is_remote || false,
    employmentType: normaliseEmploymentType(job.job_employment_type),
    postedAt,
    postedAgo: formatTimeAgo(postedAt),
    salary: formatSalary(
      job.job_min_salary,
      job.job_max_salary,
      job.job_salary_currency,
      job.job_salary_period,
    ),
    description: job.job_description || "",
    qualifications: job.job_highlights?.Qualifications || [],
    responsibilities: job.job_highlights?.Responsibilities || [],
    applyUrl: job.job_apply_link || "",
    applyOptions,
    source: detectSource(primarySource),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseAdzunaJob(job: any): UnifiedJob {
  const postedAt = job.created || new Date().toISOString();
  const empType = job.contract_time === "part_time" ? "Part Time" :
    job.contract_type === "contract" ? "Contract" : "Full Time";

  return {
    id: `adzuna_${job.id}`,
    title: job.title || "",
    company: job.company?.display_name || "",
    companyLogo: null,
    location: job.location?.display_name || "Canada",
    isRemote: (job.title || "").toLowerCase().includes("remote") ||
      (job.description || "").toLowerCase().includes("remote"),
    employmentType: empType,
    postedAt,
    postedAgo: formatTimeAgo(postedAt),
    salary: formatSalary(job.salary_min, job.salary_max),
    description: job.description || "",
    qualifications: [],
    responsibilities: [],
    applyUrl: job.redirect_url || "",
    applyOptions: job.redirect_url
      ? [{ publisher: "Adzuna", url: job.redirect_url, isDirect: false }]
      : [],
    source: "Adzuna",
  };
}

function deduplicateJobs(jobs: UnifiedJob[]): UnifiedJob[] {
  const seen = new Map<string, UnifiedJob>();
  for (const job of jobs) {
    const key = `${job.company.toLowerCase().trim()}|${job.title.toLowerCase().trim()}|${job.location.toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.set(key, job);
    }
  }
  return Array.from(seen.values());
}

function buildLocationQuery(location: string): { jsearch: string; adzuna: string } {
  if (!location || location.toLowerCase() === "anywhere in canada") {
    return { jsearch: "Canada", adzuna: "" };
  }

  const provinceMap: Record<string, string> = {
    BC: "British Columbia", AB: "Alberta", ON: "Ontario",
    QC: "Quebec", MB: "Manitoba", NS: "Nova Scotia",
    SK: "Saskatchewan", NB: "New Brunswick", NL: "Newfoundland and Labrador",
    PE: "Prince Edward Island",
  };

  const parts = location.split(",").map((s) => s.trim());
  const city = parts[0];
  const prov = parts[1] || "";
  const fullProv = provinceMap[prov] || prov;

  return {
    jsearch: fullProv ? `${city}, ${fullProv}, Canada` : `${city}, Canada`,
    adzuna: city,
  };
}

export interface SearchParams {
  sector: string;
  location: string;
  datePosted: string;
  employmentType: string[];
  experienceLevel: string[];
  page: number;
}

export function buildCacheKey(params: SearchParams): string {
  return `${params.sector}|${params.location}|${params.datePosted}|${params.employmentType.sort().join(",")}|${params.experienceLevel.sort().join(",")}|${params.page}`;
}

export async function fetchJSearchJobs(params: SearchParams): Promise<UnifiedJob[]> {
  const apiKey = process.env.JSEARCH_API_KEY;
  if (!apiKey) return [];

  const sectorDef = SECTORS.find((s) => s.label === params.sector) || SECTORS[0];
  const loc = buildLocationQuery(params.location);
  const dateOption = DATE_POSTED_OPTIONS.find((d) => d.jsearchValue === params.datePosted) || DATE_POSTED_OPTIONS[4];

  const expKeywords: Record<string, string> = {
    no_experience: "no experience required OR entry level",
    "0-1": "entry level OR junior",
    "1-2": "1-2 years experience",
    "2-5": "mid level",
    "5+": "senior OR 5+ years",
  };
  const expParts = params.experienceLevel
    .map((lvl) => expKeywords[lvl])
    .filter(Boolean);
  const expQuery = expParts.length > 0 ? expParts.join(" OR ") : "";

  const queryParts = [sectorDef.jsearchKeywords, expQuery, `in ${loc.jsearch}`].filter(Boolean);
  const query = queryParts.join(" ");

  const url = new URL("https://jsearch.p.rapidapi.com/search");
  url.searchParams.set("query", query);
  url.searchParams.set("page", String(params.page));
  url.searchParams.set("num_pages", "1");
  url.searchParams.set("date_posted", dateOption.jsearchValue);
  url.searchParams.set("country", "ca");
  url.searchParams.set("language", "en");

  if (params.employmentType.length > 0) {
    const types = params.employmentType.filter((t) => t !== "REMOTE");
    if (types.length > 0) {
      url.searchParams.set("employment_types", types.join(","));
    }
  }

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "jsearch.p.rapidapi.com",
      },
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`JSearch API ${res.status}: ${errText}`);
      return [];
    }
    const data = await res.json();
    if (!data.data) {
      console.error("JSearch returned no data field:", JSON.stringify(data).slice(0, 200));
      return [];
    }
    return (data.data || []).map(normaliseJSearchJob);
  } catch (err) {
    console.error("JSearch API error:", err);
    return [];
  }
}

export async function fetchAdzunaJobs(params: SearchParams): Promise<UnifiedJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) return [];

  const sectorDef = SECTORS.find((s) => s.label === params.sector) || SECTORS[0];
  const loc = buildLocationQuery(params.location);
  const dateOption = DATE_POSTED_OPTIONS.find((d) => d.jsearchValue === params.datePosted) || DATE_POSTED_OPTIONS[4];

  const url = new URL(`https://api.adzuna.com/v1/api/jobs/ca/search/${params.page}`);
  url.searchParams.set("app_id", appId);
  url.searchParams.set("app_key", appKey);
  url.searchParams.set("results_per_page", "20");
  url.searchParams.set("max_days_old", String(dateOption.adzunaMaxDays));

  if (sectorDef.jsearchKeywords) {
    const firstKeyword = sectorDef.jsearchKeywords.split(" OR ")[0].trim();
    url.searchParams.set("what", firstKeyword);
  }
  if (loc.adzuna) {
    url.searchParams.set("where", loc.adzuna);
  }
  if (sectorDef.adzunaCategory) {
    url.searchParams.set("category", sectorDef.adzunaCategory);
  }

  try {
    const res = await fetch(url.toString());
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`Adzuna API ${res.status}: ${errText.slice(0, 300)}`);
      return [];
    }
    const data = await res.json();
    return (data.results || []).map(normaliseAdzunaJob);
  } catch (err) {
    console.error("Adzuna API error:", err);
    return [];
  }
}

export function mergeAndSort(
  jsearchJobs: UnifiedJob[],
  adzunaJobs: UnifiedJob[],
  employmentTypeFilter: string[],
): { jobs: UnifiedJob[]; total: number } {
  let merged = deduplicateJobs([...jsearchJobs, ...adzunaJobs]);

  if (employmentTypeFilter.includes("REMOTE")) {
    merged = merged.filter((j) => j.isRemote);
  }

  merged.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());

  return { jobs: merged, total: merged.length };
}
