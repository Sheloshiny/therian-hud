import { z } from "zod"
import {
  BedDouble, Bird, Cat, Compass, Dog, Drama, Flame, Gamepad2, Handshake, Heart, MessageCircle, Mic, Music, Palette,
  PawPrint, Rabbit, Scissors, Squirrel, TreePine, Turtle, Users, Utensils, type LucideIcon,
} from "lucide-react"

export type Affinity = "include" | "exclude" | "neutral"
export type Intent = "friends" | "group" | "romantic" | "chat" | "explore"
export type PrivacyModeValue = "standard" | "fetish"

export const SPECIES = [
  { id: "lobo", label: "Lobo", icon: Dog },
  { id: "perro", label: "Perro", icon: Dog },
  { id: "gato", label: "Gato", icon: Cat },
  { id: "zorro", label: "Zorro", icon: PawPrint },
  { id: "ave", label: "Ave", icon: Bird },
  { id: "dragon", label: "Dragón", icon: Flame },
  { id: "ciervo", label: "Ciervo", icon: TreePine },
  { id: "conejo", label: "Conejo", icon: Rabbit },
  { id: "oso", label: "Oso", icon: PawPrint },
  { id: "mapache", label: "Mapache", icon: Squirrel },
  { id: "felino", label: "Felino grande", icon: PawPrint },
  { id: "reptil", label: "Reptil", icon: Turtle },
] as const

export const PRONOUNS = ["ella", "él", "elle", "ella/elle", "él/elle", "cualquiera"] as const

export const LIKES = [
  { id: "arte", label: "Arte", icon: Palette },
  { id: "roleplay", label: "Roleplay", icon: Drama },
  { id: "walks", label: "Walks", icon: TreePine },
  { id: "vocal", label: "Vocalizaciones", icon: Mic },
  { id: "nidos", label: "Dormir (nidos)", icon: BedDouble },
  { id: "snacks", label: "Comer (snacks)", icon: Utensils },
  { id: "crafting", label: "Crafting", icon: Scissors },
  { id: "gaming", label: "Gaming", icon: Gamepad2 },
  { id: "musica", label: "Música", icon: Music },
] as const

export const GEAR = ["Partial", "Fullsuit", "Kigurumi", "Ears/Tail only", "None", "Custom"] as const

export const INTENTS: { id: Intent; label: string; icon: LucideIcon }[] = [
  { id: "friends", label: "Amigos / Manada", icon: Handshake },
  { id: "group", label: "Encuentros grupales", icon: Users },
  { id: "romantic", label: "Romántico", icon: Heart },
  { id: "chat", label: "Chat sin compromiso", icon: MessageCircle },
  { id: "explore", label: "Solo explorar", icon: Compass },
]

export interface Profile {
  fursonaName: string
  pronouns: string[]
  birthDate: string
  species: string[] // [0] = principal
  avatar: string | null
  likes: string[]
  gear: string[]
  reach: { mode: "local" | "global"; km: number; city: string }
  affinity: Record<string, Affinity>
  intent: Intent | null
  privacyMode: PrivacyModeValue
}

export const EMPTY_PROFILE: Profile = {
  fursonaName: "",
  pronouns: [],
  birthDate: "",
  species: [],
  avatar: null,
  likes: [],
  gear: [],
  reach: { mode: "global", km: 50, city: "" },
  affinity: {},
  intent: null,
  privacyMode: "standard",
}

export function ageFrom(birthDate: string): number | null {
  const d = new Date(birthDate)
  if (!birthDate || Number.isNaN(d.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

export const isAdult = (birthDate: string) => (ageFrom(birthDate) ?? 0) >= 18

export const speciesInfo = (id: string) =>
  SPECIES.find((s) => s.id === id) ?? { id, label: id, icon: PawPrint }

/** Un esquema Zod por paso del wizard (1-9). Devuelve el mapa campo -> mensaje. */
const schemas: Record<number, z.ZodType<unknown, z.ZodTypeDef, Profile>> = {
  1: z.object({
    fursonaName: z
      .string()
      .trim()
      .min(2, "Mínimo 2 caracteres")
      .max(30, "Máximo 30 caracteres")
      .regex(/^[\p{L}\p{N} _.'-]+$/u, "Usá solo letras, números, espacios y . _ - '"),
    birthDate: z.string().refine((v) => (ageFrom(v) ?? 0) >= 13, "Necesitás tener al menos 13 años"),
  }) as never,
  2: z.object({ species: z.array(z.string()).min(1, "Elegí al menos 1").max(5, "Máximo 5") }) as never,
  4: z.object({ likes: z.array(z.string()).min(3, "Elegí al menos 3 gustos") }) as never,
  8: z.object({ intent: z.string({ invalid_type_error: "Elegí una intención", required_error: "Elegí una intención" }) }) as never,
}

export function validateStep(step: number, p: Profile): Record<string, string> {
  const schema = schemas[step]
  if (!schema) return {}
  const res = schema.safeParse(p)
  if (res.success) return {}
  const out: Record<string, string> = {}
  for (const i of res.error.issues) out[String(i.path[0] ?? "form")] = i.message
  return out
}

export const STEPS = [
  { n: 1, title: "Identidad", skippable: false },
  { n: 2, title: "Especies", skippable: false },
  { n: 3, title: "Foto / Avatar", skippable: true },
  { n: 4, title: "Gustos", skippable: false },
  { n: 5, title: "Gear", skippable: true },
  { n: 6, title: "Alcance", skippable: true },
  { n: 7, title: "Afinidad", skippable: true },
  { n: 8, title: "Intención", skippable: false },
  { n: 9, title: "Privacidad", skippable: false },
] as const
