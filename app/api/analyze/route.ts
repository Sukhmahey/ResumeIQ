import { NextRequest, NextResponse } from "next/server";
import groqClient from "@/lib/groq";
import { buildAnalysisPrompt } from "@/lib/prompts";
import { UserProfile } from "@/types/profile";
import { AnalysisResult } from "@/types/analysis";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      profile,
      jobDescription,
    }: { profile: UserProfile; jobDescription: string } = body;

    if (!profile || !jobDescription) {
      return NextResponse.json(
        { error: "Profile and job description are required" },
        { status: 400 },
      );
    }

    const prompt = buildAnalysisPrompt(profile, jobDescription);

    const completion = await groqClient.chat.completions.create({
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are an expert ATS resume analyzer. Always respond with valid JSON only.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const raw = completion.choices[0].message.content;
    const result: AnalysisResult = JSON.parse(raw ?? "{}");

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Groq API error:", error);
    return NextResponse.json(
      { error: "Failed to analyze resume" },
      { status: 500 },
    );
  }
}
