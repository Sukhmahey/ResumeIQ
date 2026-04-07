import { NextRequest, NextResponse } from "next/server";
import groqClient from "@/lib/groq";
import { buildCoverLetterPrompt } from "@/lib/prompts";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sortWorkExperienceByStartDateDesc } from "@/lib/sortWorkExperience";
import { UserProfile } from "@/types/profile";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: {
      jobDescription: string;
      jobTitle?: string;
      company?: string;
      isTechJob?: boolean;
      resumeContext?: {
        summary: string;
        skills: string[];
        workExperience: { role: string; company: string; bullets: string[] }[];
        projects: { name: string; description?: string }[];
        certifications: { name: string; issuer: string }[];
      };
    } = await req.json();

    const { jobDescription, jobTitle, company, isTechJob = true, resumeContext } = body;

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

    const prompt = buildCoverLetterPrompt(profile, jobDescription, jobTitle, company, isTechJob, resumeContext);

    const completion = await groqClient.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      temperature: 0.4,
      max_tokens: 2048,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an expert cover letter writer. Always respond with valid JSON only. No markdown, no explanation, no code fences.",
        },
        { role: "user", content: prompt },
      ],
    });

    const raw = completion.choices[0].message.content ?? "{}";
    const result = JSON.parse(raw) as { coverLetter: string };

    if (!result.coverLetter?.trim()) {
      return NextResponse.json(
        { error: "Failed to generate cover letter. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ coverLetter: result.coverLetter }, { status: 200 });
  } catch (error) {
    console.error("Cover letter generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate cover letter" },
      { status: 500 },
    );
  }
}
