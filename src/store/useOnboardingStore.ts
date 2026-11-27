import { create } from "zustand"
import { persist } from "zustand/middleware"
import { EMPTY_PROFILE, type Profile } from "@/lib/profile"

interface OnboardingState {
  draft: Profile
  patch: (p: Partial<Profile>) => void
  reset: () => void
}

// Auto-save de cada cambio: permite retomar tras recargar (clave onboarding:v1).
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      draft: EMPTY_PROFILE,
      patch: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
      reset: () => set({ draft: EMPTY_PROFILE }),
    }),
    { name: "onboarding:v1" },
  ),
)
