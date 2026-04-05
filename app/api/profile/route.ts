import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sortWorkExperienceByStartDateDesc } from "@/lib/sortWorkExperience";
import { profileSchema } from "@/lib/validations/profile";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    include: {
      workExperience: true,
      education: true,
      projects: true,
      certifications: true,
    },
  });

  if (!profile) {
    return NextResponse.json(null);
  }

  return NextResponse.json({
    ...profile,
    workExperience: sortWorkExperienceByStartDateDesc(profile.workExperience),
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const validated = profileSchema.safeParse(body);

  if (!validated.success) {
    return NextResponse.json(
      { error: validated.error.flatten() },
      { status: 400 },
    );
  }

  const {
    workExperience,
    education,
    projects,
    certifications,
    ...profileData
  } = validated.data;

  const sortedWork = sortWorkExperienceByStartDateDesc(workExperience);
  const educationRows = education.map(({ id, ...e }) => ({
    institution: e.institution,
    degree: e.degree,
    field: e.field,
    startDate: e.startDate?.trim() || null,
    endDate: e.endDate?.trim() || null,
    graduationYear: e.graduationYear,
    gpa: e.gpa?.trim() ? e.gpa.trim() : null,
    city: e.city?.trim() || null,
    country: e.country?.trim() || null,
  }));

  const profile = await prisma.profile.upsert({
    where: { userId: session.user.id },
    update: {
      ...profileData,
      workExperience: {
        deleteMany: {},
        create: sortedWork.map(({ id, ...w }) => w),
      },
      education: {
        deleteMany: {},
        create: educationRows,
      },
      projects: {
        deleteMany: {},
        create: (projects ?? []).map(({ id, ...p }) => p),
      },
      certifications: {
        deleteMany: {},
        create: (certifications ?? []).map(({ id, ...c }) => c),
      },
    },
    create: {
      userId: session.user.id,
      ...profileData,
      workExperience: { create: sortedWork.map(({ id, ...w }) => w) },
      education: { create: educationRows },
      projects: { create: (projects ?? []).map(({ id, ...p }) => p) },
      certifications: {
        create: (certifications ?? []).map(({ id, ...c }) => c),
      },
    },
    include: {
      workExperience: true,
      education: true,
      projects: true,
      certifications: true,
    },
  });

  return NextResponse.json(
    {
      ...profile,
      workExperience: sortWorkExperienceByStartDateDesc(profile.workExperience),
    },
    { status: 200 },
  );
}
