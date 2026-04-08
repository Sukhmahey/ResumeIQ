"use client";

import { useEffect, useState } from "react";
import { ProposedResume } from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";
import { generateResumePdfBlob, generateResumePdf, type PdfSectionOptions } from "@/lib/pdf";
import { formatDateRange, formatEducationDegreeLine } from "@/lib/format";

type Tab = "preview" | "pdf";

export default function PdfPreviewModal({
  resume,
  profile,
  onClose,
  sectionOptions,
  onResumePdfDownloaded,
}: {
  resume: ProposedResume;
  profile: ResumePersonalInfo;
  onClose: () => void;
  sectionOptions?: PdfSectionOptions;
  /** Called after the user saves the resume PDF (same moment as an “applied” download). */
  onResumePdfDownloaded?: () => void;
}) {
  const includeSkills = sectionOptions?.includeSkills ?? true;
  const includeProjects = sectionOptions?.includeProjects ?? true;
  const includeCertifications = sectionOptions?.includeCertifications ?? true;
  const excludedExperiences = sectionOptions?.excludedExperiences;
  const isTechJob = sectionOptions?.isTechJob ?? false;
  const [activeTab, setActiveTab] = useState<Tab>("preview");
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    const blob = generateResumePdfBlob(resume, profile, sectionOptions);
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [resume, profile, sectionOptions]);

  const handleDownload = () => {
    generateResumePdf(resume, profile, sectionOptions);
    onResumePdfDownloaded?.();
  };

  const contact = [
    profile.email,
    profile.phone,
    [profile.city, profile.province, profile.country]
      .filter(Boolean)
      .join(", "),
    profile.linkedin,
    ...(isTechJob ? [profile.github, profile.portfolio] : []),
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-none sm:rounded-2xl shadow-2xl w-full sm:w-[90vw] max-w-4xl h-full sm:h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-1 bg-slate-200/60 rounded-lg p-0.5">
            <button
              onClick={() => setActiveTab("preview")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === "preview"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Resume Preview
            </button>
            <button
              onClick={() => setActiveTab("pdf")}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === "pdf"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              PDF View
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download PDF
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              &#10005;
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-auto bg-slate-100">
          {activeTab === "preview" ? (
            <div className="max-w-[700px] mx-auto my-4 sm:my-8 bg-white shadow-lg rounded-sm border border-slate-200 px-4 py-6 sm:px-12 sm:py-10 text-slate-800">
              {/* Name */}
              <h1 className="text-2xl font-bold text-center text-slate-900 mb-1">
                {profile.fullName}
              </h1>

              {/* Contact */}
              {contact.length > 0 && (
                <p className="text-center text-xs text-slate-500 mb-6">
                  {contact.join("  |  ")}
                </p>
              )}

              {/* Summary */}
              {resume.summary && (
                <ResumeSection title="Professional Summary">
                  <p className="text-sm leading-relaxed text-slate-700">
                    {resume.summary}
                  </p>
                </ResumeSection>
              )}

              {/* Work Experience */}
              {resume.workExperience.filter((_, i) => !excludedExperiences?.has(i)).length > 0 && (
                <ResumeSection title="Work Experience">
                  {resume.workExperience.filter((_, i) => !excludedExperiences?.has(i)).map((w, i) => (
                    <div key={i} className={i > 0 ? "mt-4" : ""}>
                      <div className="flex justify-between items-baseline gap-3">
                        <span className="font-semibold text-sm text-slate-900 min-w-0 flex-1 pr-2 break-words">
                          {w.role}
                        </span>
                        <span className="text-xs text-slate-500 shrink-0 text-right tabular-nums">
                          {formatDateRange(w.startDate, w.endDate, w.current)}
                        </span>
                      </div>
                      <p className="text-sm italic text-slate-600 mb-1">
                        {w.company}
                        {(w.city || w.country) && (
                          <span className="not-italic text-slate-400 text-xs ml-1">
                            ({[w.city, w.country].filter(Boolean).join(", ")})
                          </span>
                        )}
                      </p>
                      <ul className="list-disc list-outside ml-4 space-y-0.5">
                        {w.bullets.map((b, bi) => (
                          <li
                            key={bi}
                            className="text-sm leading-snug text-slate-700"
                          >
                            {b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </ResumeSection>
              )}

              {/* Skills */}
              {includeSkills && resume.skills.length > 0 && (
                <ResumeSection title="Skills">
                  <p className="text-sm text-slate-700">
                    {resume.skills.join(", ")}
                  </p>
                </ResumeSection>
              )}

              {/* Education */}
              {resume.education.length > 0 && (
                <ResumeSection title="Education">
                  {resume.education.map((e, i) => (
                    <div key={i} className={i > 0 ? "mt-2" : ""}>
                      <div className="flex justify-between items-baseline gap-3">
                        <span className="font-semibold text-sm text-slate-900 min-w-0 flex-1 pr-2 break-words">
                          {formatEducationDegreeLine(e.degree, e.field)}
                        </span>
                        <span className="text-xs text-slate-500 shrink-0 text-right tabular-nums">
                          {e.startDate || e.endDate
                            ? formatDateRange(e.startDate ?? "", e.endDate, false)
                            : e.graduationYear}
                        </span>
                      </div>
                      <p className="text-sm italic text-slate-600">
                        {e.institution}
                        {(e.city || e.country) && (
                          <span className="not-italic text-slate-400 text-xs ml-1">
                            ({[e.city, e.country].filter(Boolean).join(", ")})
                          </span>
                        )}
                      </p>
                      {e.gpa?.trim() ? (
                        <p className="text-xs text-slate-500 mt-0.5">
                          GPA: {e.gpa.trim()}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </ResumeSection>
              )}

              {/* Projects */}
              {includeProjects && resume.projects.length > 0 && (
                <ResumeSection title="Projects">
                  {resume.projects.map((p, i) => (
                    <div key={i} className={i > 0 ? "mt-3" : ""}>
                      <div className="flex justify-between items-baseline">
                        <span className="font-semibold text-sm text-slate-900">
                          {p.name}
                        </span>
                        {p.url && (
                          <span className="text-xs text-indigo-500 ml-2 shrink-0">
                            {p.url}
                          </span>
                        )}
                      </div>
                      {p.description && (
                        <p className="text-sm text-slate-700 mt-0.5">
                          {p.description}
                        </p>
                      )}
                      {(p.bullets ?? []).length > 0 && (
                        <ul className="list-disc list-outside ml-4 space-y-0.5 mt-0.5">
                          {(p.bullets ?? []).map((b, bi) => (
                            <li key={bi} className="text-sm leading-snug text-slate-700">
                              {b}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </ResumeSection>
              )}

              {/* Certifications */}
              {includeCertifications && resume.certifications.length > 0 && (
                <ResumeSection title="Certifications">
                  <ul className="list-disc list-outside ml-4 space-y-0.5">
                    {resume.certifications.map((c, i) => (
                      <li key={i} className="text-sm text-slate-700">
                        {c.name} &mdash; {c.issuer} ({c.year})
                      </li>
                    ))}
                  </ul>
                </ResumeSection>
              )}
            </div>
          ) : (
            <div className="p-4 h-full">
              {blobUrl ? (
                <iframe
                  src={blobUrl}
                  className="w-full h-full rounded-lg border border-slate-200 bg-white"
                  title="Resume PDF Preview"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                  Generating preview...
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResumeSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="border-b border-slate-300 mb-2 pb-0.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          {title}
        </h2>
      </div>
      {children}
    </div>
  );
}
