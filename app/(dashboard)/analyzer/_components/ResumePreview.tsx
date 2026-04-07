import { ProposedResume } from "@/types/analysis";
import { UserProfile } from "@/types/profile";
import { formatDateRange, formatEducationDegreeLine } from "@/lib/format";

export default function ResumePreview({
  resume,
  profile,
  changedSummary,
  addedSkills,
  improvedBullets,
}: {
  resume: ProposedResume;
  profile: UserProfile;
  changedSummary: boolean;
  addedSkills: Set<string>;
  improvedBullets: Set<string>;
}) {
  const location = [profile.city, profile.province, profile.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="border border-gray-200 rounded-xl p-6 bg-white space-y-5 text-sm">
      {/* Header */}
      <div className="text-center border-b border-gray-100 pb-4">
        <h2 className="text-xl font-bold">{profile.fullName}</h2>
        <div className="text-gray-500 mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs">
          {profile.email && <span>{profile.email}</span>}
          {profile.phone && <span>{profile.phone}</span>}
          {location && <span>{location}</span>}
          {profile.linkedin && <span>{profile.linkedin}</span>}
          {profile.github && <span>{profile.github}</span>}
          {profile.portfolio && <span>{profile.portfolio}</span>}
        </div>
      </div>

      {/* Summary */}
      {resume.summary && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-1">
            Summary
          </h3>
          <p
            className={`leading-relaxed transition-colors duration-500 ${
              changedSummary
                ? "text-green-700 bg-green-50 rounded px-2 py-1"
                : "text-gray-700"
            }`}
          >
            {resume.summary}
          </p>
        </div>
      )}

      {/* Work Experience */}
      {resume.workExperience.length > 0 && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-2">
            Experience
          </h3>
          <div className="space-y-3">
            {resume.workExperience.map((w, i) => (
              <div key={i}>
                <div className="flex justify-between items-baseline">
                  <span className="font-medium">
                    {w.role} — {w.company}
                    {(w.city || w.country) && (
                      <span className="text-gray-400 font-normal text-xs ml-1">
                        ({[w.city, w.country].filter(Boolean).join(", ")})
                      </span>
                    )}
                  </span>
                  <span className="text-gray-400 text-xs shrink-0 ml-2">
                    {formatDateRange(w.startDate, w.endDate, w.current)}
                  </span>
                </div>
                {w.bullets.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {w.bullets.map((b, j) => (
                      <li
                        key={j}
                        className={`pl-4 relative transition-colors duration-500 ${
                          improvedBullets.has(b)
                            ? "text-green-700 bg-green-50 rounded px-2 py-0.5"
                            : "text-gray-600"
                        }`}
                      >
                        <span className="absolute left-0 top-0">&bull;</span>
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Skills */}
      {resume.skills.length > 0 && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-2">
            Skills
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {resume.skills.map((skill) => (
              <span
                key={skill}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors duration-500 ${
                  addedSkills.has(skill)
                    ? "bg-green-100 text-green-800 border border-green-300"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Education */}
      {resume.education.length > 0 && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-2">
            Education
          </h3>
          <div className="space-y-2">
            {resume.education.map((e, i) => (
              <div key={i} className="flex justify-between items-baseline gap-3">
                <span className="min-w-0 flex-1 pr-2 break-words">
                  <span className="font-medium">
                    {formatEducationDegreeLine(e.degree, e.field)}
                  </span>
                  {" — "}
                  {e.institution}
                  {(e.city || e.country) && (
                    <span className="text-gray-400 font-normal text-xs ml-1">
                      ({[e.city, e.country].filter(Boolean).join(", ")})
                    </span>
                  )}
                  {e.gpa?.trim() ? (
                    <span className="text-gray-500 text-xs ml-1">
                      (GPA: {e.gpa.trim()})
                    </span>
                  ) : null}
                </span>
                <span className="text-gray-400 text-xs shrink-0 text-right tabular-nums">
                  {e.startDate || e.endDate
                    ? formatDateRange(e.startDate ?? "", e.endDate, false)
                    : e.graduationYear}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Projects */}
      {resume.projects.length > 0 && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-2">
            Projects
          </h3>
          <div className="space-y-2">
            {resume.projects.map((p, i) => (
              <div key={i}>
                <span className="font-medium">{p.name}</span>
                {p.techStack.length > 0 && (
                  <span className="text-gray-400 text-xs ml-2">
                    ({p.techStack.join(", ")})
                  </span>
                )}
                {p.description && (
                  <p className="text-gray-600 mt-0.5">{p.description}</p>
                )}
                {(p.bullets ?? []).length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {(p.bullets ?? []).map((b, j) => (
                      <li key={j} className="pl-4 relative text-gray-600">
                        <span className="absolute left-0 top-0">&bull;</span>
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certifications */}
      {resume.certifications && resume.certifications.length > 0 && (
        <div>
          <h3 className="font-semibold text-xs uppercase tracking-wide text-gray-400 mb-2">
            Certifications
          </h3>
          <div className="space-y-1">
            {resume.certifications.map((c, i) => (
              <div key={i} className="flex justify-between items-baseline">
                <span>
                  {c.name} — <span className="text-gray-500">{c.issuer}</span>
                </span>
                <span className="text-gray-400 text-xs shrink-0 ml-2">
                  {c.year}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
