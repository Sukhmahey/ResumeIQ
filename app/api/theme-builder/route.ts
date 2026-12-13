import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sortWorkExperienceByCurrentThenStartDate } from "@/lib/sortWorkExperience";
import { normalizeThemeBlockEntrySelections } from "@/lib/themeEntries";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profile, themeBlocks, themes] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId: session.user.id },
      include: {
        workExperience: true,
        education: true,
        projects: true,
        certifications: true,
      },
    }),
    prisma.themeBlock.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.theme.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const sortedProfile = profile
    ? {
        ...profile,
        workExperience: sortWorkExperienceByCurrentThenStartDate(
          profile.workExperience,
        ),
      }
    : null;

  return NextResponse.json({
    profile: sortedProfile,
    themeBlocks,
    themes,
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (body.type === "block") {
    const { id, name, kind, layout, options } = body;
    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName) {
      return NextResponse.json(
        { error: "Block name is required" },
        { status: 400 },
      );
    }

    const duplicateBlock = await prisma.themeBlock.findFirst({
      where: {
        userId: session.user.id,
        name: { equals: trimmedName, mode: "insensitive" },
        ...(id ? { id: { not: id } } : {}),
      },
      select: { id: true },
    });
    if (duplicateBlock) {
      return NextResponse.json(
        { error: "A block with this name already exists." },
        { status: 409 },
      );
    }

    const themeBlock = id
      ? await prisma.themeBlock
          .updateMany({
            where: { id, userId: session.user.id },
            data: {
              name: trimmedName,
              kind: kind || "profile",
              layout: layout || "stack",
              options: options || [],
            },
          })
          .then(() =>
            prisma.themeBlock.findFirst({
              where: { id, userId: session.user.id },
            }),
          )
      : await prisma.themeBlock.create({
          data: {
            userId: session.user.id,
              name: trimmedName,
            kind: kind || "profile",
            layout: layout || "stack",
            options: options || [],
          },
        });

    return NextResponse.json(themeBlock);
  }

  if (body.type === "theme") {
    const {
      id,
      name,
      accentColor,
      typography,
      blockIds,
      blockEntryIds,
    } = body;
    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName) {
      return NextResponse.json(
        { error: "Theme name is required" },
        { status: 400 },
      );
    }
    const duplicateTheme = await prisma.theme.findFirst({
      where: {
        userId: session.user.id,
        name: { equals: trimmedName, mode: "insensitive" },
        ...(id ? { id: { not: id } } : {}),
      },
      select: { id: true },
    });
    if (duplicateTheme) {
      return NextResponse.json(
        { error: "A theme with this name already exists." },
        { status: 409 },
      );
    }
    const normalizedBlockEntryIds =
      normalizeThemeBlockEntrySelections(blockEntryIds);

    const theme = id
      ? await prisma.theme
          .updateMany({
            where: { id, userId: session.user.id },
            data: {
              name: trimmedName,
              accentColor: accentColor || "#4f46e5",
              typography: typography || "Modern Sans",
              blockIds: blockIds || [],
              blockEntryIds: normalizedBlockEntryIds,
            },
          })
          .then(() =>
            prisma.theme.findFirst({ where: { id, userId: session.user.id } }),
          )
      : await prisma.theme.create({
          data: {
            userId: session.user.id,
            name: trimmedName,
            accentColor: accentColor || "#4f46e5",
            typography: typography || "Modern Sans",
            blockIds: blockIds || [],
            blockEntryIds: normalizedBlockEntryIds,
          },
        });

    return NextResponse.json(theme);
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "ID is required" }, { status: 400 });
  }

  if (type === "block") {
    await prisma.themeBlock.deleteMany({
      where: { id, userId: session.user.id },
    });
  } else if (type === "theme") {
    await prisma.theme.deleteMany({ where: { id, userId: session.user.id } });
  } else {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
