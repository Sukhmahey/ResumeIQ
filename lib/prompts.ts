import { JDAnalysisResult, ProposedResume } from "@/types/analysis";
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
  Role: ${w.role}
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
              `  ${e.degree} in ${e.field} — ${e.institution} (${e.graduationYear})`,
          )
          .join("\n")
      : "  None";

  const projBlock =
    profile.projects.length > 0
      ? profile.projects
          .map(
            (p) =>
              `  ${p.name}: ${p.description}
  Tech: ${p.techStack.join(", ")}${p.url ? `\n  URL: ${p.url}` : ""}`,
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
  Role: ${w.role}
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
              `  ${e.degree} in ${e.field} — ${e.institution} (${e.graduationYear})`,
          )
          .join("\n")
      : "  None";

  const resumeProj =
    resume.projects.length > 0
      ? resume.projects
          .map(
            (p) =>
              `  ${p.name}: ${p.description}
  Tech: ${p.techStack.join(", ")}${p.url ? `\n  URL: ${p.url}` : ""}`,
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
// CALL 2 — Resume Construction
// ─────────────────────────────────────────────
export function buildResumeConstructionPrompt(
  profile: UserProfile,
  jdAnalysis: JDAnalysisResult,
  jobDescription: string,
): string {
  const profileText = formatProfileForPrompt(profile);
  const criticalKeywords = jdAnalysis.criticalCoverageSet.join(", ");
  const requiredKeywords = jdAnalysis.keywords.required.join(", ");
  const preferredKeywords = jdAnalysis.keywords.preferred.join(", ");
  const softSkills = jdAnalysis.softSkills.join(", ");
  const actionVerbs = jdAnalysis.actionVerbs.join(", ");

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
CANDIDATE PROFILE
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
  - Include ALL work experiences from the profile (do not exclude any)
  - Each experience MUST have 3–4 bullet points aligned with JD keywords
  - Bullet structure: [JD Action Verb] + [Achievement/Responsibility] + [Scale/Context] + [Quantified Outcome]
  - At least 60% of bullets must contain a number (%, team size, revenue, time reduction)
  - Embed critical coverage keywords naturally — one keyword per bullet as primary target
  - Use exact JD action verbs where possible
  - Keep company names, roles, and dates EXACTLY as in the profile
  - NEVER fabricate metrics — use conservative estimates based on role context

PROJECTS:
  - Include ALL projects from the profile
  - Each project description MUST cover 3–4 key points aligned with JD keywords
  - Embed JD keywords naturally in descriptions
  - List tech stack using exact JD phrasing where technology overlaps

EDUCATION & CERTIFICATIONS:
  - Include ALL from the profile, unchanged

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
        "company": "<exact from profile>",
        "role": "<exact from profile>",
        "startDate": "<YYYY-MM>",
        "endDate": "<YYYY-MM or empty if current>",
        "current": false,
        "bullets": ["<3-4 JD-aligned bullets with keywords and metrics>"]
      }
    ],
    "education": [
      { "institution": "<from profile>", "degree": "<from profile>", "field": "<from profile>", "graduationYear": "<YYYY>" }
    ],
    "projects": [
      { "name": "<from profile>", "description": "<3-4 key points with JD keywords>", "techStack": ["<JD phrasing>"], "url": "<from profile or empty>" }
    ],
    "certifications": [
      { "name": "<from profile>", "issuer": "<from profile>", "year": "<from profile>" }
    ]
  },
  "keywordsCovered": ["<list of critical coverage keywords successfully embedded in the resume>"]
}

CRITICAL:
- The summary MUST be 4 full sentences totaling 40-60 words. COUNT THEM. If under 40, rewrite.
- NEVER invent companies, degrees, or experience not in the profile.
- Every work experience must have 3-4 bullets. Not 1. Not 2. At least 3.
- Every bullet must start with an action verb.`;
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
  2. MULTIPLE "add_skill" — tech skills from profile matching JD not already in resume. Priority: HIGH.
  3. MULTIPLE "improve_bullet" — bullet rewrites for each work experience with JD keywords. Priority: HIGH/MEDIUM.

Patch shapes:
  "rewrite_summary": { "field": "summary", "value": "full 40-60 word summary text" }
  "add_skill": { "field": "skills", "value": "TechSkillName" }
  "improve_bullet" / "add_keyword": { "field": "workBullet", "bulletPatch": { "company": "exact company", "originalBullet": "exact text from resume", "improvedBullet": "rewritten" } }

FORBIDDEN: add_experience, add_education, add_project, add_certification in suggestions.

═══════════════════════════════════════
SCORE TARGET ROADMAPS — FAKE/ASPIRATIONAL ALLOWED
═══════════════════════════════════════
Generate targets for 80%, 90%, ~100% (omit any already exceeded).
THIS is where fake content belongs: skills not in profile, fake experience, certifications, education.

Patch shapes by category:
  "skill": { "field": "skills", "value": "..." }
  "experience": { "field": "workExperience", "experiencePatch": { "company": "...", "role": "...", "startDate": "YYYY-MM", "endDate": "YYYY-MM", "current": false, "bullets": ["3-5 bullets"] } }
  "certification": { "field": "certification", "certificationPatch": { "name": "...", "issuer": "...", "year": "..." } }
  "education": { "field": "education", "educationPatch": { "institution": "...", "degree": "...", "field": "...", "graduationYear": "..." } }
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
- Score ALL ${proposedResume.workExperience.length} work experience entries.
- matchedKeywords must list EVERY keyword found ANYWHERE in the resume.
- overall MUST equal the weighted formula result.
- 8-12 suggestions minimum. Suggestions = profile-only. Score targets = aspirational allowed.
- Each scoreTarget's items must sum to at least the gap value.
- The "originalBullet" in any bulletPatch MUST exactly match a bullet from the resume.`;
}
