import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId } = await params;
    const body = await req.json();
    const { status, notes } = body;

    const updated = await prisma.savedJob.update({
      where: {
        userId_jobId: { userId: session.user.id, jobId },
      },
      data: {
        ...(status !== undefined ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(status === "applied" ? { appliedAt: new Date() } : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update saved job error:", error);
    return NextResponse.json({ error: "Failed to update saved job" }, { status: 500 });
  }
}
