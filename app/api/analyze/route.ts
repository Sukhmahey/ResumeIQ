import { NextRequest, NextResponse } from "next/server";
import { sortWorkExperienceByStartDateDesc } from "@/lib/sortWorkExperience";
import {
  completeJsonObject,
  completePlainText,
  hasAiProviderConfigured,
} from "@/lib/aiCompletion";
import {
  buildDefaultMultiSectorAssessment,
  buildJDAnalysisPrompt,
  buildMultiSectorAssessmentPrompt,
  buildResumeConstructionPrompt,
  buildScoringPrompt,
} from "@/lib/prompts";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { educationFromProfileForProposedResume } from "@/lib/proposedResumeEducation";
import { UserProfile } from "@/types/profile";
import {
  AnalysisResult,
  JDAnalysisResult,
  MultiSectorAssessment,
  ProposedResume,
  ReframingTransparencyReport,
} from "@/types/analysis";

function callLlmJson(
  systemMessage: string,
  userPrompt: string,
  maxOutputTokens = 8192,
): Promise<string> {
  return completeJsonObject({
    system: systemMessage,
    user: userPrompt,
    maxOutputTokens,
    temperature: 0.3,
  });
}

async function expandSummaryIfNeeded(
  summary: string,
  matchedKeywords: string[],
): Promise<string> {
  const wordCount = summary.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount >= 40) return summary;

  const expanded = await completePlainText({
    system:
      "You rewrite professional summaries. Return ONLY the rewritten summary text. No JSON, no quotes, no explanation.",
    user: `This summary is only ${wordCount} words. Expand to EXACTLY 40-60 words using 4 sentences of 10-15 words each.

Current: "${summary}"

Keywords to weave in: ${matchedKeywords.slice(0, 8).join(", ") || "relevant industry terms"}

Rules: Keep existing content, ADD sentences. Include soft skills (collaboration, communication, leadership). No candidate name. Must be 40-60 words. Return ONLY the text.`,
    maxOutputTokens: 512,
    temperature: 0.3,
  });
  if (expanded && expanded.split(/\s+/).filter(Boolean).length >= 35) {
    return expanded.replace(/^["']|["']$/g, "");
  }
  return summary;
}

function groqErrorStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "status" in error) {
    const s = (error as { status?: number }).status;
    return typeof s === "number" ? s : undefined;
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  try {
    if (!hasAiProviderConfigured()) {
      return NextResponse.json(
        {
          error:
            "Analysis is not configured: set GROQ_API_KEY and/or GEMINI_API_KEY in your environment (.env.local).",
        },
        { status: 503 },
      );
    }

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: {
      jobDescription: string;
      isTechJob?: boolean;
      proposedResume?: ProposedResume;
      currentScores?: {
        overall: number;
        keywordMatch: number;
        experienceRelevance: number;
        skillsAlignment: number;
        educationFit: number;
      };
      jobTitle?: string;
      company?: string;
      applyUrl?: string;
      source?: string;
    } = await req.json();

    const { jobDescription, proposedResume: editedResume, currentScores } = body;
    const isTechJob = body.isTechJob ?? false;

    if (!jobDescription?.trim()) {
      return NextResponse.json(
        { error: "Job description is required" },
        { status: 400 },
      );
    }

    const dbProfile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      include: {
        workExperience: true,
        education: true,
        projects: true,
        certifications: true,
      },
    });

    if (!dbProfile) {
      return NextResponse.json(
        { error: "Please complete your profile first" },
        { status: 400 },
      );
    }

    const profile: UserProfile = {
      fullName: dbProfile.fullName,
      email: dbProfile.email,
      phone: dbProfile.phone ?? "",
      city: dbProfile.city ?? "",
      province: dbProfile.province ?? "",
      country: dbProfile.country ?? "",
      linkedin: dbProfile.linkedin ?? "",
      github: dbProfile.github ?? "",
      portfolio: dbProfile.portfolio ?? "",
      summary: dbProfile.summary ?? "",
      skills: dbProfile.skills,
      workExperience: sortWorkExperienceByStartDateDesc(
        dbProfile.workExperience.map((w) => ({
          company: w.company,
          role: w.role,
          city: w.city ?? "",
          country: w.country ?? "",
          startDate: w.startDate,
          endDate: w.endDate ?? "",
          current: w.current,
          bullets: w.bullets,
        })),
      ),
      education: dbProfile.education.map((e) => ({
        institution: e.institution,
        degree: e.degree,
        field: e.field,
        startDate: e.startDate ?? "",
        endDate: e.endDate ?? "",
        graduationYear: e.graduationYear,
        gpa: e.gpa ?? "",
        city: e.city ?? "",
        country: e.country ?? "",
      })),
      projects: dbProfile.projects.map((p) => ({
        name: p.name,
        description: p.description ?? "",
        bullets: p.bullets ?? [],
        techStack: p.techStack,
        url: p.url ?? "",
      })),
      certifications: dbProfile.certifications.map((c) => ({
        name: c.name,
        issuer: c.issuer,
        year: c.year,
      })),
    };

    const isRescore = !!editedResume;
    const systemMsg =
      "You are an expert ATS resume optimizer. Always respond with valid JSON only. No markdown, no explanation, no code fences.";

    // ── CALL 1: JD Analysis ──
    const jdAnalysisRaw = await callLlmJson(
      "You are an expert ATS job description analyst. Always respond with valid JSON only.",
      buildJDAnalysisPrompt(jobDescription),
    );
    let jdAnalysis: JDAnalysisResult;
    try {
      const parsed = JSON.parse(jdAnalysisRaw) as JDAnalysisResult;
      jdAnalysis = {
        ...parsed,
        companyName:
          typeof parsed.companyName === "string" ? parsed.companyName : "",
      };
    } catch {
      return NextResponse.json(
        {
          error:
            "Could not parse job description analysis. Try again or use a shorter job post.",
        },
        { status: 502 },
      );
    }

    if (
      !jdAnalysis.criticalCoverageSet ||
      jdAnalysis.criticalCoverageSet.length === 0
    ) {
      return NextResponse.json(
        { error: "Failed to analyze job description. Please try again." },
        { status: 502 },
      );
    }

    let proposedResume: ProposedResume;

    let multiSector: MultiSectorAssessment | undefined;
    let reframingTransparency: ReframingTransparencyReport | undefined;

    if (isRescore) {
      proposedResume = editedResume;
    } else {
      // ── CALL 1.5: Multi-sector tailoring plan ──
      let sectorAssessment: MultiSectorAssessment;
      try {
        const sectorRaw = await callLlmJson(
          systemMsg,
          buildMultiSectorAssessmentPrompt(profile, jdAnalysis, jobDescription, isTechJob),
          8192,
        );
        try {
          sectorAssessment = JSON.parse(sectorRaw) as MultiSectorAssessment;
        } catch {
          throw new Error("Invalid JSON in sector assessment");
        }
        if (
          !sectorAssessment.experiencePlans ||
          !Array.isArray(sectorAssessment.experiencePlans)
        ) {
          throw new Error("Invalid multi-sector shape");
        }
      } catch {
        sectorAssessment = buildDefaultMultiSectorAssessment(
          profile,
          jdAnalysis,
        );
      }
      multiSector = sectorAssessment;

      // ── CALL 2: Resume Construction ──
      const resumeRaw = await callLlmJson(
        systemMsg,
        buildResumeConstructionPrompt(
          profile,
          jdAnalysis,
          jobDescription,
          sectorAssessment,
          isTechJob,
        ),
      );
      let resumeResult: {
        proposedResume?: ProposedResume;
        reframingTransparency?: ReframingTransparencyReport;
      };
      try {
        resumeResult = JSON.parse(resumeRaw) as typeof resumeResult;
      } catch {
        return NextResponse.json(
          {
            error:
              "Could not parse tailored resume from the AI. Please try again.",
          },
          { status: 502 },
        );
      }
      if (
        !resumeResult.proposedResume ||
        !Array.isArray(resumeResult.proposedResume.workExperience)
      ) {
        return NextResponse.json(
          {
            error:
              "Resume construction returned incomplete data. Please try again.",
          },
          { status: 502 },
        );
      }
      proposedResume = resumeResult.proposedResume;
      proposedResume.workExperience = proposedResume.workExperience ?? [];
      proposedResume.education = proposedResume.education ?? [];
      proposedResume.projects = proposedResume.projects ?? [];
      proposedResume.certifications = proposedResume.certifications ?? [];
      proposedResume.skills = proposedResume.skills ?? [];

      // Carry over profile fields the AI doesn't return
      proposedResume.workExperience = proposedResume.workExperience.map((w) => {
        const match = profile.workExperience.find(
          (pw) => pw.company === w.company,
        );
        return {
          ...w,
          city: w.city || match?.city || "",
          country: w.country || match?.country || "",
        };
      });
      proposedResume.projects = proposedResume.projects.map((p) => {
        const match = profile.projects.find((pp) => pp.name === p.name);
        return {
          ...p,
          bullets: p.bullets ?? match?.bullets ?? [],
        };
      });

      const rt = resumeResult.reframingTransparency;
      reframingTransparency = rt
        ? {
            titleChanges: rt.titleChanges ?? [],
            bulletPairs: rt.bulletPairs ?? [],
            suppressedBullets: rt.suppressedBullets ?? [],
            inferredQuantifications: rt.inferredQuantifications ?? [],
            excludedExperiences: rt.excludedExperiences ?? [],
          }
        : undefined;

      if (!proposedResume?.summary) {
        return NextResponse.json(
          { error: "Failed to construct resume. Please try again." },
          { status: 502 },
        );
      }
    }

    proposedResume.education = educationFromProfileForProposedResume(profile);

    // ── CALL 3: Scoring + Suggestions ──
    const scoringRaw = await callLlmJson(
      systemMsg,
      buildScoringPrompt(
        profile,
        proposedResume,
        jdAnalysis,
        jobDescription,
        isRescore ? currentScores : undefined,
      ),
    );
    let scoringResult: Omit<AnalysisResult, "proposedResume">;
    try {
      scoringResult = JSON.parse(scoringRaw) as Omit<
        AnalysisResult,
        "proposedResume"
      >;
    } catch {
      return NextResponse.json(
        {
          error:
            "Could not parse scoring from the AI. Please try again.",
        },
        { status: 502 },
      );
    }

    if (scoringResult.scores?.overall == null) {
      return NextResponse.json(
        { error: "Failed to score resume. Please try again." },
        { status: 502 },
      );
    }

    // Expand summary if AI still generated under 40 words
    if (!isRescore) {
      proposedResume.summary = await expandSummaryIfNeeded(
        proposedResume.summary,
        scoringResult.matchedKeywords ?? [],
      );
    }

    const result: AnalysisResult = {
      ...scoringResult,
      proposedResume,
      analyzedJobTitle: jdAnalysis.jobTitle?.trim() || undefined,
      analyzedCompanyName: jdAnalysis.companyName?.trim() || undefined,
      knockoutCriteria: scoringResult.knockoutCriteria ?? [],
      keywordClassification: scoringResult.keywordClassification ?? {
        required: [],
        preferred: [],
        implicit: [],
      },
      gapAnalysis: scoringResult.gapAnalysis ?? [],
      scoreTargets: scoringResult.scoreTargets ?? [],
      matchedKeywords: scoringResult.matchedKeywords ?? [],
      missingKeywords: scoringResult.missingKeywords ?? [],
      missingSkills: scoringResult.missingSkills ?? [],
      atsRedFlags: scoringResult.atsRedFlags ?? [],
      suggestions: scoringResult.suggestions ?? [],
      ...(multiSector ? { multiSectorAssessment: multiSector } : {}),
      ...(reframingTransparency
        ? { reframingTransparency }
        : {}),
    };

    await prisma.analysis.create({
      data: {
        userId: session.user.id,
        jobDescription,
        overallScore: result.scores.overall,
        resultJson: result as object,
        ...(body.jobTitle ? { jobTitle: body.jobTitle } : {}),
        ...(body.company ? { company: body.company } : {}),
        ...(body.applyUrl ? { applyUrl: body.applyUrl } : {}),
        ...(body.source ? { source: body.source } : {}),
      },
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Analysis error:", error);

    const status = groqErrorStatus(error);
    if (status === 401 || status === 403) {
      return NextResponse.json(
        {
          error:
            "AI API rejected the request. Check GROQ_API_KEY and/or GEMINI_API_KEY in .env.local.",
        },
        { status: 503 },
      );
    }
    if (status === 429) {
      return NextResponse.json(
        {
          error:
            "AI rate limit: analysis uses several model calls. Wait 1–2 minutes, avoid double-clicking Analyze, or check quotas (Groq console / Google AI Studio).",
        },
        { status: 429 },
      );
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          error:
            "Invalid response from the AI. Try again or shorten the job description.",
        },
        { status: 502 },
      );
    }

    const msg = error instanceof Error ? error.message : String(error);
    const isDev = process.env.NODE_ENV === "development";

    return NextResponse.json(
      {
        error: "Failed to analyze resume",
        ...(isDev ? { details: msg } : {}),
      },
      { status: 500 },
    );
  }
}
