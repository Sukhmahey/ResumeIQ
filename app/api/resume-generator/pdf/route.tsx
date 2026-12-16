import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/lib/auth";
import {
  ResumePdfDocument,
  resumePdfFilename,
  resumePdfProfileSchema,
} from "@/lib/resumePdf";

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

  let pdf: Buffer;
  try {
    pdf = await renderToBuffer(<ResumePdfDocument profile={input.data} />);
  } catch (error) {
    console.error("Unable to render the resume PDF.", error);
    return NextResponse.json(
      { error: "Unable to build the resume PDF. Please try again." },
      { status: 500 },
    );
  }

  const filename = resumePdfFilename(input.data.fullName);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
