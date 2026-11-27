import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

export const BANNERS = [
  { id: "aqua", label: "Aguamarina", cls: "from-teal-700 via-cyan-600 to-emerald-500" },
  { id: "violet", label: "Violeta", cls: "from-violet-700 via-fuchsia-600 to-rose-500" },
  { id: "dusk", label: "Crepúsculo", cls: "from-slate-800 via-teal-800 to-cyan-600" },
  { id: "crimson", label: "Carmesí", cls: "from-rose-800 via-red-700 to-violet-700" },
] as const
export type BannerId = (typeof BANNERS)[number]["id"]

export const RINGS = ["brand", "violet", "amber", "rose"] as const
export type RingId = (typeof RINGS)[number]

export interface WallPost {
  id: string
  kind: "text" | "photo" | "carousel" | "game"
  text: string
  images: string[]
  game?: { title: string; comment: string }
  at: number
}

export interface Highlight { id: string; label: string; icon: string; images: string[] }
export interface Person { id: string; name: string; handle: string }

export interface DiscoverCard {
  photos: string[]
  name: string
  age: number | null
  location: string
  bio: string
  tags: string[]
}

export interface ProfileExtras {
  username: string
  bio: string
  badge: string
  bannerKind: "gradient" | "image"
  bannerId: BannerId
  bannerImage: string
  ring: RingId
  posts: WallPost[]
  highlights: Highlight[]
  followers: Person[]
  following: Person[]
  favGames: string[]
  music: string
  card: DiscoverCard | null
}

const PEOPLE: Person[] = [
  { id: "p1", name: "Kitsu", handle: "kitsu_crafts" },
  { id: "p2", name: "Guardia de la Manada", handle: "guardia_manada" },
  { id: "p3", name: "Nube", handle: "nube_zorro" },
  { id: "p4", name: "Luna", handle: "luna.howl" },
  { id: "p5", name: "Bruno", handle: "bruno_oso" },
  { id: "p6", name: "Tiza", handle: "tiza_gata" },
  { id: "p7", name: "Ámbar", handle: "ambar_draco" },
]

export const defaultExtras = (name: string): ProfileExtras => ({
  username: name.trim().toLowerCase().replace(/[^a-z0-9_.]+/g, "_") || "manada",
  bio: "",
  badge: "",
  bannerKind: "gradient",
  bannerId: "aqua",
  bannerImage: "",
  ring: "brand",
  posts: [],
  highlights: [
    { id: "h1", label: "Fursuit", icon: "paw", images: [] },
    { id: "h2", label: "Setup & Juegos", icon: "gamepad", images: [] },
    { id: "h3", label: "Arte", icon: "palette", images: [] },
    { id: "h4", label: "Eventos", icon: "calendar", images: [] },
  ],
  followers: PEOPLE.slice(0, 5),
  following: PEOPLE.slice(2, 7),
  favGames: [],
  music: "",
  card: null,
})

interface State {
  byEmail: Record<string, ProfileExtras>
  patch: (email: string, name: string, p: Partial<ProfileExtras>) => void
}

export const usePeople = () => PEOPLE

export const useProfileExtrasStore = create<State>()(
  persist(
    (set) => ({
      byEmail: {},
      patch: (email, name, p) =>
        set((s) => ({ byEmail: { ...s.byEmail, [email]: { ...(s.byEmail[email] ?? defaultExtras(name)), ...p } } })),
    }),
    {
      name: "profile-extras:v1",
      // Las fotos locales (data URL) pueden superar la cuota de localStorage: nunca romper la UI por eso.
      storage: createJSONStorage(() => ({
        getItem: (k) => localStorage.getItem(k),
        removeItem: (k) => localStorage.removeItem(k),
        setItem: (k, v) => {
          try { localStorage.setItem(k, v) } catch { /* cuota excedida: se conserva solo en memoria */ }
        },
      })),
    },
  ),
)

/** Extras de la cuenta activa (con valores por defecto si todavía no editó nada). */
export function useExtras(email: string | undefined, name: string) {
  const stored = useProfileExtrasStore((s) => (email ? s.byEmail[email] : undefined))
  const patch = useProfileExtrasStore((s) => s.patch)
  const extras = stored ?? defaultExtras(name)
  return { extras, update: (p: Partial<ProfileExtras>) => email && patch(email, name, p) }
}

/** Lee un archivo local como data URL (para fotos de prueba sin backend). */
export const readFile = (f: File) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(r.error)
    r.readAsDataURL(f)
  })
