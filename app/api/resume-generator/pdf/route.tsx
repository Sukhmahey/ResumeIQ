import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import {
  CoverLetterPdfDocument,
  coverLetterPdfRequestSchema,
} from "@/lib/coverLetterPdf";
import {
  ResumePdfDocument,
  resumePdfProfileSchema,
} from "@/lib/resumePdf";

function pdfAttachment(pdf: Buffer, filename: string) {
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function safePdfFilename(requestedName: string | undefined, fallback: string) {
  const safeName = (requestedName ?? "")
    .replace(/\.pdf$/i, "")
    .replace(/[^A-Za-z0-9_-]+/g, "")
    .slice(0, 80);
  return `${safeName || fallback}.pdf`;
}

function isCoverLetterRequest(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    (value as { kind?: unknown }).kind === "cover-letter"
  );
}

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

  if (isCoverLetterRequest(requestBody)) {
    const input = coverLetterPdfRequestSchema.safeParse(requestBody);
    if (!input.success) {
      return NextResponse.json(
        {
          error:
            input.error.issues[0]?.message ??
            "Invalid cover letter for PDF export.",
        },
        { status: 400 },
      );
    }

    const filename = safePdfFilename(input.data.filename, "Cover_letter");
    let pdf: Buffer;
    try {
      pdf = await renderToBuffer(
        <CoverLetterPdfDocument letter={input.data.letter} />,
      );
    } catch (error) {
      console.error("Unable to render the cover letter PDF.", error);
      return NextResponse.json(
        { error: "Unable to build the cover letter PDF. Please try again." },
        { status: 500 },
      );
    }
    return pdfAttachment(pdf, filename);
  }

  const input = resumePdfProfileSchema.safeParse(requestBody);
  if (!input.success) {
    return NextResponse.json(
      {
        error:
          input.error.issues[0]?.message ?? "Invalid resume for PDF export.",
      },
      { status: 400 },
    );
  }

  const { filename: requestedName, ...profile } = input.data;
  const filename = safePdfFilename(requestedName, "Resume");

  let pdf: Buffer;
  try {
    pdf = await renderToBuffer(<ResumePdfDocument profile={profile} />);
  } catch (error) {
    console.error("Unable to render the resume PDF.", error);
    return NextResponse.json(
      { error: "Unable to build the resume PDF. Please try again." },
      { status: 500 },
    );
  }
  return pdfAttachment(pdf, filename);
}
