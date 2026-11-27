import { create } from "zustand"
import { persist } from "zustand/middleware"

export type ProfileVisibility = "public" | "matches" | "private"
export type LocationPrivacy = "approximate" | "city" | "hidden"

export interface AccountSettings {
  visibility: ProfileVisibility
  location: LocationPrivacy
}

export const DEFAULT_SETTINGS: AccountSettings = { visibility: "public", location: "approximate" }

interface SettingsState {
  /** Ajustes por email: cada cuenta conserva los suyos. */
  byEmail: Record<string, AccountSettings>
  update: (email: string, patch: Partial<AccountSettings>) => void
}

export const useAccountSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      byEmail: {},
      update: (email, patch) =>
        set((s) => ({ byEmail: { ...s.byEmail, [email]: { ...DEFAULT_SETTINGS, ...s.byEmail[email], ...patch } } })),
    }),
    { name: "account-settings:v1" },
  ),
)

export const useAccountSettings = (email: string | undefined): AccountSettings =>
  useAccountSettingsStore((s) => (email ? s.byEmail[email] : undefined)) ?? DEFAULT_SETTINGS
