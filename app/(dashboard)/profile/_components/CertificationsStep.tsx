import { UseFormReturn, useFieldArray } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 30 }, (_, i) =>
  String(currentYear + 2 - i),
);

export default function CertificationsStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const { register, control } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "certifications",
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-medium">Certifications</h2>
        <button
          type="button"
          onClick={() => append({ name: "", issuer: "", year: "" })}
          className="text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
        >
          + Add Certification
        </button>
      </div>

      {fields.map((field, index) => (
        <div
          key={field.id}
          className="border border-gray-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex justify-between items-center">
            <span className="font-medium text-sm">
              Certification {index + 1}
            </span>
            <button
              type="button"
              onClick={() => remove(index)}
              className="text-red-400 text-sm hover:text-red-600"
            >
              Remove
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name *</label>
              <input
                {...register(`certifications.${index}.name`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="AWS Solutions Architect"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Issuer *
              </label>
              <input
                {...register(`certifications.${index}.issuer`)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Amazon"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Year *</label>
              <select
                {...register(`certifications.${index}.year`)}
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
          </div>
        </div>
      ))}

      {fields.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-8">
          No certifications added yet. Click &quot;+ Add Certification&quot; to
          start.
        </p>
      )}
    </div>
  );
}
