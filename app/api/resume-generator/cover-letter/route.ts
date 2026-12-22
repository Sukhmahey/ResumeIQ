import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  buildCoverLetterMessages,
  coverLetterRequestError,
  coverLetterRequestSchema,
  parseCoverLetter,
  selectCoverLetterFacts,
} from "@/lib/coverLetter";
import { callLocalQwen } from "@/lib/localQwen";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const input = coverLetterRequestSchema.safeParse(requestBody);
  if (!input.success) {
    return NextResponse.json(
      { error: coverLetterRequestError(input.error) },
      { status: 400 },
    );
  }

  const facts = selectCoverLetterFacts(input.data);
  const completion = await callLocalQwen({
    numPredict: 280,
    temperature: 0.3,
    messages: buildCoverLetterMessages(facts),
  });
  if (!completion.ok) {
    return NextResponse.json(
      { error: completion.error },
      { status: completion.status },
    );
  }

  const letter = parseCoverLetter(completion.content);
  if (!letter) {
    console.error("Qwen response did not contain a cover letter.");
    return NextResponse.json(
      { error: "Qwen could not return a cover letter. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    letter,
    modelUsed: `local/${completion.model}`,
  });
}
