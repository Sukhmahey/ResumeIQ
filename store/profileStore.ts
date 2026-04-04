import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserProfile } from "@/types/profile";

interface ProfileStore {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  resetProfile: () => void;
}

const defaultProfile: UserProfile = {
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
};

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set) => ({
      profile: defaultProfile,
      setProfile: (profile) => set({ profile }),
      updateProfile: (partial) =>
        set((state) => ({
          profile: { ...state.profile, ...partial } as UserProfile,
        })),
      resetProfile: () => set({ profile: defaultProfile }),
    }),
    { name: "resumeiq-profile" },
  ),
);
