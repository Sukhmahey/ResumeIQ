import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildCacheKey,
  fetchJSearchJobs,
  fetchAdzunaJobs,
  mergeAndSort,
  type SearchParams,
} from "@/lib/jobSearch";

const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;

    const params: SearchParams = {
      sector: searchParams.get("sector") || "All Sectors",
      location: searchParams.get("location") || "Surrey, BC",
      datePosted: searchParams.get("datePosted") || "week",
      employmentType: searchParams.get("employmentType")
        ? searchParams.get("employmentType")!.split(",")
        : [],
      experienceLevel: searchParams.get("experienceLevel")
        ? searchParams.get("experienceLevel")!.split(",")
        : [],
      page: parseInt(searchParams.get("page") || "1", 10),
    };

    const cacheKey = buildCacheKey(params);

    const cached = await prisma.jobSearchCache.findUnique({
      where: { cacheKey },
    });

    if (cached) {
      const age = Date.now() - cached.createdAt.getTime();
      if (age < CACHE_TTL_MS) {
        return NextResponse.json({
          jobs: cached.results,
          total: cached.total,
          page: params.page,
          cached: true,
        });
      }
      await prisma.jobSearchCache.delete({ where: { cacheKey } });
    }

    const [jsearchJobs, adzunaJobs] = await Promise.all([
      fetchJSearchJobs(params),
      fetchAdzunaJobs(params),
    ]);

    console.log(`JSearch returned ${jsearchJobs.length} jobs, Adzuna returned ${adzunaJobs.length} jobs`);

    const { jobs, total } = mergeAndSort(jsearchJobs, adzunaJobs, params.employmentType);

    if (jobs.length > 0) {
      try {
        await prisma.jobSearchCache.create({
          data: {
            cacheKey,
            results: jobs as object[],
            total,
          },
        });
      } catch {
        // cache write failure is non-critical
      }
    }

    return NextResponse.json({ jobs, total, page: params.page });
  } catch (error) {
    console.error("Job search error:", error);
    return NextResponse.json(
      { error: "Failed to search jobs" },
      { status: 500 },
    );
  }
}
