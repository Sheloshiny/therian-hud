"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  AlertTriangle, Bookmark, Heart, ImagePlus, MessageCircle, MoreVertical, PawPrint, Repeat2, Send, X, Image as ImageIcon,
} from "lucide-react"
import { UserAvatar as BaseAvatar } from "@/components/blocks/UserAvatar"
import { useAuthStore } from "@/store/useAuthStore"
import { PrivacyGate, usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { cn } from "@/lib/utils"

type PostKind = "post" | "alert"

interface Author { name: string; handle: string; avatar?: string }
interface Comment { id: string; author: string; text: string }
interface Post {
  id: string
  kind: PostKind
  author: Author
  text: string
  image?: string
  time: string
  likes: number
  liked: boolean
  reposts: number
  reposted: boolean
  saved: boolean
  comments: Comment[]
  commentCount: number
  fetish?: boolean
}

const img = (seed: string, w = 800, h = 600) => `https://picsum.photos/seed/${seed}/${w}/${h}`
const face = (n: number) => `https://i.pravatar.cc/120?img=${n}`

const SEED_POSTS: Post[] = [
  {
    id: "a1", kind: "alert", time: "hace 12 min",
    author: { name: "Guardia de la Manada", handle: "guardia_manada", avatar: face(12) },
    text: "Therian perdido: Nube (zorro). Visto por última vez cerca del Parque Central. Si lo ves, escribile a la manada.",
    likes: 48, liked: false, reposts: 31, reposted: false, saved: false, comments: [], commentCount: 9,
  },
  {
    id: "p1", kind: "post", time: "hace 1 h",
    author: { name: "Kitsu", handle: "kitsu_crafts", avatar: face(47) },
    text: "Terminé las orejas y la cola de mi fursuit partial. Cada costura valió la pena. ¿Qué les parece?",
    image: img("fursuit-partial", 800, 700),
    likes: 212, liked: false, reposts: 14, reposted: false, saved: false, comments: [], commentCount: 23,
  },
  {
    id: "p2", kind: "post", time: "hace 3 h",
    author: { name: "Luna", handle: "luna_walks", avatar: face(5) },
    text: "Therian Walk el sábado a las 10:00. Caminata grupal en el bosque, cupos abiertos. Lleven agua.",
    image: img("forest-walk", 800, 600),
    likes: 96, liked: true, reposts: 22, reposted: false, saved: true, comments: [], commentCount: 11,
  },
  {
    id: "p3", kind: "post", time: "hace 5 h",
    author: { name: "Mochi", handle: "mochi_nido", avatar: face(32) },
    text: "Tip de crafting: usen pelo sintético de pelo largo y recórtenlo en capas. El resultado es mucho más natural.",
    likes: 61, liked: false, reposts: 8, reposted: false, saved: false, comments: [], commentCount: 6,
  },
  {
    id: "f1", kind: "post", time: "hace 6 h", fetish: true,
    author: { name: "Noctis", handle: "noctis_18", avatar: face(60) },
    text: "Publicación visible únicamente si ambos activaron el Modo Patita +18.",
    likes: 33, liked: false, reposts: 2, reposted: false, saved: false, comments: [], commentCount: 4,
  },
]

/* ── Estilos según modo ── */
function useFeedTheme() {
  const { mode } = usePrivacyMode()
  const dark = mode === "fetish"
  return {
    dark,
    card: "border border-edge/10 bg-glass text-ink touch-pan-y backdrop-blur-sm md:backdrop-blur-lg",
    muted: "text-ink-muted",
    divider: "border-edge/10",
    field: "bg-glass-field border-edge/10 text-ink placeholder:text-ink-faint focus-visible:border-brand/60",
    iconBtn: "hover:bg-edge/10",
  }
}

function UserAvatar({ author, className }: { author: Pick<Author, "name" | "avatar">; className?: string }) {
  return <BaseAvatar name={author.name} src={author.avatar} className={className} />
}

/* ── Compositor ── */
const TEST_IMAGE = img("composer-demo", 800, 600)

function Composer({ onPublish }: { onPublish: (p: Pick<Post, "kind" | "text" | "image">) => void }) {
  const t = useFeedTheme()
  const profile = useAuthStore((s) => s.profile)
  const me: Author = {
    name: profile?.fursonaName ?? "Yo",
    handle: "",
    avatar: profile?.avatar ?? undefined,
  }
  const [text, setText] = React.useState("")
  const [kind, setKind] = React.useState<PostKind>("post")
  const [image, setImage] = React.useState<string | undefined>()
  const fileRef = React.useRef<HTMLInputElement>(null)

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    if (!f.type.startsWith("image/")) return toast.error("Elegí un archivo de imagen.")
    const r = new FileReader()
    r.onload = () => setImage(String(r.result))
    r.readAsDataURL(f)
  }

  const canPublish = text.trim().length > 0 || !!image
  const publish = () => {
    if (!canPublish) return
    onPublish({ kind, text: text.trim(), image })
    setText(""); setImage(undefined); setKind("post")
    toast.success(kind === "alert" ? "Alerta de comunidad publicada" : "Publicación creada")
  }

  const kinds: { id: PostKind; label: string; icon: typeof PawPrint }[] = [
    { id: "post", label: "Post normal", icon: PawPrint },
    { id: "alert", label: "Alerta de comunidad", icon: AlertTriangle },
  ]

  return (
    <section aria-label="Crear una publicación" className={cn("rounded-2xl", t.card)}>
      <div className="flex items-start gap-3 px-4 pb-2 pt-4">
        <UserAvatar author={me} />
        <div className="min-w-0 flex-1">
          <label htmlFor="composer-text" className="sr-only">Contenido de la publicación</label>
          <textarea
            id="composer-text"
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="¿Qué querés compartir con la manada?"
            className={cn("w-full resize-none rounded-xl border px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40", t.field)}
          />
        </div>
      </div>

      {image && (
        <div className="relative px-4 pb-2 sm:pl-[68px]">
          <img src={image} alt="Vista previa de la imagen adjunta" className="max-h-64 w-full rounded-2xl object-cover" />
          <button
            type="button" aria-label="Quitar imagen" onClick={() => setImage(undefined)}
            className="absolute right-6 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 pt-1 sm:pl-[68px]">
        <div className="flex flex-wrap items-center gap-1">
          <div role="radiogroup" aria-label="Tipo de publicación" className="flex gap-1">
            {kinds.map(({ id, label, icon: Icon }) => (
              <button
                key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => setKind(id)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
                  kind === id
                    ? id === "alert" ? "bg-amber-400/15 text-warn ring-1 ring-amber-300/40" : "bg-brand/15 text-brand ring-1 ring-brand/30"
                    : cn(t.muted, t.iconBtn),
                )}
              >
                <Icon size={16} aria-hidden /> <span className="sm:hidden">{label.split(" ")[0]}</span><span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={onFile} aria-label="Adjuntar imagen" tabIndex={-1} />
          <button type="button" onClick={() => fileRef.current?.click()} aria-label="Adjuntar imagen" className={cn("flex h-9 w-9 items-center justify-center rounded-full", t.muted, t.iconBtn)}>
            <ImagePlus size={18} aria-hidden />
          </button>
          <button type="button" onClick={() => setImage(TEST_IMAGE)} aria-label="Usar imagen de prueba" className={cn("flex h-9 w-9 items-center justify-center rounded-full", t.muted, t.iconBtn)}>
            <ImageIcon size={18} aria-hidden />
          </button>
        </div>
        <button
          type="button" onClick={publish} disabled={!canPublish}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-br from-cta-a to-cta-b px-5 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(220,38,38,0.28)] transition-all hover:shadow-[0_0_0_1px_rgba(45,212,191,0.55),0_8px_24px_rgba(45,212,191,0.25)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Publicar
        </button>
      </div>
    </section>
  )
}

/* ── Tarjeta de feed ── */
function PostCard({ post, onChange }: { post: Post; onChange: (p: Post) => void }) {
  const t = useFeedTheme()
  const [draft, setDraft] = React.useState("")
  const [menu, setMenu] = React.useState(false)
  const [showComments, setShowComments] = React.useState(false)
  const profile = useAuthStore((s) => s.profile)
  const isAlert = post.kind === "alert"

  const toggleLike = () =>
    onChange({ ...post, liked: !post.liked, likes: post.likes + (post.liked ? -1 : 1) })
  const toggleRepost = () => {
    onChange({ ...post, reposted: !post.reposted, reposts: post.reposts + (post.reposted ? -1 : 1) })
    if (!post.reposted) toast("Republicado en tu perfil")
  }
  const toggleSave = () => {
    onChange({ ...post, saved: !post.saved })
    toast(post.saved ? "Quitado de guardados" : "Guardado")
  }
  const sendComment = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    onChange({
      ...post,
      comments: [...post.comments, { id: crypto.randomUUID(), author: profile?.fursonaName ?? "Yo", text }],
      commentCount: post.commentCount + 1,
    })
    setDraft("")
    setShowComments(true)
  }

  const action = (active: boolean, activeCls: string) =>
    cn("inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-colors", t.iconBtn, active ? activeCls : t.muted)

  return (
    <article
      className={cn("overflow-hidden rounded-2xl", t.card, isAlert && "border-amber-300/40 ring-1 ring-amber-300/30")}
      aria-label={`Publicación de ${post.author.name}`}
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <UserAvatar author={post.author} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">{post.author.name}</p>
          <p className={cn("truncate text-sm", t.muted)}>@{post.author.handle} · {post.time}</p>
        </div>
        {isAlert && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-warn">
            <AlertTriangle size={14} aria-hidden /> <span className="sm:hidden">Alerta</span><span className="hidden sm:inline">Alerta de comunidad</span>
          </span>
        )}
        <div className="relative">
          <button type="button" aria-label="Más opciones" aria-expanded={menu} onClick={() => setMenu((m) => !m)}
            className={cn("flex h-9 w-9 items-center justify-center rounded-full", t.muted, t.iconBtn)}>
            <MoreVertical size={18} aria-hidden />
          </button>
          {menu && (
            <ul role="menu" className={cn("absolute right-0 z-10 mt-1 w-44 rounded-xl p-1 text-sm shadow-lg ring-1", "bg-glass-pop text-ink ring-edge/10 backdrop-blur-xl")}>
              {["Copiar enlace", "Silenciar a esta persona", "Reportar"].map((label) => (
                <li key={label} role="none">
                  <button role="menuitem" type="button" className={cn("w-full rounded-lg px-3 py-2 text-left", t.iconBtn)}
                    onClick={() => { setMenu(false); toast(label) }}>
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {post.image && (
        <div className="px-3">
          <img src={post.image} alt={`Imagen publicada por ${post.author.name}`} loading="lazy"
            className="max-h-[420px] w-full rounded-2xl bg-edge/10 object-cover" />
        </div>
      )}

      {!post.image && <p className="whitespace-pre-line px-4 pb-1 text-[15px] leading-relaxed">{post.text}</p>}

      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-1">
          <button type="button" onClick={toggleLike} aria-pressed={post.liked} aria-label="Me gusta" className={action(post.liked, "text-love")}>
            <Heart size={20} aria-hidden className={post.liked ? "fill-current" : ""} /> {post.likes}
          </button>
          <button type="button" onClick={() => setShowComments((s) => !s)} aria-expanded={showComments} aria-label="Comentarios" className={action(showComments, "text-brand")}>
            <MessageCircle size={20} aria-hidden /> {post.commentCount}
          </button>
          <button type="button" onClick={toggleRepost} aria-pressed={post.reposted} aria-label="Repostear" className={action(post.reposted, "text-brand")}>
            <Repeat2 size={20} aria-hidden /> {post.reposts}
          </button>
        </div>
        <button type="button" onClick={toggleSave} aria-pressed={post.saved} aria-label="Guardar" className={action(post.saved, "text-brand")}>
          <Bookmark size={20} aria-hidden className={post.saved ? "fill-current" : ""} />
        </button>
      </div>

      {post.image && post.text && (
        <p className="whitespace-pre-line px-4 pb-2 text-[15px] leading-relaxed">
          <span className="font-semibold">@{post.author.handle}</span> {post.text}
        </p>
      )}

      {showComments && post.comments.length > 0 && (
        <ul className="space-y-1 px-4 pb-2 text-sm">
          {post.comments.map((c) => (
            <li key={c.id}><span className="font-semibold">{c.author}</span> <span className={t.muted}>{c.text}</span></li>
          ))}
        </ul>
      )}

      <form onSubmit={sendComment} className={cn("flex items-center gap-2 border-t px-4 py-3", t.divider)}>
        <label htmlFor={`c-${post.id}`} className="sr-only">Escribir un comentario</label>
        <input id={`c-${post.id}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribí un comentario..."
          className={cn("min-h-10 flex-1 rounded-full border px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40", t.field)} />
        <button type="submit" disabled={!draft.trim()} aria-label="Enviar comentario"
          className="flex h-10 w-10 items-center justify-center rounded-full text-brand hover:bg-brand/10 disabled:opacity-40">
          <Send size={18} aria-hidden />
        </button>
      </form>
    </article>
  )
}

/* ── Feed ── */
export function Feed() {
  const profile = useAuthStore((s) => s.profile)
  const [posts, setPosts] = React.useState<Post[]>(SEED_POSTS)

  const publish = ({ kind, text, image }: Pick<Post, "kind" | "text" | "image">) => {
    const name = profile?.fursonaName ?? "Yo"
    const post: Post = {
      id: crypto.randomUUID(), kind, text, image, time: "ahora",
      author: { name, handle: name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_"), avatar: profile?.avatar ?? undefined },
      likes: 0, liked: false, reposts: 0, reposted: false, saved: false, comments: [], commentCount: 0,
    }
    setPosts((p) => [post, ...p])
  }
  const update = (next: Post) => setPosts((p) => p.map((x) => (x.id === next.id ? next : x)))

  return (
    <div className="space-y-4">
      <Composer onPublish={publish} />
      {posts.map((p) =>
        p.fetish ? (
          <PrivacyGate key={p.id} mode="fetish"><PostCard post={p} onChange={update} /></PrivacyGate>
        ) : (
          <PostCard key={p.id} post={p} onChange={update} />
        ),
      )}
    </div>
  )
}
