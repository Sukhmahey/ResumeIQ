import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId, jobData } = await req.json();
    if (!jobId || !jobData) {
      return NextResponse.json({ error: "jobId and jobData are required" }, { status: 400 });
    }

    const saved = await prisma.savedJob.upsert({
      where: {
        userId_jobId: { userId: session.user.id, jobId },
      },
      update: {},
      create: {
        userId: session.user.id,
        jobId,
        jobData: jobData as object,
      },
    });

    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    console.error("Save job error:", error);
    return NextResponse.json({ error: "Failed to save job" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { jobId } = await req.json();
    if (!jobId) {
      return NextResponse.json({ error: "jobId is required" }, { status: 400 });
    }

    await prisma.savedJob.deleteMany({
      where: { userId: session.user.id, jobId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete saved job error:", error);
    return NextResponse.json({ error: "Failed to remove saved job" }, { status: 500 });
  }
}
