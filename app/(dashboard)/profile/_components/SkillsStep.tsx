"use client";

import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";

export default function SkillsStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const {
    watch,
    setValue,
    formState: { errors },
  } = form;

  const [skillInput, setSkillInput] = useState("");
  const skills = watch("skills");

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    const current = watch("skills") || [];
    if (current.includes(trimmed)) return;
    setValue("skills", [...current, trimmed], { shouldValidate: true, shouldDirty: true });
    setSkillInput("");
  };

  const removeSkill = (index: number) => {
    const updated = skills.filter((_, i) => i !== index);
    setValue("skills", updated, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Skills</h2>
      <div className="flex gap-2">
        <input
          value={skillInput}
          onChange={(e) => setSkillInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill();
            }
          }}
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm"
          placeholder="Type a skill and press Enter..."
        />
      </div>
      <div className="flex flex-wrap gap-2 mt-2">
        {skills?.map((skill, index) => (
          <span
            key={index}
            className="flex items-center gap-1 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
          >
            {skill}
            <button
              type="button"
              onClick={() => removeSkill(index)}
              className="text-gray-400 hover:text-gray-600 ml-1"
            >
              ✕
            </button>
          </span>
        ))}
      </div>
      {errors.skills && (
        <p className="text-red-500 text-xs">{errors.skills.message}</p>
      )}
    </div>
  );
}
