import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sortWorkExperienceByCurrentThenStartDate } from "@/lib/sortWorkExperience";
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
    workExperience: sortWorkExperienceByCurrentThenStartDate(
      profile.workExperience,
    ),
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

  const sortedWork = sortWorkExperienceByCurrentThenStartDate(workExperience);
  const workRows = sortedWork.map((w) => ({
    company: w.company,
    role: w.role,
    city: w.city?.trim() || null,
    country: w.country?.trim() || null,
    startDate: w.startDate,
    endDate: w.endDate?.trim() || null,
    current: w.current,
    bullets: w.bullets,
  }));
  const educationRows = education.map((e) => ({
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
  const projectRows = (projects ?? []).map((p) => ({
    name: p.name,
    description: p.description?.trim() || null,
    bullets: p.bullets,
    techStack: p.techStack,
    url: p.url?.trim() || null,
  }));
  const certificationRows = (certifications ?? []).map((c) => ({
    name: c.name,
    issuer: c.issuer,
    year: c.year,
  }));

  const profile = await prisma.profile.upsert({
    where: { userId: session.user.id },
    update: {
      ...profileData,
      workExperience: {
        deleteMany: {},
        create: workRows,
      },
      education: {
        deleteMany: {},
        create: educationRows,
      },
      projects: {
        deleteMany: {},
        create: projectRows,
      },
      certifications: {
        deleteMany: {},
        create: certificationRows,
      },
    },
    create: {
      userId: session.user.id,
      ...profileData,
      workExperience: { create: workRows },
      education: { create: educationRows },
      projects: { create: projectRows },
      certifications: { create: certificationRows },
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
      workExperience: sortWorkExperienceByCurrentThenStartDate(
        profile.workExperience,
      ),
    },
    { status: 200 },
  );
}
