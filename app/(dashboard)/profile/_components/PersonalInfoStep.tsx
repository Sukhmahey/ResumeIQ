import { UseFormReturn } from "react-hook-form";
import { ProfileFormData } from "@/lib/validations/profile";

export default function PersonalInfoStep({
  form,
}: {
  form: UseFormReturn<ProfileFormData>;
}) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Personal Info</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name *</label>
          <input
            {...register("fullName")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="John Smith"
          />
          {errors.fullName && (
            <p className="text-red-500 text-xs mt-1">
              {errors.fullName.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email *</label>
          <input
            type="email"
            {...register("email")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="john@example.com"
          />
          {errors.email && (
            <p className="text-red-500 text-xs mt-1">
              {errors.email.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input
            type="tel"
            {...register("phone")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="+1 234 567 8900"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">City</label>
          <input
            {...register("city")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Vancouver"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Province / State</label>
          <input
            {...register("province")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="British Columbia"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Country</label>
          <input
            {...register("country")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Canada"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">LinkedIn URL</label>
          <input
            type="url"
            {...register("linkedin")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="https://linkedin.com/in/..."
          />
          {errors.linkedin && (
            <p className="text-red-500 text-xs mt-1">
              {errors.linkedin.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">GitHub URL</label>
          <input
            type="url"
            {...register("github")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="https://github.com/..."
          />
          {errors.github && (
            <p className="text-red-500 text-xs mt-1">
              {errors.github.message}
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Portfolio / Website</label>
          <input
            type="url"
            {...register("portfolio")}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            placeholder="https://yoursite.com"
          />
          {errors.portfolio && (
            <p className="text-red-500 text-xs mt-1">
              {errors.portfolio.message}
            </p>
          )}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">
          Professional Summary
        </label>
        <textarea
          {...register("summary")}
          rows={4}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none"
          placeholder="Brief summary of your experience and goals..."
        />
      </div>
    </div>
  );
}
