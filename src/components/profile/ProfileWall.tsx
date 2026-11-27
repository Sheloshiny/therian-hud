import * as React from "react"
import { motion } from "framer-motion"
import { Gamepad2, IdCard, Images, LayoutGrid, MessageSquare, Send, Smile, Trash2, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import { Carousel } from "@/components/profile/Carousel"
import { ImageAdder } from "@/components/profile/ImageAdder"
import { AboutPanel } from "@/components/profile/AboutPanel"
import { DiscoverCardBuilder } from "@/components/profile/DiscoverCardBuilder"
import { inputCls, primaryBtn } from "@/components/blocks/Field"
import { FeedSkeleton } from "@/components/ui/GlassSkeleton"
import { UserAvatar } from "@/components/blocks/UserAvatar"
import { cn } from "@/lib/utils"
import type { Profile } from "@/lib/profile"
import type { ProfileExtras, WallPost } from "@/store/useProfileExtrasStore"

export type ProfileTab = "wall" | "gallery" | "about" | "card"
const TABS: { id: ProfileTab; label: string; icon: typeof Images }[] = [
  { id: "wall", label: "Muro", icon: MessageSquare },
  { id: "gallery", label: "Galería", icon: LayoutGrid },
  { id: "about", label: "Sobre mí", icon: UserRound },
  { id: "card", label: "Mi Tarjeta Descubrir", icon: IdCard },
]

const panel = "rounded-2xl border border-edge/10 bg-glass p-4 text-ink backdrop-blur-sm md:backdrop-blur-xl sm:p-5"
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "ahora" : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d` }

function Composer({ profile, onPost }: { profile: Profile; onPost: (p: Omit<WallPost, "id" | "at">) => void }) {
  const [kind, setKind] = React.useState<WallPost["kind"]>("text")
  const [text, setText] = React.useState("")
  const [images, setImages] = React.useState<string[]>([])
  const [gTitle, setGTitle] = React.useState("")
  const kinds = [
    { id: "text" as const, label: "Pensamiento", icon: Smile },
    { id: "carousel" as const, label: "Fotos / carrusel", icon: Images },
    { id: "game" as const, label: "Jugando ahora", icon: Gamepad2 },
  ]
  const ok = kind === "game" ? !!gTitle.trim() : kind === "carousel" ? images.length > 0 : !!text.trim()
  const submit = () => {
    if (!ok) return
    const k: WallPost["kind"] = kind === "carousel" && images.length === 1 ? "photo" : kind
    onPost({ kind: k, text: text.trim(), images: kind === "carousel" ? images : [], game: kind === "game" ? { title: gTitle.trim(), comment: text.trim() } : undefined })
    setText(""); setImages([]); setGTitle("")
    toast.success("Publicado en tu muro")
  }
  return (
    <section className={panel} aria-label="Crear publicación">
      <div className="flex gap-3">
        <UserAvatar name={profile.fursonaName} src={profile.avatar ?? undefined} />
        <div className="min-w-0 flex-1 space-y-3">
          <div role="tablist" aria-label="Tipo de publicación" className="flex flex-wrap gap-2">
            {kinds.map((k) => (
              <button key={k.id} type="button" role="tab" aria-selected={kind === k.id} onClick={() => setKind(k.id)}
                className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
                  kind === k.id ? "border-brand/40 bg-brand/15 text-brand" : "border-edge/10 text-ink-muted hover:text-ink")}>
                <k.icon size={16} aria-hidden /> {k.label}
              </button>
            ))}
          </div>
          {kind === "game" && <input aria-label="Título del juego" value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="¿A qué estás jugando?" className={inputCls} />}
          <textarea aria-label="Texto de la publicación" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={400} className={inputCls + " resize-none"}
            placeholder={kind === "game" ? "Tu comentario sobre el juego…" : "¿Qué querés compartir con la manada?"} />
          {kind === "carousel" && (
            <div className="space-y-2">
              <ImageAdder onAdd={(u) => setImages((x) => [...x, ...u])} />
              {images.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label="Fotos seleccionadas">
                  {images.map((src, i) => (
                    <li key={i} className="relative h-16 w-16 overflow-hidden rounded-lg">
                      <img src={src} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                      <button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => setImages((x) => x.filter((_, k) => k !== i))} className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"><X size={12} aria-hidden /></button>
                    </li>
                  ))}
                </ul>
              )}
              {images.length === 1 && <p className="text-xs text-ink-muted">Sumá 2 o más fotos para armar un carrusel.</p>}
            </div>
          )}
          <div className="flex justify-end"><button type="button" onClick={submit} disabled={!ok} className={primaryBtn + " disabled:opacity-50"}><Send size={16} aria-hidden /> Publicar</button></div>
        </div>
      </div>
    </section>
  )
}

function PostCard({ post, profile, onDelete }: { post: WallPost; profile: Profile; onDelete: () => void }) {
  return (
    <article className={panel}>
      <header className="flex items-center gap-3">
        <UserAvatar name={profile.fursonaName} src={profile.avatar ?? undefined} />
        <div className="min-w-0 flex-1"><p className="truncate font-semibold">{profile.fursonaName}</p><p className="text-xs text-ink-muted">{ago(post.at)}</p></div>
        <button type="button" onClick={onDelete} aria-label="Eliminar publicación" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-edge/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"><Trash2 size={16} aria-hidden /></button>
      </header>
      {post.kind === "game" && post.game && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-brand/25 bg-brand/10 p-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/20 text-brand"><Gamepad2 aria-hidden /></span>
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-brand">Jugando ahora</p><p className="truncate font-semibold">{post.game.title}</p></div>
        </div>
      )}
      {(post.text || post.game?.comment) && <p className="mt-3 whitespace-pre-wrap break-words">{post.kind === "game" ? post.game?.comment : post.text}</p>}
      {post.images.length > 0 && <div className="mt-3"><Carousel images={post.images} alt="Foto de la publicación" /></div>}
    </article>
  )
}

interface Props {
  profile: Profile
  extras: ProfileExtras
  onExtras: (p: Partial<ProfileExtras>) => void
  tab: ProfileTab
  onTab: (t: ProfileTab) => void
}

export function ProfileWall({ profile, extras, onExtras, tab, onTab }: Props) {
  // Skeleton breve al cambiar de pestaña.
  const [shown, setShown] = React.useState(tab)
  React.useEffect(() => { const t = window.setTimeout(() => setShown(tab), 350); return () => window.clearTimeout(t) }, [tab])
  const loading = shown !== tab

  const gallery = extras.posts.flatMap((p) => p.images.map((src) => ({ src, id: p.id, album: p.images.length > 1 })))
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!d) return
    const n = (i + d + TABS.length) % TABS.length
    onTab(TABS[n].id); tabRefs.current[n]?.focus()
  }

  return (
    <section className="space-y-4">
      <div role="tablist" aria-label="Secciones del perfil" className="relative flex gap-1 overflow-x-auto rounded-2xl border border-edge/10 bg-glass p-1 backdrop-blur-sm md:backdrop-blur-xl">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { tabRefs.current[i] = el }} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="profile-panel" tabIndex={tab === t.id ? 0 : -1}
            onClick={() => onTab(t.id)} onKeyDown={(e) => onKey(e, i)}
            className={cn("relative flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
              tab === t.id ? "text-brand" : "text-ink-muted hover:text-ink", t.id === "card" && tab !== "card" && "text-ink")}>
            {tab === t.id && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-xl border border-brand/30 bg-brand/15" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <t.icon size={17} aria-hidden className="relative" /><span className="relative whitespace-nowrap">{t.label}</span>
          </button>
        ))}
      </div>

      <div id="profile-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="space-y-4">
        {loading ? <FeedSkeleton /> : (
          <>
            {tab === "wall" && (
              <>
                <Composer profile={profile} onPost={(p) => onExtras({ posts: [{ ...p, id: crypto.randomUUID(), at: Date.now() }, ...extras.posts] })} />
                {extras.posts.length === 0 && <p className={cn(panel, "text-center text-ink-muted")}>Tu muro está vacío. Escribí tu primer pensamiento, subí un carrusel o compartí qué estás jugando.</p>}
                {extras.posts.map((p) => <PostCard key={p.id} post={p} profile={profile} onDelete={() => onExtras({ posts: extras.posts.filter((x) => x.id !== p.id) })} />)}
              </>
            )}
            {tab === "gallery" && (
              gallery.length ? (
                <ul className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {gallery.map((g, i) => (
                    <li key={g.id + i} className="relative aspect-square overflow-hidden rounded-lg bg-edge/10">
                      <img src={g.src} alt={`Foto ${i + 1} de la galería`} className="h-full w-full object-cover" />
                      {g.album && <Images size={16} aria-label="Álbum" className="absolute right-1.5 top-1.5 text-white drop-shadow" />}
                    </li>
                  ))}
                </ul>
              ) : <p className={cn(panel, "text-center text-ink-muted")}>Todavía no hay fotos. Las que subas al muro (sueltas o en carrusel) aparecen acá.</p>
            )}
            {tab === "about" && <AboutPanel profile={profile} extras={extras} onExtras={onExtras} />}
            {tab === "card" && <DiscoverCardBuilder profile={profile} extras={extras} onExtras={onExtras} />}
          </>
        )}
      </div>
    </section>
  )
}
