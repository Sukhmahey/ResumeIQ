import type { ProposedResume } from "@/types/analysis";
import type { UserProfile } from "@/types/profile";

/**
 * Education on the proposed resume must mirror the profile exactly (order and count).
 * The construction model sometimes drops "irrelevant" degrees; we overwrite its education section.
 */
export function educationFromProfileForProposedResume(
  profile: UserProfile,
): ProposedResume["education"] {
  return profile.education.map((e) => ({
    institution: e.institution,
    degree: e.degree,
    field: e.field,
    startDate: e.startDate ?? "",
    endDate: e.endDate ?? "",
    graduationYear: e.graduationYear,
    gpa: e.gpa ?? "",
    city: e.city ?? "",
    country: e.country ?? "",
  }));
}
