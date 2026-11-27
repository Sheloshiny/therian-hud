"use client"

import * as React from "react"
import { Link, Navigate, useParams } from "react-router-dom"
import { motion, useMotionValue, useTransform, animate, useReducedMotion } from "framer-motion"
import { Check, X, Star, PawPrint, Sparkles, Moon, Search as SearchIcon, Telescope } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { useAuthStore } from "@/store/useAuthStore"
import { usePrivacyMode } from "@/components/providers/PrivacyModeProvider"
import { Profile as ProfilePage } from "@/pages/Profile"
import { Feed } from "@/components/blocks/Feed"
import { Chat } from "@/components/blocks/Chat"
import { ChatSkeleton, DiscoverSkeleton, FeedSkeleton } from "@/components/ui/GlassSkeleton"
import { inputCls } from "@/components/blocks/Field"
import { SPECIES } from "@/lib/profile"
import { MOCK_CANDIDATES, strategyFor, type Candidate } from "@/lib/visibility"
import { cn } from "@/lib/utils"

const SECTIONS = ["feed", "discover", "chat", "search", "profile"] as const
type SectionKey = (typeof SECTIONS)[number]

function usePanel() {
  return "rounded-2xl border border-edge/10 bg-glass p-5 text-ink backdrop-blur-sm touch-pan-y md:backdrop-blur-lg"
}

/* ── Discover ── */
function SwipeCard({ c, onDecide }: { c: Candidate; onDecide: (like: boolean) => void }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-15, 15])
  const likeOp = useTransform(x, [20, 120], [0, 1])
  const nopeOp = useTransform(x, [-120, -20], [1, 0])

  const fling = (like: boolean) => {
    if (reduce) return onDecide(like)
    animate(x, like ? 500 : -500, { duration: 0.25 }).then(() => onDecide(like))
  }

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.matches("input, textarea, select")) return
      if (e.key === "ArrowRight" || e.key === "Enter") fling(true)
      else if (e.key === "ArrowLeft" || e.key === "Escape") fling(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id])

  return (
    <div className="mx-auto w-full max-w-sm">
      <motion.article
        style={{ x, rotate }}
        drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.9}
        onDragEnd={(_, i) => { if (i.offset.x > 120) fling(true); else if (i.offset.x < -120) fling(false) }}
        className="relative flex aspect-[4/5] cursor-grab flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br from-accent-5 via-accent-4 to-accent-2 p-5 text-white shadow-2xl active:cursor-grabbing"
        aria-label={`${c.name}, ${c.age} años, ${c.species}`}
      >
        <PawPrint aria-hidden className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 text-white/80" strokeWidth={1.25} />
        <motion.span style={{ opacity: likeOp }} className="absolute left-4 top-4 rounded-lg border-4 border-green-600 bg-white/90 px-3 py-1 font-display text-2xl text-green-700">ME GUSTA</motion.span>
        <motion.span style={{ opacity: nopeOp }} className="absolute right-4 top-4 rounded-lg border-4 border-red-600 bg-white/90 px-3 py-1 font-display text-2xl text-red-700">PASO</motion.span>
        <div className="relative rounded-xl bg-black/55 p-3 backdrop-blur">
          <h3 className="font-display text-2xl">{c.name}, {c.age}</h3>
          <p className="text-sm">{c.species} · a {c.km} km</p>
          <ul className="mt-2 flex flex-wrap gap-1">{c.likes.map((l) => <li key={l} className="rounded-full bg-white/25 px-2 py-0.5 text-xs">{l}</li>)}</ul>
        </div>
      </motion.article>
      <div className="mt-4 flex justify-center gap-4">
        <button type="button" onClick={() => fling(false)} aria-label="Pasar (←)" className="flex h-14 w-14 items-center justify-center rounded-full border border-edge/15 bg-glass-hi text-love shadow-lg backdrop-blur-md hover:scale-105 hover:border-rose-300/40"><X /></button>
        <button type="button" onClick={() => toast("Super Like (1/día)")} aria-label="Super Like" className="flex h-14 w-14 items-center justify-center rounded-full border border-edge/15 bg-glass-hi text-warn shadow-lg backdrop-blur-md hover:scale-105 hover:border-amber-300/40"><Star /></button>
        <button type="button" onClick={() => fling(true)} aria-label="Me gusta (→)" className="flex h-14 w-14 items-center justify-center rounded-full border border-brand/25 bg-brand/15 text-brand shadow-lg backdrop-blur-md hover:scale-105 hover:border-brand/50"><Check /></button>
      </div>
      <p className="mt-2 text-center text-sm text-ink-muted">Teclado: ← pasar · → / Enter me gusta</p>
    </div>
  )
}

function Discover() {
  const panel = usePanel()
  const { mode } = usePrivacyMode()
  const [seen, setSeen] = React.useState<string[]>([])
  const [match, setMatch] = React.useState<Candidate | null>(null)
  const viewer = { therianVerified: false, privacyMode: mode }
  const strategy = strategyFor(viewer)
  const queue = MOCK_CANDIDATES.filter((c) => strategy.canSee(viewer, c) && !seen.includes(c.id))
  const current = queue[0]

  const decide = (like: boolean) => {
    if (!current) return
    if (like && current.likesYou) setMatch(current)
    setSeen((s) => [...s, current.id])
  }

  if (match) {
    return (
      <div role="dialog" aria-modal="true" aria-label="Nueva conexión" className={cn(panel, "mx-auto max-w-sm text-center")}>
        <Sparkles className="mx-auto h-14 w-14 text-brand" aria-hidden />
        <h3 className="font-display text-3xl">¡Nueva conexión!</h3>
        <p className="text-ink-muted">Vos y {match.name} se gustaron mutuamente.</p>
        <Link to="/app/chat" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-gradient-to-br from-cta-a to-cta-b px-5 font-semibold text-white transition-shadow hover:shadow-[0_0_0_1px_rgba(45,212,191,0.55),0_8px_24px_rgba(45,212,191,0.25)]" onClick={() => setMatch(null)}>Abrir chat</Link>
        <button type="button" className="ml-2 min-h-11 rounded-lg px-4 font-medium underline" onClick={() => setMatch(null)}>Seguir explorando</button>
      </div>
    )
  }
  if (!current) {
    return (
      <div className={cn(panel, "text-center")}>
        <Moon className="mx-auto h-12 w-12 text-ink-faint" aria-hidden />
        <h3 className="font-display text-2xl">Por hoy no hay más perfiles</h3>
        <p className="text-ink-muted">Volvé más tarde o cambiá tu alcance.</p>
        {seen.length > 0 && <button type="button" className="mt-3 min-h-11 rounded-xl bg-gradient-to-br from-cta-a to-cta-b px-5 font-semibold text-white" onClick={() => setSeen([])}>Reiniciar demo</button>}
      </div>
    )
  }
  return <SwipeCard key={current.id} c={current} onDecide={decide} />
}

/* ── Chat / Search ── */
function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  const panel = usePanel()
  return (
    <div className={cn(panel, "text-center")}>
      <Icon className="mx-auto h-12 w-12 text-ink-faint" aria-hidden />
      <h3 className="mt-2 font-display text-2xl">{title}</h3>
      <p className="text-ink-muted">{text}</p>
    </div>
  )
}

function SearchView() {
  const panel = usePanel()
  const [q, setQ] = React.useState("")
  const results = q.trim()
    ? SPECIES.filter((s) => s.label.toLowerCase().includes(q.trim().toLowerCase()))
    : []
  return (
    <div className="space-y-4">
      <div className={panel}>
        <label htmlFor="q" className="sr-only">Buscar</label>
        <input id="q" type="search" placeholder="Buscar perfiles, foros, eventos…" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {q.trim() ? (
        results.length ? (
          <ul className="flex flex-wrap gap-2">{results.map((r) => <li key={r.id} className={cn("rounded-full px-4 py-2 font-medium", "border border-brand/25 bg-brand/10 text-brand")}>{r.label}</li>)}</ul>
        ) : <EmptyState icon={SearchIcon} title="Sin resultados" text="Probá con otra palabra." />
      ) : (
        <EmptyState icon={Telescope} title="Buscá en la manada" text="La búsqueda global real llega en un próximo sprint." />
      )}
    </div>
  )
}

/** Muestra un skeleton breve (~250 ms) cada vez que cambia la sección interna. */
const SKELETON_MS = 250
function useSectionSkeleton(section: string | undefined) {
  const [loaded, setLoaded] = React.useState<string | undefined>()
  React.useEffect(() => {
    const t = window.setTimeout(() => setLoaded(section), SKELETON_MS)
    return () => window.clearTimeout(t)
  }, [section])
  return loaded !== section
}

const SKELETONS: Partial<Record<SectionKey, React.ReactElement>> = {
  feed: <FeedSkeleton />,
  chat: <ChatSkeleton />,
  discover: <DiscoverSkeleton />,
}

export function Dashboard() {
  const { section } = useParams()
  const profile = useAuthStore((s) => s.profile)
  const skeleton = useSectionSkeleton(section)
  if (section === "@me") return <Navigate to="/app/profile" replace />
  if (!section || !(SECTIONS as readonly string[]).includes(section)) return <Navigate to="/app/feed" replace />
  if (!profile) return <Navigate to="/onboarding/step/1" replace />
  const key = section as SectionKey

  return (
    <main className={cn("mx-auto space-y-4 px-4 pb-24 pt-6 md:pb-8", key === "chat" ? "max-w-5xl" : key === "profile" ? "max-w-4xl" : "max-w-2xl", "text-ink")}>
      <h1 className="sr-only">{profile.fursonaName}</h1>
      {skeleton && SKELETONS[key]}
      {!skeleton && key === "feed" && <Feed />}
      {!skeleton && key === "discover" && <Discover />}
      {!skeleton && key === "chat" && <Chat />}
      {key === "search" && <SearchView />}
      {key === "profile" && <ProfilePage />}
    </main>
  )
}
