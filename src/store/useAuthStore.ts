import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { Profile } from "@/lib/profile"

export interface AuthUser {
  email: string
  name: string
}

interface AuthState {
  user: AuthUser | null
  /** Perfil de la cuenta activa (derivado de `profiles[user.email]`); null hasta terminar el onboarding. */
  profile: Profile | null
  /** Un perfil por cuenta: cambiar de cuenta nunca pisa ni hereda el perfil de otra. */
  profiles: Record<string, Profile>
  login: (email: string) => void
  register: (email: string) => void
  completeOnboarding: (profile: Profile) => void
  logout: () => void
}

const normalize = (email: string) => email.trim().toLowerCase()
const nameFrom = (email: string) => email.split("@")[0] || "Manada"

// Mock adapter (Sprint 1): sin backend, la sesión vive en localStorage.
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      profiles: {},
      login: (raw) => {
        const email = normalize(raw)
        const profile = get().profiles[email] ?? null
        set({ user: { email, name: profile?.fursonaName ?? nameFrom(email) }, profile })
      },
      register: (raw) => {
        const email = normalize(raw)
        // Registrar una cuenta nueva parte de cero: se descarta cualquier perfil previo de ese email.
        set((s) => {
          const rest = { ...s.profiles }
          delete rest[email]
          return { user: { email, name: nameFrom(email) }, profile: null, profiles: rest }
        })
      },
      completeOnboarding: (profile) =>
        set((s) => {
          if (!s.user) return {}
          return {
            profile,
            profiles: { ...s.profiles, [s.user.email]: profile },
            user: { ...s.user, name: profile.fursonaName },
          }
        }),
      // El perfil sigue guardado en `profiles`; solo se desvincula de la sesión.
      logout: () => set({ user: null, profile: null }),
    }),
    {
      name: "auth-mock:v1",
      version: 2,
      // v1 guardaba un único `profile` global: se asocia a la cuenta que estaba activa.
      migrate: (persisted, version) => {
        const s = (persisted ?? {}) as Partial<AuthState>
        if (version < 2) {
          const profiles = { ...(s.profiles ?? {}) }
          if (s.user && s.profile) profiles[s.user.email] = s.profile
          return { ...s, profiles, profile: s.user ? s.profile ?? null : null } as AuthState
        }
        return s as AuthState
      },
    },
  ),
)
