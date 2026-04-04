import { NextRequest, NextResponse } from "next/server";
import groqClient from "@/lib/groq";
import {
  buildJDAnalysisPrompt,
  buildResumeConstructionPrompt,
  buildScoringPrompt,
} from "@/lib/prompts";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserProfile } from "@/types/profile";
import {
  AnalysisResult,
  JDAnalysisResult,
  ProposedResume,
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
      proposedResume?: ProposedResume;
      currentScores?: {
        overall: number;
        keywordMatch: number;
        experienceRelevance: number;
        skillsAlignment: number;
        educationFit: number;
      };
    } = await req.json();

    const { jobDescription, proposedResume: editedResume, currentScores } = body;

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
      workExperience: dbProfile.workExperience.map((w) => ({
        company: w.company,
        role: w.role,
        startDate: w.startDate,
        endDate: w.endDate ?? "",
        current: w.current,
        bullets: w.bullets,
      })),
      education: dbProfile.education.map((e) => ({
        institution: e.institution,
        degree: e.degree,
        field: e.field,
        graduationYear: e.graduationYear,
      })),
      projects: dbProfile.projects.map((p) => ({
        name: p.name,
        description: p.description,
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

    if (isRescore) {
      proposedResume = editedResume;
    } else {
      // ── CALL 2: Resume Construction ──
      const resumeRaw = await callGroq(
        systemMsg,
        buildResumeConstructionPrompt(profile, jdAnalysis, jobDescription),
      );
      const resumeResult = JSON.parse(resumeRaw);
      proposedResume = resumeResult.proposedResume;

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
    };

    await prisma.analysis.create({
      data: {
        userId: session.user.id,
        jobDescription,
        overallScore: result.scores.overall,
        resultJson: result as object,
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
