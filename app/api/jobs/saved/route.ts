import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const saved = await prisma.savedJob.findMany({
      where: { userId: session.user.id },
      orderBy: { savedAt: "desc" },
    });

    return NextResponse.json(saved);
  } catch (error) {
    console.error("Fetch saved jobs error:", error);
    return NextResponse.json({ error: "Failed to fetch saved jobs" }, { status: 500 });
  }
}
