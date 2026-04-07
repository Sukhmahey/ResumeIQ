import { NextRequest, NextResponse } from "next/server";
import { sortWorkExperienceByStartDateDesc } from "@/lib/sortWorkExperience";
import groqClient from "@/lib/groq";
import {
  buildDefaultMultiSectorAssessment,
  buildJDAnalysisPrompt,
  buildMultiSectorAssessmentPrompt,
  buildResumeConstructionPrompt,
  buildScoringPrompt,
} from "@/lib/prompts";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserProfile } from "@/types/profile";
import {
  AnalysisResult,
  JDAnalysisResult,
  MultiSectorAssessment,
  ProposedResume,
  ReframingTransparencyReport,
} from "@/types/analysis";

async function callGroq(
  systemMessage: string,
  userPrompt: string,
  maxTokens = 8192,
): Promise<string> {
  const completion = await groqClient.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    temperature: 0.3,
    max_tokens: maxTokens,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemMessage },
      { role: "user", content: userPrompt },
    ],
  });
  return completion.choices[0].message.content ?? "{}";
}

async function expandSummaryIfNeeded(
  summary: string,
  matchedKeywords: string[],
): Promise<string> {
  const wordCount = summary.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount >= 40) return summary;

  const completion = await groqClient.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    temperature: 0.3,
    max_tokens: 512,
    messages: [
      {
        role: "system",
        content:
          "You rewrite professional summaries. Return ONLY the rewritten summary text. No JSON, no quotes, no explanation.",
      },
      {
        role: "user",
        content: `This summary is only ${wordCount} words. Expand to EXACTLY 40-60 words using 4 sentences of 10-15 words each.

Current: "${summary}"

Keywords to weave in: ${matchedKeywords.slice(0, 8).join(", ") || "relevant industry terms"}

Rules: Keep existing content, ADD sentences. Include soft skills (collaboration, communication, leadership). No candidate name. Must be 40-60 words. Return ONLY the text.`,
      },
    ],
  });

  const expanded = completion.choices[0].message.content?.trim();
  if (expanded && expanded.split(/\s+/).filter(Boolean).length >= 35) {
    return expanded.replace(/^["']|["']$/g, "");
  }
  return summary;
}

export async function POST(req: NextRequest) {
  try {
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
    const isTechJob = body.isTechJob ?? true;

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
    const jdAnalysisRaw = await callGroq(
      "You are an expert ATS job description analyst. Always respond with valid JSON only.",
      buildJDAnalysisPrompt(jobDescription),
    );
    const jdAnalysis: JDAnalysisResult = JSON.parse(jdAnalysisRaw);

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
        const sectorRaw = await callGroq(
          systemMsg,
          buildMultiSectorAssessmentPrompt(profile, jdAnalysis, jobDescription, isTechJob),
          8192,
        );
        sectorAssessment = JSON.parse(sectorRaw) as MultiSectorAssessment;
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
      const resumeRaw = await callGroq(
        systemMsg,
        buildResumeConstructionPrompt(
          profile,
          jdAnalysis,
          jobDescription,
          sectorAssessment,
          isTechJob,
        ),
      );
      const resumeResult = JSON.parse(resumeRaw) as {
        proposedResume: ProposedResume;
        reframingTransparency?: ReframingTransparencyReport;
      };
      proposedResume = resumeResult.proposedResume;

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
      proposedResume.education = proposedResume.education.map((e) => {
        const match = profile.education.find(
          (pe) => pe.institution === e.institution,
        );
        return {
          ...e,
          startDate: e.startDate || match?.startDate || "",
          endDate: e.endDate || match?.endDate || "",
          city: e.city || match?.city || "",
          country: e.country || match?.country || "",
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

    // ── CALL 3: Scoring + Suggestions ──
    const scoringRaw = await callGroq(
      systemMsg,
      buildScoringPrompt(
        profile,
        proposedResume,
        jdAnalysis,
        jobDescription,
        isRescore ? currentScores : undefined,
      ),
    );
    const scoringResult: Omit<AnalysisResult, "proposedResume"> =
      JSON.parse(scoringRaw);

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
    return NextResponse.json(
      { error: "Failed to analyze resume" },
      { status: 500 },
    );
  }
}
