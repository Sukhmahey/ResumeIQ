"use client";

import { useState } from "react";
import { UseFormReturn, useFieldArray } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";

function TechStackInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (techs: string[]) => void;
}) {
  const [input, setInput] = useState("");

  const addTech = () => {
    const trimmed = input.trim();
    if (!trimmed || value.includes(trimmed)) return;
    onChange([...value, trimmed]);
    setInput("");
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-1">Tech Stack</label>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addTech();
          }
        }}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
        placeholder="Type a technology and press Enter..."
      />
      <div className="flex flex-wrap gap-2 mt-2">
        {value.map((tech, i) => (
          <span
            key={i}
            className="flex items-center gap-1 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
          >
            {tech}
            <button
              type="button"
              onClick={() => onChange(value.filter((_, idx) => idx !== i))}
              className="text-gray-400 hover:text-gray-600 ml-1"
            >
              ✕
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ProjectsStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const { register, control, watch, setValue } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "projects",
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Projects</h2>
        <button
          type="button"
          onClick={() =>
            append({
              name: "",
              description: "",
              techStack: [],
              url: "",
            })
          }
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          + Add Project
        </button>
      </div>

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="border border-gray-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex justify-between items-center">
            <span className="font-medium text-sm">Project {index + 1}</span>
            <button
              type="button"
              onClick={() => remove(index)}
              className="text-red-400 text-sm hover:text-red-600"
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Project Name *
              </label>
              <input
                {...register(`projects.${index}.name`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="ResumeIQ"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">URL</label>
              <input
                type="url"
                {...register(`projects.${index}.url`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="https://github.com/..."
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Description *
            </label>
            <textarea
              {...register(`projects.${index}.description`)}
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none"
              placeholder="What does this project do?"
            />
          </div>
          <TechStackInput
            value={watch(`projects.${index}.techStack`) || []}
            onChange={(techs) =>
              setValue(`projects.${index}.techStack`, techs, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          />
        </div>
      ))}

      {fields.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">
          No projects added yet. Click &quot;+ Add Project&quot; to start.
        </p>
      )}
    </div>
  );
}
