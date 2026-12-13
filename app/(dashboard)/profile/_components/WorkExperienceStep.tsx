import { useCallback } from "react";
import { UseFormReturn, useFieldArray } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";
import { sortWorkExperienceByCurrentThenStartDate } from "@/lib/sortWorkExperience";

export default function WorkExperienceStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const { register, control, watch, getValues } = form;
  const { fields, append, remove, update, replace } = useFieldArray({
    control,
    name: "workExperience",
  });

  const reorderByPriority = useCallback(() => {
    const list = getValues("workExperience");
    replace(sortWorkExperienceByCurrentThenStartDate(list));
  }, [getValues, replace]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Work Experience</h2>
        <button
          type="button"
          onClick={() => {
            append({
              company: "",
              role: "",
              city: "",
              country: "",
              startDate: "",
              endDate: "",
              current: false,
              bullets: [""],
            });
            queueMicrotask(() => reorderByPriority());
          }}
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          + Add Experience
        </button>
      </div>

      {fields.map((field, index) => {
        const isCurrent = watch(`workExperience.${index}.current`);

        return (
          <div
            key={field.id}
            className="border border-gray-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex justify-between items-center">
              <span className="font-medium text-sm">
                Experience {index + 1}
              </span>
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
                  Company *
                </label>
                <input
                  {...register(`workExperience.${index}.company`)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="Acme Inc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Role *
                </label>
                <input
                  {...register(`workExperience.${index}.role`)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="Software Engineer"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  City
                </label>
                <input
                  {...register(`workExperience.${index}.city`)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="San Francisco"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Country
                </label>
                <input
                  {...register(`workExperience.${index}.country`)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="United States"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Start Date *
                </label>
                <input
                  type="month"
                  {...register(`workExperience.${index}.startDate`, {
                    onBlur: () => reorderByPriority(),
                  })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  End Date
                </label>
                <input
                  type="month"
                  {...register(`workExperience.${index}.endDate`)}
                  disabled={isCurrent}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:bg-gray-50 disabled:text-gray-400"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                {...register(`workExperience.${index}.current`, {
                  onChange: () => reorderByPriority(),
                })}
                id={`current-${index}`}
              />
              <label htmlFor={`current-${index}`} className="text-sm">
                I currently work here
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Bullet Points
              </label>
              {watch(`workExperience.${index}.bullets`)?.map((_, bIndex) => (
                <div key={bIndex} className="flex gap-2 mb-2">
                  <input
                    {...register(
                      `workExperience.${index}.bullets.${bIndex}`,
                    )}
                    className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm"
                    placeholder="Describe an achievement or responsibility..."
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const bullets = [
                        ...watch(`workExperience.${index}.bullets`),
                      ];
                      bullets.splice(bIndex, 1);
                      update(index, {
                        ...watch(`workExperience.${index}`),
                        bullets,
                      });
                    }}
                    className="text-red-400 text-sm px-2"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const bullets =
                    watch(`workExperience.${index}.bullets`) || [];
                  update(index, {
                    ...watch(`workExperience.${index}`),
                    bullets: [...bullets, ""],
                  });
                }}
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
              >
                + Add bullet
              </button>
            </div>
          </div>
        );
      })}

      {fields.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">
          No experience added yet. Click &quot;+ Add Experience&quot; to start.
        </p>
      )}
    </div>
  );
}
