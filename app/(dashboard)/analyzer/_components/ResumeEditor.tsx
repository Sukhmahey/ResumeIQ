"use client";

import { useState, useCallback } from "react";
import { ProposedResume } from "@/types/analysis";
import { ResumePersonalInfo } from "@/types/profile";

interface ResumeEditorProps {
  resume: ProposedResume;
  personalInfo: ResumePersonalInfo;
  onUpdate: (updates: Partial<ProposedResume>) => void;
  onUpdatePersonal: (updates: Partial<ResumePersonalInfo>) => void;
  changedSummary: boolean;
  addedSkills: string[];
  improvedBullets: string[];
  includeSkills: boolean;
  includeProjects: boolean;
  includeCertifications: boolean;
  excludedExperiences: Set<number>;
  onToggleSkills: (v: boolean) => void;
  onToggleProjects: (v: boolean) => void;
  onToggleCertifications: (v: boolean) => void;
  onToggleExperience: (index: number) => void;
}

export default function ResumeEditor({
  resume,
  personalInfo,
  onUpdate,
  onUpdatePersonal,
  changedSummary,
  addedSkills,
  improvedBullets,
  includeSkills,
  includeProjects,
  includeCertifications,
  excludedExperiences,
  onToggleSkills,
  onToggleProjects,
  onToggleCertifications,
  onToggleExperience,
}: ResumeEditorProps) {
  const [newSkill, setNewSkill] = useState("");

  const wordCount = resume.summary.trim().split(/\s+/).filter(Boolean).length;

  const updateWorkExperience = useCallback(
    (index: number, updates: Partial<ProposedResume["workExperience"][0]>) => {
      const next = resume.workExperience.map((w, i) =>
        i === index ? { ...w, ...updates } : w,
      );
      onUpdate({ workExperience: next });
    },
    [resume.workExperience, onUpdate],
  );

  const updateBullet = useCallback(
    (expIndex: number, bulletIndex: number, value: string) => {
      const next = resume.workExperience.map((w, i) => {
        if (i !== expIndex) return w;
        const bullets = [...w.bullets];
        bullets[bulletIndex] = value;
        return { ...w, bullets };
      });
      onUpdate({ workExperience: next });
    },
    [resume.workExperience, onUpdate],
  );

  const removeBullet = useCallback(
    (expIndex: number, bulletIndex: number) => {
      const next = resume.workExperience.map((w, i) => {
        if (i !== expIndex) return w;
        return { ...w, bullets: w.bullets.filter((_, j) => j !== bulletIndex) };
      });
      onUpdate({ workExperience: next });
    },
    [resume.workExperience, onUpdate],
  );

  const addBullet = useCallback(
    (expIndex: number) => {
      const next = resume.workExperience.map((w, i) => {
        if (i !== expIndex) return w;
        return { ...w, bullets: [...w.bullets, ""] };
      });
      onUpdate({ workExperience: next });
    },
    [resume.workExperience, onUpdate],
  );

  const removeExperience = useCallback(
    (index: number) => {
      onUpdate({
        workExperience: resume.workExperience.filter((_, i) => i !== index),
      });
    },
    [resume.workExperience, onUpdate],
  );

  const addSkill = useCallback(() => {
    const skill = newSkill.trim();
    if (!skill || resume.skills.includes(skill)) return;
    onUpdate({ skills: [...resume.skills, skill] });
    setNewSkill("");
  }, [newSkill, resume.skills, onUpdate]);

  const removeSkill = useCallback(
    (skill: string) => {
      onUpdate({ skills: resume.skills.filter((s) => s !== skill) });
    },
    [resume.skills, onUpdate],
  );

  const updateEducation = useCallback(
    (index: number, updates: Partial<ProposedResume["education"][0]>) => {
      const next = resume.education.map((e, i) =>
        i === index ? { ...e, ...updates } : e,
      );
      onUpdate({ education: next });
    },
    [resume.education, onUpdate],
  );

  const removeEducation = useCallback(
    (index: number) => {
      onUpdate({ education: resume.education.filter((_, i) => i !== index) });
    },
    [resume.education, onUpdate],
  );

  const addEducation = useCallback(() => {
    onUpdate({
      education: [
        ...resume.education,
        {
          institution: "",
          degree: "",
          field: "",
          startDate: "",
          endDate: "",
          graduationYear: "",
          gpa: "",
          city: "",
          country: "",
        },
      ],
    });
  }, [resume.education, onUpdate]);

  const updateProject = useCallback(
    (index: number, updates: Partial<ProposedResume["projects"][0]>) => {
      const next = resume.projects.map((p, i) =>
        i === index ? { ...p, ...updates } : p,
      );
      onUpdate({ projects: next });
    },
    [resume.projects, onUpdate],
  );

  const removeProject = useCallback(
    (index: number) => {
      onUpdate({ projects: resume.projects.filter((_, i) => i !== index) });
    },
    [resume.projects, onUpdate],
  );

  const addProject = useCallback(() => {
    onUpdate({
      projects: [
        ...resume.projects,
        { name: "", description: "", bullets: [""], techStack: [], url: "" },
      ],
    });
  }, [resume.projects, onUpdate]);

  const updateProjectBullet = useCallback(
    (projIndex: number, bulletIndex: number, value: string) => {
      const next = resume.projects.map((p, i) => {
        if (i !== projIndex) return p;
        const bullets = [...(p.bullets ?? [])];
        bullets[bulletIndex] = value;
        return { ...p, bullets };
      });
      onUpdate({ projects: next });
    },
    [resume.projects, onUpdate],
  );

  const removeProjectBullet = useCallback(
    (projIndex: number, bulletIndex: number) => {
      const next = resume.projects.map((p, i) => {
        if (i !== projIndex) return p;
        return { ...p, bullets: (p.bullets ?? []).filter((_, j) => j !== bulletIndex) };
      });
      onUpdate({ projects: next });
    },
    [resume.projects, onUpdate],
  );

  const addProjectBullet = useCallback(
    (projIndex: number) => {
      const next = resume.projects.map((p, i) => {
        if (i !== projIndex) return p;
        return { ...p, bullets: [...(p.bullets ?? []), ""] };
      });
      onUpdate({ projects: next });
    },
    [resume.projects, onUpdate],
  );

  const updateCertification = useCallback(
    (index: number, updates: Partial<ProposedResume["certifications"][0]>) => {
      const next = resume.certifications.map((c, i) =>
        i === index ? { ...c, ...updates } : c,
      );
      onUpdate({ certifications: next });
    },
    [resume.certifications, onUpdate],
  );

  const removeCertification = useCallback(
    (index: number) => {
      onUpdate({
        certifications: resume.certifications.filter((_, i) => i !== index),
      });
    },
    [resume.certifications, onUpdate],
  );

  const addCertification = useCallback(() => {
    onUpdate({
      certifications: [
        ...resume.certifications,
        { name: "", issuer: "", year: "" },
      ],
    });
  }, [resume.certifications, onUpdate]);

  const inputClass =
    "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-300 placeholder:text-slate-300 transition-colors";
  const labelClass = "text-xs font-medium text-slate-500 mb-1 block";

  return (
    <div className="space-y-5">
      {/* Personal Info */}
      <section className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Personal Info
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <div>
            <label className={labelClass}>Full Name</label>
            <input
              type="text"
              value={personalInfo.fullName}
              onChange={(e) => onUpdatePersonal({ fullName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="text"
              value={personalInfo.email}
              onChange={(e) => onUpdatePersonal({ email: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input
              type="text"
              value={personalInfo.phone}
              onChange={(e) => onUpdatePersonal({ phone: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Location</label>
            <input
              type="text"
              value={[personalInfo.city, personalInfo.province, personalInfo.country].filter(Boolean).join(", ")}
              onChange={(e) => {
                const parts = e.target.value.split(",").map((s) => s.trim());
                onUpdatePersonal({
                  city: parts[0] ?? "",
                  province: parts[1] ?? "",
                  country: parts[2] ?? "",
                });
              }}
              className={inputClass}
              placeholder="City, Province, Country"
            />
          </div>
          <div>
            <label className={labelClass}>LinkedIn</label>
            <input
              type="text"
              value={personalInfo.linkedin}
              onChange={(e) => onUpdatePersonal({ linkedin: e.target.value })}
              className={inputClass}
              placeholder="Clear to remove from resume"
            />
          </div>
          <div>
            <label className={labelClass}>GitHub</label>
            <input
              type="text"
              value={personalInfo.github}
              onChange={(e) => onUpdatePersonal({ github: e.target.value })}
              className={inputClass}
              placeholder="Clear to remove from resume"
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Portfolio</label>
            <input
              type="text"
              value={personalInfo.portfolio}
              onChange={(e) => onUpdatePersonal({ portfolio: e.target.value })}
              className={inputClass}
              placeholder="Clear to remove from resume"
            />
          </div>
        </div>
      </section>

      {/* Summary */}
      <section className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
          Professional Summary
        </h3>
        <textarea
          value={resume.summary}
          onChange={(e) => onUpdate({ summary: e.target.value })}
          rows={3}
          className={`${inputClass} resize-none ${
            changedSummary
              ? "ring-2 ring-emerald-200 border-emerald-300 bg-emerald-50/30"
              : ""
          }`}
          placeholder="Write a 40-60 word professional summary..."
        />
        <p
          className={`text-xs mt-1.5 font-medium ${
            wordCount >= 40 && wordCount <= 60
              ? "text-emerald-600"
              : wordCount >= 30 && wordCount <= 70
                ? "text-amber-600"
                : "text-red-500"
          }`}
        >
          {wordCount} words (target: 40-60)
        </p>
      </section>

      {/* Work Experience */}
      <section className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
          Work Experience
        </h3>
        <div className="space-y-5">
          {resume.workExperience.map((w, wi) => {
            const included = !excludedExperiences.has(wi);
            return (
            <div
              key={wi}
              className={`border rounded-lg p-4 ${included ? "border-slate-100 bg-slate-50/50" : "border-dashed border-slate-300 bg-slate-50/30"}`}
            >
              <label className="flex items-center gap-2 cursor-pointer mb-3">
                <input
                  type="checkbox"
                  checked={included}
                  onChange={() => onToggleExperience(wi)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-medium text-slate-500">
                  {included ? "Included in PDF" : "Excluded from PDF"}
                </span>
                {!included && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-400 ml-auto">
                    {w.role} at {w.company}
                  </span>
                )}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className={labelClass}>Role</label>
                  <input
                    type="text"
                    value={w.role}
                    onChange={(e) =>
                      updateWorkExperience(wi, { role: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Software Engineer"
                  />
                </div>
                <div>
                  <label className={labelClass}>Company</label>
                  <input
                    type="text"
                    value={w.company}
                    onChange={(e) =>
                      updateWorkExperience(wi, { company: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Acme Corp"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className={labelClass}>City</label>
                  <input
                    type="text"
                    value={w.city ?? ""}
                    onChange={(e) =>
                      updateWorkExperience(wi, { city: e.target.value })
                    }
                    className={inputClass}
                    placeholder="San Francisco"
                  />
                </div>
                <div>
                  <label className={labelClass}>Country</label>
                  <input
                    type="text"
                    value={w.country ?? ""}
                    onChange={(e) =>
                      updateWorkExperience(wi, { country: e.target.value })
                    }
                    className={inputClass}
                    placeholder="United States"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <label className={labelClass}>Start Date</label>
                  <input
                    type="text"
                    value={w.startDate}
                    onChange={(e) =>
                      updateWorkExperience(wi, { startDate: e.target.value })
                    }
                    className={inputClass}
                    placeholder="YYYY-MM"
                  />
                </div>
                <div>
                  <label className={labelClass}>End Date</label>
                  <input
                    type="text"
                    value={w.endDate ?? ""}
                    onChange={(e) =>
                      updateWorkExperience(wi, { endDate: e.target.value })
                    }
                    className={inputClass}
                    placeholder="YYYY-MM"
                    disabled={w.current}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={w.current}
                      onChange={(e) =>
                        updateWorkExperience(wi, {
                          current: e.target.checked,
                          endDate: e.target.checked ? "" : w.endDate,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Current role
                  </label>
                </div>
              </div>

              <label className={labelClass}>Bullets</label>
              {w.bullets.length === 0 && (
                <p className="text-xs text-amber-600 mb-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  No bullets yet — each experience should have at least 3 bullet points tailored to the job description.
                </p>
              )}
              <div className="space-y-2">
                {w.bullets.map((bullet, bi) => (
                  <div key={bi} className="flex gap-2">
                    <textarea
                      value={bullet}
                      onChange={(e) => updateBullet(wi, bi, e.target.value)}
                      rows={2}
                      className={`${inputClass} resize-none flex-1 ${
                        improvedBullets.includes(bullet)
                          ? "ring-2 ring-emerald-200 border-emerald-300 bg-emerald-50/30"
                          : ""
                      }`}
                      placeholder="Describe an achievement with metrics..."
                    />
                    <button
                      type="button"
                      onClick={() => removeBullet(wi, bi)}
                      className="shrink-0 w-8 h-8 mt-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center"
                      title="Remove bullet"
                    >
                      &#10005;
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addBullet(wi)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
                >
                  + Add Bullet
                </button>
              </div>

              {resume.workExperience.length > 1 && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeExperience(wi)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                  >
                    Remove Entry
                  </button>
                </div>
              )}
            </div>
            );
          })}
        </div>
      </section>

      {/* Skills */}
      <section className={`border rounded-xl p-5 shadow-sm ${includeSkills ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50/50"}`}>
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSkills}
              onChange={(e) => onToggleSkills(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            Skills
          </label>
          {!includeSkills && (
            <span className="ml-auto text-[10px] font-normal normal-case tracking-normal text-slate-400">
              Excluded from PDF
            </span>
          )}
        </h3>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {resume.skills.map((skill) => (
            <span
              key={skill}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                addedSkills.includes(skill)
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                  : "bg-slate-100 text-slate-700 border border-slate-200"
              }`}
            >
              {skill}
              <button
                type="button"
                onClick={() => removeSkill(skill)}
                className="text-slate-400 hover:text-red-500 transition-colors ml-0.5"
              >
                &#10005;
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            className={`${inputClass} flex-1`}
            placeholder="Add a skill..."
          />
          <button
            type="button"
            onClick={addSkill}
            disabled={!newSkill.trim()}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </section>

      {/* Education */}
      <section className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm">
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Education
        </h3>
        <div className="space-y-4">
          {resume.education.map((edu, ei) => (
            <div
              key={ei}
              className="border border-slate-100 rounded-lg p-4 bg-slate-50/50"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className={labelClass}>Degree</label>
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) =>
                      updateEducation(ei, { degree: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Bachelor of Science"
                  />
                </div>
                <div>
                  <label className={labelClass}>Field of Study</label>
                  <input
                    type="text"
                    value={edu.field}
                    onChange={(e) =>
                      updateEducation(ei, { field: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Computer Science"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Institution</label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      updateEducation(ei, { institution: e.target.value })
                    }
                    className={inputClass}
                    placeholder="University of Toronto"
                  />
                </div>
                <div>
                  <label className={labelClass}>Graduation Year</label>
                  <input
                    type="text"
                    value={edu.graduationYear}
                    onChange={(e) =>
                      updateEducation(ei, { graduationYear: e.target.value })
                    }
                    className={inputClass}
                    placeholder="2024"
                  />
                </div>
                <div>
                  <label className={labelClass}>Start Date</label>
                  <input
                    type="text"
                    value={edu.startDate ?? ""}
                    onChange={(e) =>
                      updateEducation(ei, { startDate: e.target.value })
                    }
                    className={inputClass}
                    placeholder="YYYY-MM"
                  />
                </div>
                <div>
                  <label className={labelClass}>End Date</label>
                  <input
                    type="text"
                    value={edu.endDate ?? ""}
                    onChange={(e) =>
                      updateEducation(ei, { endDate: e.target.value })
                    }
                    className={inputClass}
                    placeholder="YYYY-MM"
                  />
                </div>
                <div>
                  <label className={labelClass}>City</label>
                  <input
                    type="text"
                    value={edu.city ?? ""}
                    onChange={(e) =>
                      updateEducation(ei, { city: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Vancouver"
                  />
                </div>
                <div>
                  <label className={labelClass}>Country</label>
                  <input
                    type="text"
                    value={edu.country ?? ""}
                    onChange={(e) =>
                      updateEducation(ei, { country: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Canada"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>GPA (optional)</label>
                  <input
                    type="text"
                    value={edu.gpa ?? ""}
                    onChange={(e) =>
                      updateEducation(ei, { gpa: e.target.value })
                    }
                    className={`${inputClass} max-w-xs`}
                    placeholder="e.g. 3.8, 3.8/4.0"
                  />
                </div>
              </div>
              {resume.education.length > 1 && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeEducation(ei)}
                    className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addEducation}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
          >
            + Add Education
          </button>
        </div>
      </section>

      {/* Projects */}
      <section className={`border rounded-xl p-5 shadow-sm ${includeProjects ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50/50"}`}>
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeProjects}
              onChange={(e) => onToggleProjects(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            Projects
          </label>
          {!includeProjects && (
            <span className="ml-auto text-[10px] font-normal normal-case tracking-normal text-slate-400">
              Excluded from PDF
            </span>
          )}
        </h3>
        <div className="space-y-4">
          {resume.projects.map((proj, pi) => (
            <div
              key={pi}
              className="border border-slate-100 rounded-lg p-4 bg-slate-50/50"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className={labelClass}>Project Name</label>
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) =>
                      updateProject(pi, { name: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Project name"
                  />
                </div>
                <div>
                  <label className={labelClass}>URL</label>
                  <input
                    type="text"
                    value={proj.url ?? ""}
                    onChange={(e) =>
                      updateProject(pi, { url: e.target.value })
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className={labelClass}>Description (optional)</label>
                <textarea
                  value={proj.description ?? ""}
                  onChange={(e) =>
                    updateProject(pi, { description: e.target.value })
                  }
                  rows={2}
                  className={`${inputClass} resize-none`}
                  placeholder="Brief summary of the project..."
                />
              </div>

              <label className={labelClass}>Bullets</label>
              <div className="space-y-2 mb-3">
                {(proj.bullets ?? []).map((bullet, bi) => (
                  <div key={bi} className="flex gap-2">
                    <textarea
                      value={bullet}
                      onChange={(e) => updateProjectBullet(pi, bi, e.target.value)}
                      rows={2}
                      className={`${inputClass} resize-none flex-1`}
                      placeholder="Describe a feature or achievement..."
                    />
                    <button
                      type="button"
                      onClick={() => removeProjectBullet(pi, bi)}
                      className="shrink-0 w-8 h-8 mt-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center"
                      title="Remove bullet"
                    >
                      &#10005;
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addProjectBullet(pi)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
                >
                  + Add Bullet
                </button>
              </div>

              <div>
                <label className={labelClass}>
                  Tech Stack (comma-separated)
                </label>
                <input
                  type="text"
                  value={proj.techStack.join(", ")}
                  onChange={(e) =>
                    updateProject(pi, {
                      techStack: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className={inputClass}
                  placeholder="React, TypeScript, Node.js"
                />
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeProject(pi)}
                  className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addProject}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
          >
            + Add Project
          </button>
        </div>
      </section>

      {/* Certifications */}
      <section className={`border rounded-xl p-5 shadow-sm ${includeCertifications ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50/50"}`}>
        <h3 className="font-semibold text-xs uppercase tracking-wide text-slate-500 mb-3 flex items-center gap-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeCertifications}
              onChange={(e) => onToggleCertifications(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Certifications
          </label>
          {!includeCertifications && (
            <span className="ml-auto text-[10px] font-normal normal-case tracking-normal text-slate-400">
              Excluded from PDF
            </span>
          )}
        </h3>
        <div className="space-y-4">
          {resume.certifications.map((cert, ci) => (
            <div
              key={ci}
              className="border border-slate-100 rounded-lg p-4 bg-slate-50/50"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Name</label>
                  <input
                    type="text"
                    value={cert.name}
                    onChange={(e) =>
                      updateCertification(ci, { name: e.target.value })
                    }
                    className={inputClass}
                    placeholder="AWS Solutions Architect"
                  />
                </div>
                <div>
                  <label className={labelClass}>Issuer</label>
                  <input
                    type="text"
                    value={cert.issuer}
                    onChange={(e) =>
                      updateCertification(ci, { issuer: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Amazon Web Services"
                  />
                </div>
                <div>
                  <label className={labelClass}>Year</label>
                  <input
                    type="text"
                    value={cert.year}
                    onChange={(e) =>
                      updateCertification(ci, { year: e.target.value })
                    }
                    className={inputClass}
                    placeholder="2024"
                  />
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeCertification(ci)}
                  className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addCertification}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded hover:bg-indigo-50 transition-colors"
          >
            + Add Certification
          </button>
        </div>
      </section>
    </div>
  );
}
