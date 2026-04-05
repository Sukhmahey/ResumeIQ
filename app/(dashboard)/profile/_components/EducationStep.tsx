import { UseFormReturn, useFieldArray } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 50 }, (_, i) =>
  String(currentYear + 5 - i),
);

export default function EducationStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const { register, control } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "education",
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Education</h2>
        <button
          type="button"
          onClick={() =>
            append({
              institution: "",
              degree: "",
              field: "",
              startDate: "",
              endDate: "",
              graduationYear: "",
              gpa: "",
              city: "",
              country: "",
            })
          }
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          + Add Education
        </button>
      </div>

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="border border-gray-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex justify-between items-center">
            <span className="font-medium text-sm">Education {index + 1}</span>
            <button
              type="button"
              onClick={() => remove(index)}
              className="text-red-400 text-sm hover:text-red-600"
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Institution *
              </label>
              <input
                {...register(`education.${index}.institution`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="University of British Columbia"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Degree *
              </label>
              <input
                {...register(`education.${index}.degree`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Bachelor of Science"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Field of Study *
              </label>
              <input
                {...register(`education.${index}.field`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Computer Science"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Start Date
              </label>
              <input
                type="month"
                {...register(`education.${index}.startDate`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                End Date
              </label>
              <input
                type="month"
                {...register(`education.${index}.endDate`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Graduation Year *
              </label>
              <select
                {...register(`education.${index}.graduationYear`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="">Select year</option>
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                City
              </label>
              <input
                {...register(`education.${index}.city`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Vancouver"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Country
              </label>
              <input
                {...register(`education.${index}.country`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Canada"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">
                GPA (optional)
              </label>
              <input
                {...register(`education.${index}.gpa`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm max-w-xs"
                placeholder="e.g. 3.8, 3.8/4.0"
              />
            </div>
          </div>
        </div>
      ))}

      {fields.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">
          No education added yet. Click &quot;+ Add Education&quot; to start.
        </p>
      )}
    </div>
  );
}
