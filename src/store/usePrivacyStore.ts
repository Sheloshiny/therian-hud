import { create } from "zustand"
import { persist } from "zustand/middleware"

export type PrivacyMode = "standard" | "fetish"

interface PrivacyState {
  mode: PrivacyMode
  toggleMode: () => void
  setMode: (mode: PrivacyMode) => void
}

export const usePrivacyStore = create<PrivacyState>()(
  persist(
    (set) => ({
      mode: "standard",
      toggleMode: () => set((s) => ({ mode: s.mode === "standard" ? "fetish" : "standard" })),
      setMode: (mode) => set({ mode }),
    }),
    {
      name: "privacy-mode",
      partialize: (s) => ({ mode: s.mode }),
    },
  ),
)
