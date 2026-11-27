import type { PrivacyModeValue } from "@/lib/profile"

export interface Candidate {
  id: string
  name: string
  age: number
  species: string
  likes: string[]
  km: number
  therianVerified: boolean
  privacyMode: PrivacyModeValue
  likesYou: boolean
}
export interface Viewer {
  therianVerified: boolean
  privacyMode: PrivacyModeValue
}

/** Strategy: reglas de visibilidad de Discovery (tabla de la sección 3.3). */
export interface VisibilityStrategy {
  canSee(viewer: Viewer, other: Candidate): boolean
}

export const StandardVisibilityStrategy: VisibilityStrategy = {
  canSee: (_v, o) => o.privacyMode === "standard",
}

/** Un therian verificado solo ve therians verificados. */
export const TherianOnlyStrategy: VisibilityStrategy = {
  canSee: (v, o) => !v.therianVerified || o.therianVerified,
}

/** Modo fetish: solo si ambos lo tienen activo; mantiene la regla therian. */
export const FetishModeStrategy: VisibilityStrategy = {
  canSee: (v, o) => v.privacyMode === "fetish" && o.privacyMode === "fetish" && TherianOnlyStrategy.canSee(v, o),
}

export function strategyFor(viewer: Viewer): VisibilityStrategy {
  const base = viewer.privacyMode === "fetish" ? FetishModeStrategy : StandardVisibilityStrategy
  return { canSee: (v, o) => base.canSee(v, o) && TherianOnlyStrategy.canSee(v, o) }
}

// Verificación therian pendiente (decisión #6 del cliente): por ahora nadie está verificado.
export const MOCK_CANDIDATES: Candidate[] = [
  { id: "c1", name: "Luna", age: 24, species: "Lobo", likes: ["Walks", "Arte", "Música"], km: 12, therianVerified: false, privacyMode: "standard", likesYou: true },
  { id: "c2", name: "Kitsu", age: 27, species: "Zorro", likes: ["Crafting", "Gaming", "Roleplay"], km: 40, therianVerified: false, privacyMode: "standard", likesYou: false },
  { id: "c3", name: "Mochi", age: 22, species: "Conejo", likes: ["Snacks", "Dormir", "Arte"], km: 8, therianVerified: false, privacyMode: "standard", likesYou: true },
  { id: "c4", name: "Noctis", age: 29, species: "Gato", likes: ["Roleplay", "Música", "Gaming"], km: 25, therianVerified: false, privacyMode: "fetish", likesYou: true },
  { id: "c5", name: "Vex", age: 31, species: "Dragón", likes: ["Crafting", "Roleplay", "Arte"], km: 60, therianVerified: false, privacyMode: "fetish", likesYou: false },
]
