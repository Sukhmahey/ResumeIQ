import {
  JDAnalysisResult,
  MultiSectorAssessment,
  ProposedResume,
} from "@/types/analysis";
import { UserProfile } from "@/types/profile";

function formatLocation(profile: UserProfile): string {
  return [profile.city, profile.province, profile.country]
    .filter(Boolean)
    .join(", ");
}

function formatProfileForPrompt(profile: UserProfile): string {
  const workBlock =
    profile.workExperience.length > 0
      ? profile.workExperience
          .map(
            (w) =>
              `  Company: ${w.company}
  Role: ${w.role}${w.city || w.country ? `\n  Location: ${[w.city, w.country].filter(Boolean).join(", ")}` : ""}
  Dates: ${w.startDate} — ${w.current ? "Present" : w.endDate || "N/A"}
  Bullets:${w.bullets.length > 0 ? w.bullets.map((b) => `\n    - ${b}`).join("") : " None"}`,
          )
          .join("\n\n")
      : "  None";

  const eduBlock =
    profile.education.length > 0
      ? profile.education
          .map(
            (e) =>
              `  ${e.degree} in ${e.field} — ${e.institution}${e.city || e.country ? ` (${[e.city, e.country].filter(Boolean).join(", ")})` : ""}${e.startDate || e.endDate ? `\n  Dates: ${e.startDate || "N/A"} — ${e.endDate || "N/A"}` : ""} (${e.graduationYear})${e.gpa?.trim() ? `, GPA: ${e.gpa.trim()}` : ""}`,
          )
          .join("\n")
      : "  None";

  const projBlock =
    profile.projects.length > 0
      ? profile.projects
          .map(
            (p) =>
              `  ${p.name}${p.description ? `: ${p.description}` : ""}
  Tech: ${p.techStack.join(", ")}${(p.bullets ?? []).length > 0 ? `\n  Bullets:${p.bullets.map((b) => `\n    - ${b}`).join("")}` : ""}${p.url ? `\n  URL: ${p.url}` : ""}`,
          )
          .join("\n\n")
      : "  None";

  const certBlock =
    profile.certifications.length > 0
      ? profile.certifications
          .map((c) => `  ${c.name} — ${c.issuer} (${c.year})`)
          .join("\n")
      : "  None";

  return `Name: ${profile.fullName}
Email: ${profile.email}
Phone: ${profile.phone || "N/A"}
Location: ${formatLocation(profile) || "N/A"}
LinkedIn: ${profile.linkedin || "N/A"}
GitHub: ${profile.github || "N/A"}
Portfolio: ${profile.portfolio || "N/A"}
Summary: ${profile.summary || "None provided"}

Skills: ${profile.skills.length > 0 ? profile.skills.join(", ") : "None listed"}

Work Experience:
${workBlock}

Education:
${eduBlock}

Projects:
${projBlock}

Certifications:
${certBlock}`;
}

function formatResumeForPrompt(resume: ProposedResume): string {
  const resumeWork =
    resume.workExperience.length > 0
      ? resume.workExperience
          .map(
            (w) =>
              `  Company: ${w.company}
  Role: ${w.role}${w.city || w.country ? `\n  Location: ${[w.city, w.country].filter(Boolean).join(", ")}` : ""}
  Dates: ${w.startDate} — ${w.current ? "Present" : w.endDate || "N/A"}
  Bullets:${w.bullets.length > 0 ? w.bullets.map((b) => `\n    - ${b}`).join("") : " None"}`,
          )
          .join("\n\n")
      : "  None";

  const resumeEdu =
    resume.education.length > 0
      ? resume.education
          .map(
            (e) =>
              `  ${e.degree} in ${e.field} — ${e.institution}${e.city || e.country ? ` (${[e.city, e.country].filter(Boolean).join(", ")})` : ""}${e.startDate || e.endDate ? `\n  Dates: ${e.startDate || "N/A"} — ${e.endDate || "N/A"}` : ""} (${e.graduationYear})${e.gpa?.trim() ? `, GPA: ${e.gpa.trim()}` : ""}`,
          )
          .join("\n")
      : "  None";

  const resumeProj =
    resume.projects.length > 0
      ? resume.projects
          .map(
            (p) =>
              `  ${p.name}${p.description ? `: ${p.description}` : ""}
  Tech: ${p.techStack.join(", ")}${(p.bullets ?? []).length > 0 ? `\n  Bullets:${p.bullets.map((b) => `\n    - ${b}`).join("")}` : ""}${p.url ? `\n  URL: ${p.url}` : ""}`,
          )
          .join("\n\n")
      : "  None";

  const resumeCert =
    resume.certifications.length > 0
      ? resume.certifications
          .map((c) => `  ${c.name} — ${c.issuer} (${c.year})`)
          .join("\n")
      : "  None";

  return `Summary: ${resume.summary || "None"}

Skills: ${resume.skills.length > 0 ? resume.skills.join(", ") : "None"}

Work Experience (${resume.workExperience.length} entries):
${resumeWork}

Education:
${resumeEdu}

Projects:
${resumeProj}

Certifications:
${resumeCert}`;
}

// ─────────────────────────────────────────────
// CALL 1 — JD Deep Analysis
// ─────────────────────────────────────────────
export function buildJDAnalysisPrompt(jobDescription: string): string {
  return `You are an expert ATS analyst. Your ONLY job is to analyze this job description and extract structured intelligence. Do NOT write a resume. Do NOT score anything. Just analyze the JD thoroughly.

═══════════════════════════════════════
JOB DESCRIPTION
═══════════════════════════════════════
${jobDescription}

═══════════════════════════════════════
ANALYSIS INSTRUCTIONS
═══════════════════════════════════════

1. KEYWORD EXTRACTION AND CLASSIFICATION
Extract every meaningful term from the JD and classify:
  - required: terms from "must have", "required", "essential", minimum qualifications sections
  - preferred: terms from "nice to have", "preferred", "bonus", "ideally" sections
  - implicit: industry-standard terms strongly implied by the role but not explicitly stated (e.g., a "Senior React Engineer" role implicitly requires JavaScript, Git, REST APIs)

IMPORTANT: implicit keywords are used for resume WRITING (to include relevant skills) but NOT for scoring.
Only required + preferred keywords count toward the ATS score. This matches how real ATS systems work.

For each keyword, use the EXACT phrasing from the JD. Include both acronym and full form if present.

2. SOFT SKILLS
Extract all soft skills explicitly mentioned: communication, leadership, collaboration, problem-solving, etc.

3. ACTION VERBS
Extract specific verbs from the responsibilities section: architected, spearheaded, led, optimized, etc.

4. CRITICAL COVERAGE SET
Rank all keywords by importance (required > preferred > implicit, frequency in JD, centrality to role).
Select the TOP 10 most important keywords. These are the ones the resume MUST contain to pass the ATS threshold.

5. KNOCKOUT CRITERIA
Identify binary pass/fail requirements: minimum degree, minimum years of experience, required certifications, required location/work authorization.

6. CULTURE SIGNALS
Any language revealing what the company values: "move fast", "data-driven", "customer obsessed", "ownership mentality", etc.

═══════════════════════════════════════
OUTPUT FORMAT (strict JSON)
═══════════════════════════════════════
Return ONLY valid JSON. No markdown, no explanation.

{
  "jobTitle": "exact job title from JD",
  "companyName": "hiring company or organization name from the posting (header, About, or employer line), or empty string if not stated",
  "seniorityLevel": "junior|mid|senior|lead|principal",
  "industry": "industry or domain",
  "keywords": {
    "required": ["exact terms from must-have/required sections"],
    "preferred": ["exact terms from nice-to-have/preferred sections"],
    "implicit": ["industry-standard terms implied by the role"]
  },
  "softSkills": ["communication", "leadership", "collaboration", "..."],
  "actionVerbs": ["architected", "led", "optimized", "..."],
  "criticalCoverageSet": ["top 10 most important keywords that MUST be in the resume"],
  "knockoutCriteria": ["Bachelor's degree in CS or related field", "5+ years experience", "..."],
  "cultureSignals": ["move fast", "data-driven", "..."]
}

Be thorough. Every keyword you miss here will be missed in the resume. This output governs the entire pipeline.`;
}

// ─────────────────────────────────────────────
// CALL 1.5 — Multi-Sector Profile Relevance & Tailoring Plan
// ─────────────────────────────────────────────
export function buildMultiSectorAssessmentPrompt(
  profile: UserProfile,
  jdAnalysis: JDAnalysisResult,
  jobDescription: string,
  isTechJob = true,
): string {
  const profileText = formatProfileForPrompt(profile);

  return `You are a strategic resume consultant. Your ONLY job is to assess each work experience in the candidate's profile against the TARGET JOB and produce a tailoring plan. Do NOT write the full resume yet.

═══════════════════════════════════════
TARGET JOB (from JD analysis)
═══════════════════════════════════════
Job title: ${jdAnalysis.jobTitle}
Industry / sector: ${jdAnalysis.industry}
Seniority: ${jdAnalysis.seniorityLevel}
Critical keywords: ${jdAnalysis.criticalCoverageSet.join(", ")}
Required: ${jdAnalysis.keywords.required.join(", ")}
Preferred: ${jdAnalysis.keywords.preferred.join(", ")}

═══════════════════════════════════════
JOB DESCRIPTION
═══════════════════════════════════════
${jobDescription}

═══════════════════════════════════════
CANDIDATE PROFILE
═══════════════════════════════════════
${profileText}

═══════════════════════════════════════
RULES — Multi-Sector Intelligence
═══════════════════════════════════════

1. SECTOR PROXIMITY (per experience)
   - direct: same industry and same function → always valuable
   - adjacent: different industry, same function type (e.g. logistics ↔ warehouse)
   - transferable: overlapping skills but different industry (e.g. retail supervision → team lead)
   - unrelated: different industry AND function → usually exclude or one_line

2. KEYWORD OVERLAP (0–10 per experience)
   How many JD required/preferred keywords can be HONESTLY embedded in this role's bullets?

3. RECENCY
   Recent roles matter more. Very old short roles (e.g. 3 months, 8 years ago) should be excluded unless they prove a critical skill.

${isTechJob ? `4. MAXIMUM 3 "full" EXPERIENCES on the final resume
   Pick the THREE best experiences for THIS JD by: proximity × keyword potential × recency.
   Others: use "exclude" OR "one_line" (still must have at least 3 bullets tailored to JD — all included experiences need bullets).` : `4. NON-TECH JOB — INCLUDE ALL NON-TECH EXPERIENCES
   This is a NON-TECH role. Include ALL work experiences that are NOT purely tech/software roles.
   - Any experience in retail, warehouse, logistics, food service, customer service, admin, labour, driving, healthcare, hospitality, construction, manufacturing, etc. should be includeMode "full".
   - ONLY exclude experiences that are purely tech/IT/software (e.g. Software Developer, Web Developer, DevOps Engineer, Data Scientist, QA Engineer, IT Administrator).
   - There is NO cap on the number of "full" experiences for non-tech jobs — include as many relevant ones as the candidate has.
   - Even roles that seem unrelated to the specific JD should be included as "full" if they are non-tech, because they demonstrate general work ethic and transferable skills.`}

5. TITLE REFRAMING (honest only)
   - tier1_synonym: same role, employer dialect (e.g. Warehouse Associate → Warehouse Operative)
   - tier2_functional: title reflects duties actually done (supported by bullets)
   - parenthetical: keep original title + add (JD keywords) e.g. "Warehouse Associate (Logistics & Production)"
   - none: keep original title
   NEVER tier3: no promotion to a different function or seniority the duties do not support.

6. BULLETS
   For each "full" experience, list which ORIGINAL bullet texts to KEEP (will be translated to JD language) and which to SUPPRESS (sector-specific, no transfer).
   Bullets in bulletsToKeep must be EXACT text from the profile.

7. CAREER CHANGE
   If no direct sector match, set careerChangeOrTransition true and summaryFramingNote on how the summary should frame transferable strengths.

═══════════════════════════════════════
OUTPUT (strict JSON)
═══════════════════════════════════════
Return ONLY valid JSON. Include ONE experiencePlan for EVERY work experience in the profile (match company + originalRole exactly).

{
  "targetSector": "<sector of target role>",
  "jdJobTitleVariants": ["<variants from JD>"],
  "careerChangeOrTransition": false,
  "careerChangeNote": "<or null>",
  "summaryFramingNote": "<guidance for summary writer>",
  "experiencePlans": [
    {
      "company": "<exact from profile>",
      "originalRole": "<exact from profile>",
      "startDate": "<from profile>",
      "endDate": "<from profile>",
      "current": false,
      "proximity": "direct|adjacent|transferable|unrelated",
      "keywordOverlapScore": 7,
      "includeMode": "full|one_line|exclude",
      "recommendedTitle": "<for resume line>",
      "titleReframeTier": "none|tier1_synonym|tier2_functional|parenthetical",
      "titleReframeReason": "<short>",
      "parentheticalJDKeywords": "<if parenthetical>",
      "bulletsToKeep": ["<exact bullet from profile>", "..."],
      "bulletsToSuppress": [{ "text": "<exact bullet>", "reason": "<why>" }]
    }
  ]
}

${isTechJob ? `Ensure at most 3 plans have includeMode "full". At least one "full" if any experience exists.` : `NON-TECH JOB: Include ALL non-tech experiences as "full". Only exclude purely tech/software roles. There is NO cap on the number of "full" experiences.`}`;
}

/** Fallback if multi-sector AI call fails — newest 3 roles full detail, rest excluded */
export function buildDefaultMultiSectorAssessment(
  profile: UserProfile,
  jdAnalysis: JDAnalysisResult,
): MultiSectorAssessment {
  const sorted = [...profile.workExperience].sort((a, b) =>
    (b.startDate || "").localeCompare(a.startDate || ""),
  );
  const top3Keys = new Set(
    sorted.slice(0, 3).map((w) => `${w.company}|${w.role}|${w.startDate}`),
  );

  const experiencePlans = profile.workExperience.map((w) => {
    const key = `${w.company}|${w.role}|${w.startDate}`;
    const full = top3Keys.has(key);
    return {
      company: w.company,
      originalRole: w.role,
      startDate: w.startDate,
      endDate: w.endDate ?? "",
      current: w.current,
      proximity: "direct" as const,
      keywordOverlapScore: 5,
      includeMode: full ? ("full" as const) : ("exclude" as const),
      recommendedTitle: w.role,
      titleReframeTier: "none" as const,
      titleReframeReason: full ? undefined : "Fallback: not in top 3 by recency",
      bulletsToKeep: full ? [...w.bullets] : [],
      bulletsToSuppress: [],
    };
  });

  return {
    targetSector: jdAnalysis.industry,
    jdJobTitleVariants: [jdAnalysis.jobTitle],
    careerChangeOrTransition: false,
    summaryFramingNote: undefined,
    experiencePlans,
  };
}

// ─────────────────────────────────────────────
// CALL 2 — Resume Construction
// ─────────────────────────────────────────────
export function buildResumeConstructionPrompt(
  profile: UserProfile,
  jdAnalysis: JDAnalysisResult,
  jobDescription: string,
  multiSector: MultiSectorAssessment,
  isTechJob = true,
): string {
  const profileText = formatProfileForPrompt(profile);
  const criticalKeywords = jdAnalysis.criticalCoverageSet.join(", ");
  const requiredKeywords = jdAnalysis.keywords.required.join(", ");
  const preferredKeywords = jdAnalysis.keywords.preferred.join(", ");
  const softSkills = jdAnalysis.softSkills.join(", ");
  const actionVerbs = jdAnalysis.actionVerbs.join(", ");

  const techNonTechRules = isTechJob
    ? `
JOB TYPE: TECH
  - This is a TECH/IT/SOFTWARE role.
  - Include projects and certifications from the profile — they are highly relevant.
  - Focus on tech-related work experiences (software developer, engineer, IT, data, QA, DevOps, etc.).
  - If the candidate has non-tech work experiences, include them only if they demonstrate transferable skills for the tech role.
  - Include GitHub and portfolio links in contact info.`
    : `
JOB TYPE: NON-TECH
  - This is a NON-TECH role (retail, warehouse, logistics, admin, customer service, etc.).
  - Do NOT include projects section — output an empty array for projects: [].
  - Do NOT include certifications section — output an empty array for certifications: [].
  - For skills: only include skills relevant to the non-tech role (e.g. customer service, inventory management, forklift operation, team leadership, scheduling, cash handling, POS systems, safety compliance, etc.). Exclude purely tech skills like programming languages and frameworks.
  - INCLUDE ALL non-tech work experiences from the profile. There is NO limit on the number of experiences for non-tech jobs.
  - Only EXCLUDE purely tech/software roles (e.g. Software Developer, Web Developer, DevOps Engineer). All other roles (retail, warehouse, food service, labour, admin, customer service, driving, etc.) MUST be included with full bullets.
  - Do NOT include GitHub or portfolio links — these are irrelevant for non-tech roles.`;

  return `You are an expert ATS resume writer. Your ONLY job is to construct an ATS-optimized resume from the candidate's profile, targeting the specific job. Do NOT score anything. Just write the best possible resume.

═══════════════════════════════════════
JD INTELLIGENCE (pre-analyzed)
═══════════════════════════════════════
Job Title: ${jdAnalysis.jobTitle}
Seniority: ${jdAnalysis.seniorityLevel}
Industry: ${jdAnalysis.industry}

CRITICAL COVERAGE SET (these 10 keywords MUST appear in the resume):
${criticalKeywords}

Required Keywords: ${requiredKeywords}
Preferred Keywords: ${preferredKeywords}
Soft Skills to weave in: ${softSkills}
Action Verbs to use: ${actionVerbs}
Culture Signals: ${jdAnalysis.cultureSignals.join(", ") || "None"}

═══════════════════════════════════════
JOB TYPE CLASSIFICATION
═══════════════════════════════════════
${techNonTechRules}

═══════════════════════════════════════
MULTI-SECTOR TAILORING PLAN (you MUST follow this exactly)
═══════════════════════════════════════
${JSON.stringify(multiSector, null, 2)}

Rules from the plan:
- Include ONLY experiences with includeMode "full" or "one_line". NEVER include "exclude".
${isTechJob ? `- Maximum 3 experiences with full bullet sections. Order: most relevant/recency first.` : `- NON-TECH: Include ALL experiences marked as "full" in the plan — there is NO maximum limit.`}
- For "full": use recommendedTitle (and parenthetical if tier is parenthetical). Rewrite ONLY bullets whose original text is in bulletsToKeep — translate to JD vocabulary and action verbs. Drop suppressed content.
- For "one_line": output entry with recommendedTitle, company, dates from plan, and at least 3 bullets tailored to the JD. Even secondary roles must have meaningful bullets.
- If careerChangeOrTransition, follow summaryFramingNote in the professional summary.

═══════════════════════════════════════
CANDIDATE PROFILE (source of truth)
═══════════════════════════════════════
${profileText}

═══════════════════════════════════════
JOB DESCRIPTION (for context)
═══════════════════════════════════════
${jobDescription}

═══════════════════════════════════════
RESUME CONSTRUCTION RULES
═══════════════════════════════════════

PROFESSIONAL SUMMARY — Use this EXACT 4-sentence structure. All 4 sentences are MANDATORY.

  SENTENCE 1 — Identity + Technical Foundation (10-15 words):
    "[Adjective] [${jdAnalysis.jobTitle}] with [experience/education background] in [2-3 core technologies from critical coverage set]."

  SENTENCE 2 — Achievement or Evidence (10-15 words):
    "[Action verb] [specific project/achievement from profile with quantified metric or concrete outcome]."
    If no work experience, use a project or academic achievement.

  SENTENCE 3 — JD Keyword Integration (10-15 words):
    "Proficient in [3-4 additional keywords from critical coverage set not yet mentioned], with expertise in [domain from JD]."

  SENTENCE 4 — Soft Skills + Value Proposition (10-15 words):
    "Proven ability to [soft skill], [soft skill], and [soft skill] in [team/environment context from JD]."

  RULES:
    - No candidate name in the summary
    - No "0 years of experience" or low numbers
    - No filler phrases ("highly motivated", "seeking opportunity")
    - 4 sentences × 10-15 words = 40-60 words MINIMUM. If under 40 words, ADD more detail.
    - Soft skills from JD go HERE, not in the skills list

SKILLS SECTION:
  - Include ALL tech skills from the profile that match any JD keyword (required, preferred, or implicit)
  - Tech skills ONLY — no soft skills in this list
  - Order by relevance to the JD (critical coverage set first)
  - Include BOTH acronym and full form: "CI/CD (Continuous Integration/Continuous Deployment)"
  - Do NOT add skills the candidate does not have in their profile

WORK EXPERIENCE:
  - Follow the MULTI-SECTOR TAILORING PLAN above — do not include excluded roles
  - EVERY included work experience MUST have AT LEAST 3 bullet points. No exceptions.
  - "full" entries: 3–5 bullets each. Translate duties per plan; use JD action verbs; at least 60% of bullets with a number
  - "one_line" entries: ALSO must have at least 3 bullets. Rewrite the role's responsibilities using JD keywords and action verbs. Even brief or older roles must have 3 meaningful bullets that resonate with the job description.
  - ALL bullets must be tailored to the job description — use JD keywords, action verbs, and industry language. Every bullet should demonstrate relevance to the target role.
  - Use recommendedTitle from plan (not necessarily originalRole). Company and dates must match profile.
  - NEVER fabricate duties the candidate did not do. NEVER add Tier-3 title inflation.
  - Flag inferred quantities in reframingTransparency.inferredQuantifications
${!isTechJob ? `  - NON-TECH JOB: Include ALL non-tech work experiences — there is NO limit. Only exclude purely tech/software development roles. Every retail, warehouse, food service, admin, labour, customer service, driving, hospitality, manufacturing, etc. role MUST be included with 3+ bullets.` : ""}

PROJECTS:${isTechJob ? `
  - Include ALL projects from the profile
  - Each project description MUST cover 3–4 key points aligned with JD keywords
  - Embed JD keywords naturally in descriptions
  - List tech stack using exact JD phrasing where technology overlaps` : `
  - NON-TECH JOB: Output "projects": [] — do NOT include projects.`}

EDUCATION & CERTIFICATIONS:
  - EDUCATION (NON-NEGOTIABLE): The "education" array MUST list EVERY education entry from the candidate profile above — same count, same order. Do NOT omit any degree, diploma, certificate program, or school because it seems unrelated to the job. Copy institution, degree, field, dates, graduation year, GPA, city, and country from the profile. Missing a profile education entry is invalid output.
  ${isTechJob ? `- Include ALL certifications from the profile, unchanged` : `- NON-TECH JOB: Output "certifications": [] — do NOT include certifications.`}

KEYWORD DISTRIBUTION:
  Each keyword from the critical coverage set should appear 2–3 times across different sections:
    1× in summary, 1× in skills, 1× in experience bullets
  Once a keyword appears 2-3 times across sections, it is "saturated" — do not force it again.

═══════════════════════════════════════
OUTPUT FORMAT (strict JSON)
═══════════════════════════════════════
Return ONLY valid JSON. No markdown, no explanation.

{
  "proposedResume": {
    "summary": "<40-60 words, 4 mandatory sentences, no name, no filler>",
    "skills": ["<tech skills ordered by JD relevance, both forms where applicable>"],
    "workExperience": [
      {
        "company": "<from profile>",
        "role": "<recommendedTitle from tailoring plan>",
        "startDate": "<YYYY-MM>",
        "endDate": "<YYYY-MM or empty if current>",
        "current": false,
        "bullets": ["<3-5 bullets — EVERY experience MUST have at least 3 bullets, tailored to JD>"]
      }
    ],
    "education": [
      { "institution": "<from profile>", "degree": "<from profile>", "field": "<from profile>", "graduationYear": "<YYYY>", "gpa": "<from profile or empty>" }
    ],
    "projects": [
      { "name": "<from profile>", "description": "<3-4 key points with JD keywords>", "techStack": ["<JD phrasing>"], "url": "<from profile or empty>" }
    ],
    "certifications": [
      { "name": "<from profile>", "issuer": "<from profile>", "year": "<from profile>" }
    ]
  },
  "keywordsCovered": ["<critical coverage keywords embedded>"],
  "reframingTransparency": {
    "titleChanges": [{ "company": "", "originalTitle": "", "newTitle": "", "tier": "", "reason": "" }],
    "bulletPairs": [{ "company": "", "original": "", "proposed": "" }],
    "suppressedBullets": [{ "company": "", "bullet": "", "reason": "" }],
    "inferredQuantifications": [{ "context": "", "note": "verify with candidate" }],
    "excludedExperiences": [{ "role": "", "company": "", "reason": "" }]
  }
}

CRITICAL:
- The summary MUST be 4 full sentences totaling 40-60 words. COUNT THEM. If under 40, rewrite.
- NEVER invent companies, degrees, or new jobs not in the profile.
- education[] MUST have exactly as many entries as the profile's education section — never fewer. Never drop education for JD fit.
- EVERY included work experience must have AT LEAST 3 bullet points. There are NO exceptions — not even for "one_line" mode. All bullets must resonate with the job description.
- Every bullet must start with an action verb.
- reframingTransparency must list every title change, bullet rewrite, suppression, exclusion, and any inferred metric.`;
}

// ─────────────────────────────────────────────
// ONE-SHOT — JD analysis + tailoring + resume construction in a single call
// ─────────────────────────────────────────────
export function buildOneShotAnalysisPrompt(
  profile: UserProfile,
  jobDescription: string,
  isTechJob = true,
): string {
  const profileText = formatProfileForPrompt(profile);

  const techNonTechRules = isTechJob
    ? `JOB TYPE: TECH — include projects and certifications; focus on tech-relevant roles; include GitHub/portfolio links. Max 3 "full" work experiences (most relevant/recent first).`
    : `JOB TYPE: NON-TECH — output "projects": [] and "certifications": []; include ONLY non-tech skills; include ALL non-tech work experiences (no limit); exclude only purely tech/software roles; do NOT reference GitHub/portfolio.`;

  return `You are an expert ATS analyst AND resume writer. In a SINGLE response you will (1) analyze the job description, (2) decide how to tailor the candidate's experience, and (3) construct an ATS-optimized resume. Return ONLY valid JSON — no markdown, no explanation, no code fences.

═══════════════════════════════════════
JOB DESCRIPTION
═══════════════════════════════════════
${jobDescription}

═══════════════════════════════════════
CANDIDATE PROFILE (source of truth — never fabricate beyond this)
═══════════════════════════════════════
${profileText}

═══════════════════════════════════════
JOB TYPE
═══════════════════════════════════════
${techNonTechRules}

═══════════════════════════════════════
STEP 1 — JD ANALYSIS
═══════════════════════════════════════
- Extract keywords and classify as required / preferred / implicit (use exact JD phrasing).
- Pick the TOP 10 most important keywords (criticalCoverageSet) the resume MUST contain.
- Note seniority, industry, soft skills, and action verbs.

═══════════════════════════════════════
STEP 2 — TAILORING (honest only)
═══════════════════════════════════════
- Rank each work experience by relevance (industry proximity × keyword overlap × recency).
- ${isTechJob ? `Choose at most 3 experiences to feature in full; the rest may be excluded.` : `Include ALL non-tech experiences; exclude only purely tech/software roles.`}
- Reframe titles ONLY where duties support it (synonym / functional / parenthetical). NEVER inflate seniority or invent a different function.

═══════════════════════════════════════
STEP 3 — RESUME CONSTRUCTION RULES
═══════════════════════════════════════
PROFESSIONAL SUMMARY: exactly 4 sentences, 40–60 words total, no candidate name, no filler. Weave in JD title + critical keywords + soft skills.
SKILLS: only skills the candidate actually has that match JD keywords; order by JD relevance; tech skills only (no soft skills in this list).
WORK EXPERIENCE: every included role MUST have at least 3 bullets, each starting with an action verb, tailored to the JD, ≥60% containing a number. Company and dates must match the profile exactly; use the reframed title.
EDUCATION (NON-NEGOTIABLE): include EVERY education entry from the profile — same count, copy institution/degree/field/graduationYear/gpa. Never drop education.
PROJECTS / CERTIFICATIONS: ${isTechJob ? `include all from the profile, embedding JD keywords in project descriptions.` : `output empty arrays [].`}
NEVER invent companies, degrees, jobs, or duties not present in the profile.

═══════════════════════════════════════
OUTPUT FORMAT (strict JSON)
═══════════════════════════════════════
{
  "jobTitle": "exact job title from JD",
  "companyName": "hiring company from the posting, or empty string",
  "seniorityLevel": "junior|mid|senior|lead|principal",
  "industry": "industry or domain",
  "keywords": { "required": ["..."], "preferred": ["..."], "implicit": ["..."] },
  "criticalCoverageSet": ["top 10 keywords the resume MUST contain"],
  "proposedResume": {
    "summary": "<40-60 words, 4 sentences, no name>",
    "skills": ["<tech skills ordered by JD relevance>"],
    "workExperience": [
      { "company": "<from profile>", "role": "<reframed title>", "startDate": "<YYYY-MM>", "endDate": "<YYYY-MM or empty if current>", "current": false, "bullets": ["<3-5 JD-tailored bullets>"] }
    ],
    "education": [
      { "institution": "<from profile>", "degree": "<from profile>", "field": "<from profile>", "graduationYear": "<YYYY>", "gpa": "<from profile or empty>" }
    ],
    "projects": [
      { "name": "<from profile>", "description": "<JD-aligned>", "techStack": ["<JD phrasing>"], "url": "<from profile or empty>" }
    ],
    "certifications": [
      { "name": "<from profile>", "issuer": "<from profile>", "year": "<from profile>" }
    ]
  },
  "reframingTransparency": {
    "titleChanges": [{ "company": "", "originalTitle": "", "newTitle": "", "tier": "", "reason": "" }],
    "bulletPairs": [{ "company": "", "original": "", "proposed": "" }],
    "suppressedBullets": [{ "company": "", "bullet": "", "reason": "" }],
    "inferredQuantifications": [{ "context": "", "note": "verify with candidate" }],
    "excludedExperiences": [{ "role": "", "company": "", "reason": "" }]
  }
}

CRITICAL:
- Summary MUST be 4 full sentences totaling 40-60 words.
- education[] MUST include every profile education entry — never fewer.
- Every included work experience MUST have at least 3 action-verb bullets tailored to the JD.
- Return ONLY the JSON object.`;
}

// ─────────────────────────────────────────────
// CALL 3 — Scoring + Suggestions
// ─────────────────────────────────────────────
export function buildScoringPrompt(
  profile: UserProfile,
  proposedResume: ProposedResume,
  jdAnalysis: JDAnalysisResult,
  jobDescription: string,
  previousScores?: {
    overall: number;
    keywordMatch: number;
    experienceRelevance: number;
    skillsAlignment: number;
    educationFit: number;
  },
): string {
  const resumeText = formatResumeForPrompt(proposedResume);
  const profileSkills =
    profile.skills.length > 0 ? profile.skills.join(", ") : "None";

  const prevScoreBlock = previousScores
    ? `
═══════════════════════════════════════
PREVIOUS SCORES (before user's latest edits)
═══════════════════════════════════════
  Overall: ${previousScores.overall} | Keyword: ${previousScores.keywordMatch} | Experience: ${previousScores.experienceRelevance} | Skills: ${previousScores.skillsAlignment} | Education: ${previousScores.educationFit}

The user has ADDED content since these scores. Score the resume on its own merit using the counting method below.
`
    : "";

  return `You are an ATS scoring engine. Your ONLY job is to score this resume against the JD, then generate suggestions. Do NOT modify the resume.
${prevScoreBlock}
═══════════════════════════════════════
JD KEYWORD ANALYSIS (pre-analyzed)
═══════════════════════════════════════
Job Title: ${jdAnalysis.jobTitle}
Required Keywords (score these): ${jdAnalysis.keywords.required.join(", ")}
Preferred Keywords (score these): ${jdAnalysis.keywords.preferred.join(", ")}
Implicit Keywords (for resume writing only — do NOT count these in scoring): ${jdAnalysis.keywords.implicit.join(", ")}
Critical Coverage Set: ${jdAnalysis.criticalCoverageSet.join(", ")}
Knockout Criteria: ${jdAnalysis.knockoutCriteria.join("; ")}

SCORING NOTE: Only required + preferred keywords count toward keywordMatch, experienceRelevance, and skillsAlignment. Implicit keywords are NOT scored.

═══════════════════════════════════════
RESUME TO SCORE — READ EVERY SECTION
═══════════════════════════════════════
${resumeText}

═══════════════════════════════════════
JOB DESCRIPTION
═══════════════════════════════════════
${jobDescription}

═══════════════════════════════════════
CANDIDATE'S ACTUAL PROFILE (for truthfulness checks)
═══════════════════════════════════════
Skills in profile: ${profileSkills}

═══════════════════════════════════════
STRICT ATS SCORING MODEL — MATCH REAL ATS BEHAVIOR
═══════════════════════════════════════
Score like a DUMB machine parser (Workday, Taleo, iCIMS). No generosity. No bonuses.
Real ATS systems do exact string matching and binary counting. Replicate that.

Overall = (keywordMatch × 0.40) + (experienceRelevance × 0.25) + (skillsAlignment × 0.25) + (educationFit × 0.10)

── keywordMatch (40%) — STRICT EXACT MATCHING ──
  1. Use ONLY the required + preferred keywords listed above. Do NOT add implicit keywords to the count.
  2. For EACH keyword, do a STRICT case-insensitive text search across the entire resume:
     - EXACT MATCH ONLY: "machine learning" does NOT match "ML". "JavaScript" does NOT match "JS". They are separate keywords.
     - Found ANYWHERE in resume (any section) → counts as matched
     - NOT found → 0
     - No bonus for appearing in multiple sections. No placement multiplier. Binary: found or not found.
  3. keywordMatch = (matched_keywords ÷ total_keywords) × 100
     where total_keywords = count of required + count of preferred (equal weight — do NOT double-weight required here)
  CALIBRATION: 15/20 keywords found → 75. 12/20 → 60. 18/20 → 90. This must be STRICT.

── experienceRelevance (25%) — KEYWORD DENSITY IN BULLETS ──
  1. Count how many UNIQUE required keywords appear in work experience bullet points specifically (not summary, not skills)
  2. experienceRelevance = (unique_required_keywords_in_bullets ÷ total_required_keywords) × 100
  3. No bonuses. No title match bonus. No recency bonus. Just keyword presence in bullets.
  CALIBRATION: If JD has 15 required keywords and 10 appear in bullets → 67. If 12 → 80. If 8 → 53.

── skillsAlignment (25%) — SKILLS SECTION MATCH ──
  1. Count required keywords from JD that appear in the resume's SKILLS section specifically
  2. Count preferred keywords from JD that appear in the resume's SKILLS section
  3. skillsAlignment = ((found_required_in_skills ÷ total_required) × 80) + ((found_preferred_in_skills ÷ total_preferred) × 20)
  CALIBRATION: 8/10 required + 3/5 preferred in skills section → 76. 6/10 required → 48. 10/10 + 5/5 → 100.

── educationFit (10%) — BINARY CHECK ──
  - Exact degree + exact field match → 100
  - Exact degree + related field → 70
  - Any degree, unrelated → 40
  - No degree when required → 0
  - No degree requirement in JD → 100

VERIFY: overall MUST equal round(keywordMatch×0.40 + experienceRelevance×0.25 + skillsAlignment×0.25 + educationFit×0.10).

ANTI-INFLATION RULES:
  - Do NOT give credit for synonyms unless BOTH forms explicitly appear in the resume
  - Do NOT count implicit/assumed keywords — only keywords explicitly in the JD
  - Do NOT add bonuses for keyword distribution, placement, or frequency
  - If a keyword is missing, it scores 0 — no partial credit
  - The score should match what Indeed, LinkedIn, or Jobscan would produce within 3-5%

═══════════════════════════════════════
SUGGESTION RULES — PROFILE-ONLY (NO FAKE CONTENT)
═══════════════════════════════════════
Return 8–12 suggestions. ALL from the candidate's ACTUAL profile. NEVER invent content.

Required coverage:
  1. ONE "rewrite_summary" — 40-60 words, 4 sentences, no name, JD title + keywords + soft skills. Priority: HIGH.
  2. MULTIPLE "add_skill" — skills from profile matching JD not already in resume. Include BOTH technical AND non-technical skills (e.g. project management, customer service, inventory management, team leadership, data entry, scheduling). Match whatever the JD asks for. Priority: HIGH.
  3. MULTIPLE "improve_bullet" — bullet rewrites for each work experience with JD keywords. Priority: HIGH/MEDIUM.

Patch shapes:
  "rewrite_summary": { "field": "summary", "value": "full 40-60 word summary text" }
  "add_skill": { "field": "skills", "value": "SkillName" }
  "improve_bullet" / "add_keyword": { "field": "workBullet", "bulletPatch": { "company": "exact company", "originalBullet": "exact text from resume", "improvedBullet": "rewritten" } }

FORBIDDEN: add_experience, add_education, add_project, add_certification in suggestions.
FORBIDDEN: Any suggestion that removes, omits, or tells the candidate to delete education that exists in their profile. Education from the profile must remain on the resume.

═══════════════════════════════════════
SCORE TARGET ROADMAPS — FAKE/ASPIRATIONAL ALLOWED
═══════════════════════════════════════
Generate targets for 80%, 90%, ~100% (omit any already exceeded).
THIS is where fake content belongs: skills not in profile, fake experience, certifications, education.

Patch shapes by category:
  "skill": { "field": "skills", "value": "..." }
  "experience": { "field": "workExperience", "experiencePatch": { "company": "...", "role": "...", "startDate": "YYYY-MM", "endDate": "YYYY-MM", "current": false, "bullets": ["3-5 bullets"] } }
  "certification": { "field": "certification", "certificationPatch": { "name": "...", "issuer": "...", "year": "..." } }
  "education": { "field": "education", "educationPatch": { "institution": "...", "degree": "...", "field": "...", "graduationYear": "...", "gpa": "..." } }
  "project": { "field": "project", "projectPatch": { "name": "...", "description": "...", "techStack": ["..."], "url": "" } }
  "keyword": { "field": "workBullet", "bulletPatch": { "company": "...", "originalBullet": "exact from resume", "improvedBullet": "..." } }

═══════════════════════════════════════
OUTPUT FORMAT (strict JSON — do NOT include proposedResume)
═══════════════════════════════════════
{
  "scores": { "overall": <int>, "keywordMatch": <int>, "experienceRelevance": <int>, "skillsAlignment": <int>, "educationFit": <int> },
  "knockoutCriteria": [{ "criterion": "...", "met": true/false, "note": "..." }],
  "keywordClassification": { "required": ["..."], "preferred": ["..."], "implicit": ["..."] },
  "gapAnalysis": [{ "keyword": "...", "status": "present|weak|acquirable|absent", "section": "...", "note": "..." }],
  "matchedKeywords": ["every JD keyword found in the resume"],
  "missingKeywords": ["JD keywords NOT in the resume"],
  "missingSkills": ["JD skills not in resume"],
  "atsRedFlags": ["issues"],
  "suggestions": [{ "id": "s1", "type": "...", "priority": "...", "label": "...", "description": "...", "scoreImpact": <int>, "patch": { ... } }],
  "scoreTargets": [{ "target": 80, "gap": <int>, "items": [{ "action": "...", "category": "...", "impact": <int>, "achievable": false, "patch": { ... } }] }]
}

CRITICAL:
- Do NOT include "proposedResume" — handled separately.
- The resume is expected to include every education entry from the candidate profile. Do not penalize "extra" or seemingly unrelated education; do not suggest removing education.
- Score ALL ${proposedResume.workExperience.length} work experience entries.
- matchedKeywords must list EVERY keyword found ANYWHERE in the resume.
- overall MUST equal the weighted formula result.
- 8-12 suggestions minimum. Suggestions = profile-only. Score targets = aspirational allowed.
- Each scoreTarget's items must sum to at least the gap value.
- The "originalBullet" in any bulletPatch MUST exactly match a bullet from the resume.`;
}

// ─────────────────────────────────────────────
// COVER LETTER GENERATION
// ─────────────────────────────────────────────
export function buildCoverLetterPrompt(
  profile: UserProfile,
  jobDescription: string,
  jobTitle?: string,
  company?: string,
  isTechJob = true,
  resumeContext?: {
    summary: string;
    skills: string[];
    workExperience: { role: string; company: string; bullets: string[] }[];
    projects: { name: string; description?: string }[];
    certifications: { name: string; issuer: string }[];
  },
): string {
  const profileText = formatProfileForPrompt(profile);

  const resumeContentBlock = resumeContext
    ? `
═══════════════════════════════════════
PROPOSED RESUME CONTENT (use ONLY this — these are the sections included in the resume)
═══════════════════════════════════════
Summary: ${resumeContext.summary}

Skills: ${resumeContext.skills.length > 0 ? resumeContext.skills.join(", ") : "Not included"}

Work Experience:
${resumeContext.workExperience.length > 0 ? resumeContext.workExperience.map((w) => `  ${w.role} at ${w.company}\n${w.bullets.map((b) => `    - ${b}`).join("\n")}`).join("\n\n") : "  None included"}

Projects:
${resumeContext.projects.length > 0 ? resumeContext.projects.map((p) => `  ${p.name}${p.description ? `: ${p.description}` : ""}`).join("\n") : "  Not included"}

Certifications:
${resumeContext.certifications.length > 0 ? resumeContext.certifications.map((c) => `  ${c.name} — ${c.issuer}`).join("\n") : "  Not included"}

IMPORTANT: The cover letter must ONLY reference experiences, skills, projects, and certifications listed above. If a section says "Not included", do NOT mention it at all.`
    : "";

  const linkRules = isTechJob
    ? "  - For tech roles, you may reference the candidate's GitHub or portfolio if relevant"
    : "  - This is a NON-TECH role. Do NOT mention GitHub, portfolio, website links, or technical projects. Focus only on relevant work experience and transferable skills.";

  return `You are an expert career coach and professional cover letter writer. Write a polished, human-readable cover letter tailored to this specific job.

═══════════════════════════════════════
CANDIDATE PROFILE (background reference)
═══════════════════════════════════════
${profileText}
${resumeContentBlock}

═══════════════════════════════════════
JOB DESCRIPTION
═══════════════════════════════════════
${jobDescription}

${jobTitle ? `Job Title: ${jobTitle}` : ""}
${company ? `Company: ${company}` : ""}

═══════════════════════════════════════
COVER LETTER RULES
═══════════════════════════════════════

STRUCTURE (4 paragraphs, 250-400 words total):

PARAGRAPH 1 — OPENING (2-3 sentences):
  - State the exact position being applied for${company ? ` at ${company}` : ""}
  - Lead with a compelling hook — a specific achievement, passion statement, or industry insight
  - Show genuine enthusiasm for the role without being generic

PARAGRAPH 2 — RELEVANT EXPERIENCE (4-5 sentences):
  - Highlight 2-3 most relevant experiences from the PROPOSED RESUME that directly match the JD
  - Include specific achievements with metrics/numbers where available
  - Use industry-specific language from the job description naturally
  - Connect past accomplishments to what the role requires
  - ONLY reference work experiences that are included in the proposed resume

PARAGRAPH 3 — SKILLS & VALUE PROPOSITION (3-4 sentences):
  - Bridge the candidate's skills to the company's needs
  - Reference specific requirements from the JD and show how the candidate meets them
${isTechJob ? "  - Mention relevant technical skills, certifications, or tools if they are included in the resume" : "  - Focus on transferable skills like communication, teamwork, leadership, customer service, problem-solving"}
  - Demonstrate understanding of the role's challenges and how the candidate can solve them

PARAGRAPH 4 — CLOSING (2-3 sentences):
  - Express enthusiasm for contributing to the team/company
  - Include a clear call to action (interview request)
  - Professional sign-off

TONE & STYLE:
  - Professional but conversational — not robotic or overly formal
  - Confident without arrogance
  - Simple, clear sentences — avoid jargon-heavy or convoluted phrasing
  - Active voice throughout
  - NO clichés: avoid "I am writing to express my interest", "passionate team player", "hit the ground running"
  - Sound like a real human wrote it, not AI
  - Match the formality level of the job posting
${linkRules}

FORMATTING:
  - Do NOT include date, addresses, or "Dear Hiring Manager" — just the body paragraphs
  - Separate paragraphs with a blank line
  - End with: "Sincerely,\\n${profile.fullName}"

═══════════════════════════════════════
OUTPUT FORMAT
═══════════════════════════════════════
Return ONLY valid JSON:
{
  "coverLetter": "<the full cover letter text with \\n for line breaks>"
}

CRITICAL:
- 250-400 words (industry standard). COUNT THEM.
- NEVER fabricate experiences, skills, or achievements not in the profile or proposed resume.
- ONLY mention what is actually included in the proposed resume — if projects/certifications/skills are excluded, do NOT reference them.
- Every claim must be supported by the candidate's actual background.
- Make it compelling enough that a hiring manager reads it fully.`;
}

