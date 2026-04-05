"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm, FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, ProfileFormData } from "@/lib/validations/profile";
import { useProfileStore } from "@/store/profileStore";
import PersonalInfoStep from "./_components/PersonalInfoStep";
import WorkExperienceStep from "./_components/WorkExperienceStep";
import EducationStep from "./_components/EducationStep";
import SkillsStep from "./_components/SkillsStep";
import ProjectsStep from "./_components/ProjectsStep";
import CertificationsStep from "./_components/CertificationsStep";
import Toast, { ToastData } from "./_components/Toast";

const STEPS = [
  "Personal Info",
  "Work Experience",
  "Education",
  "Skills",
  "Projects",
  "Certifications",
];

const STEP_FIELDS: (keyof ProfileFormData)[][] = [
  ["fullName", "email", "phone", "city", "province", "country", "linkedin", "github", "portfolio", "summary"],
  ["workExperience"],
  ["education"],
  ["skills"],
  ["projects"],
  ["certifications"],
];

export default function ProfilePage() {
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const setProfile = useProfileStore((state) => state.setProfile);

  const addToast = useCallback((message: string, type: "error" | "success" = "error") => {
    setToasts((prev) => [...prev, { id: Date.now(), message, type }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const extractErrors = (errors: FieldErrors<ProfileFormData>, fields: (keyof ProfileFormData)[]) => {
    const messages: string[] = [];
    for (const field of fields) {
      const err = errors[field];
      if (!err) continue;
      if (err.message) {
        messages.push(err.message as string);
      } else if (err.root?.message) {
        messages.push(err.root.message as string);
      } else if (Array.isArray(err)) {
        for (const item of err) {
          if (!item) continue;
          for (const val of Object.values(item)) {
            if ((val as { message?: string })?.message) {
              messages.push((val as { message: string }).message);
            }
          }
        }
      }
    }
    return messages;
  };

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      city: "",
      province: "",
      country: "",
      linkedin: "",
      github: "",
      portfolio: "",
      summary: "",
      skills: [],
      workExperience: [],
      education: [],
      projects: [],
      certifications: [],
    },
  });

  const { isDirty } = form.formState;

  const saveProfile = useCallback(async () => {
    const data = form.getValues();
    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to save");
      const saved = await res.json();
      setProfile(saved);
      form.reset(data);
      addToast("Profile saved successfully", "success");
    } catch (e) {
      console.error(e);
      addToast("Failed to save profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }, [form, setProfile, addToast]);

  const validateStep = useCallback(
    async (step: number) => {
      const valid = await form.trigger(STEP_FIELDS[step]);
      if (valid) {
        setCompletedSteps((prev) => new Set(prev).add(step));
      } else {
        const messages = extractErrors(form.formState.errors, STEP_FIELDS[step]);
        if (messages.length > 0) {
          addToast(messages[0]);
        } else {
          addToast(`Please fix the errors in "${STEPS[step]}" before continuing.`);
        }
      }
      return valid;
    },
    [form, addToast],
  );

  const handleNext = useCallback(async () => {
    const valid = await validateStep(currentStep);
    if (!valid) return;
    if (isDirty) await saveProfile();
    setCurrentStep((s) => s + 1);
  }, [currentStep, isDirty, validateStep, saveProfile]);

  const handleSave = useCallback(async () => {
    const valid = await validateStep(currentStep);
    if (!valid) return;
    await saveProfile();
  }, [currentStep, validateStep, saveProfile]);

  const canGoToStep = (target: number) => {
    for (let i = 0; i < target; i++) {
      if (!completedSteps.has(i)) return false;
    }
    return true;
  };

  useEffect(() => {
    const loadProfile = async () => {
      setIsProfileLoading(true);
      try {
        const res = await fetch("/api/profile");
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;
        form.reset({
          fullName: data.fullName ?? "",
          email: data.email ?? "",
          phone: data.phone ?? "",
          city: data.city ?? "",
          province: data.province ?? "",
          country: data.country ?? "",
          linkedin: data.linkedin ?? "",
          github: data.github ?? "",
          portfolio: data.portfolio ?? "",
          summary: data.summary ?? "",
          skills: data.skills ?? [],
          workExperience: (data.workExperience ?? []).map(
            (w: { city?: string | null; country?: string | null }) => ({
              ...w,
              city: w.city ?? "",
              country: w.country ?? "",
            }),
          ),
          education: (data.education ?? []).map(
            (e: { startDate?: string | null; endDate?: string | null; gpa?: string | null; city?: string | null; country?: string | null }) => ({
              ...e,
              startDate: e.startDate ?? "",
              endDate: e.endDate ?? "",
              gpa: e.gpa ?? "",
              city: e.city ?? "",
              country: e.country ?? "",
            }),
          ),
          projects: (data.projects ?? []).map(
            (p: { description?: string | null; bullets?: string[] | null }) => ({
              ...p,
              description: p.description ?? "",
              bullets: p.bullets ?? [],
            }),
          ),
          certifications: data.certifications ?? [],
        });
        setProfile(data);
        setCompletedSteps(new Set(STEPS.map((_, i) => i)));
      } catch (e) {
        console.error(e);
      } finally {
        setIsProfileLoading(false);
      }
    };

    loadProfile();
  }, [form, setProfile]);

  const stepComponents = [
    <PersonalInfoStep key="personal" form={form} />,
    <WorkExperienceStep key="work" form={form} />,
    <EducationStep key="education" form={form} />,
    <SkillsStep key="skills" form={form} />,
    <ProjectsStep key="projects" form={form} />,
    <CertificationsStep key="certs" form={form} />,
  ];

  if (isProfileLoading) {
    return (
      <div className="max-w-3xl mx-auto min-h-[50vh] flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-600">Loading your profile…</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Toast toasts={toasts} onDismiss={dismissToast} />
      <h1 className="text-2xl font-semibold mb-2">Profile Builder</h1>
      <p className="text-gray-500 mb-8">
        Fill in your details once — use them for every job application
      </p>

      <div className="flex gap-2 mb-8 flex-wrap">
        {STEPS.map((step, index) => {
          const accessible = index === currentStep || canGoToStep(index);
          return (
            <button
              key={step}
              type="button"
              disabled={!accessible}
              onClick={() => accessible && setCurrentStep(index)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                currentStep === index
                  ? "bg-gray-900 text-white"
                  : completedSteps.has(index)
                    ? "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                    : accessible
                      ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      : "bg-gray-50 text-gray-300 cursor-not-allowed"
              }`}
            >
              {index + 1}. {step}
            </button>
          );
        })}
      </div>

      <div className="space-y-6">
        {stepComponents[currentStep]}

        <div className="flex justify-between pt-6 border-t border-gray-100">
          <button
            type="button"
            onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            disabled={currentStep === 0}
            className="px-6 py-2 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 hover:bg-gray-50 transition-colors"
          >
            Previous
          </button>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || isSaving}
              className="px-6 py-2 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 hover:bg-gray-50 transition-colors"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>

            {currentStep < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-700 transition-colors"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={!isDirty || isSaving}
                className="px-6 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium disabled:opacity-60 hover:bg-gray-700 transition-colors"
              >
                {isSaving ? "Saving..." : "Save Profile"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
