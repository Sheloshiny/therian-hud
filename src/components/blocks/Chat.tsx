"use client"

import * as React from "react"
import { ArrowLeft, Send, Users, User } from "lucide-react"
import { UserAvatar } from "@/components/blocks/UserAvatar"
import { useAuthStore } from "@/store/useAuthStore"
import { useChatUiStore } from "@/store/useChatUiStore"
import { cn } from "@/lib/utils"

type Status = "online" | "away" | "offline"
interface Msg { id: string; mine: boolean; author: string; text: string; time: string }
interface Conversation {
  id: string
  kind: "dm" | "group"
  name: string
  avatar?: string
  status?: Status
  members?: string[]
  unread: number
  messages: Msg[]
}

const STATUS_LABEL: Record<Status, string> = { online: "En línea", away: "Ausente", offline: "Desconectado" }
const STATUS_DOT: Record<Status, string> = { online: "bg-teal-400", away: "bg-amber-400", offline: "bg-ink-faint" }

const m = (id: string, mine: boolean, author: string, text: string, time: string): Msg => ({ id, mine, author, text, time })

const SEED: Conversation[] = [
  {
    id: "dm-luna", kind: "dm", name: "Luna", status: "online", unread: 2, avatar: "https://i.pravatar.cc/120?img=5",
    messages: [
      m("1", false, "Luna", "Hola, vi que también vas al Therian Walk del sábado.", "10:02"),
      m("2", true, "Yo", "Sí, llevo agua para todos.", "10:04"),
      m("3", false, "Luna", "Genial. ¿Nos encontramos en la entrada del bosque?", "10:05"),
    ],
  },
  {
    id: "dm-mochi", kind: "dm", name: "Mochi", status: "away", unread: 0, avatar: "https://i.pravatar.cc/120?img=32",
    messages: [m("1", false, "Mochi", "Te paso el patrón de las orejas cuando termine de dibujarlo.", "Ayer")],
  },
  {
    id: "dm-kitsu", kind: "dm", name: "Kitsu", status: "offline", unread: 0, avatar: "https://i.pravatar.cc/120?img=47",
    messages: [m("1", true, "Yo", "Tu cola quedó increíble.", "Lun"), m("2", false, "Kitsu", "Gracias, fueron tres semanas de trabajo.", "Lun")],
  },
  {
    id: "g-crafting", kind: "group", name: "Taller de crafting", members: ["Kitsu", "Mochi", "Luna", "Vex"], unread: 3,
    messages: [
      m("1", false, "Kitsu", "Esta semana: pelo sintético y técnicas de recorte.", "09:10"),
      m("2", false, "Vex", "Yo llevo las plantillas.", "09:14"),
    ],
  },
  {
    id: "g-walks", kind: "group", name: "Therian Walks", members: ["Luna", "Noctis", "Mochi"], unread: 0,
    messages: [m("1", false, "Luna", "Confirmado: sábado 10:00, entrada norte.", "Ayer")],
  },
  {
    id: "g-general", kind: "group", name: "Sala general de la manada", members: ["Kitsu", "Luna", "Mochi", "Noctis", "Vex"], unread: 0,
    messages: [m("1", false, "Noctis", "Bienvenidos a quienes se sumaron esta semana.", "Lun")],
  },
]

const now = () => new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })

function ChatAvatar({ c, size = "h-11 w-11" }: { c: Conversation; size?: string }) {
  return (
    <div className="relative shrink-0">
      <UserAvatar name={c.name} src={c.avatar} className={size}>
        {c.kind === "group" ? <Users size={18} aria-hidden /> : undefined}
      </UserAvatar>
      {c.status && (
        <span className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[var(--ring-surface)]", STATUS_DOT[c.status])}>
          <span className="sr-only">{STATUS_LABEL[c.status]}</span>
        </span>
      )}
    </div>
  )
}

export function Chat() {
  const profile = useAuthStore((s) => s.profile)
  const me = profile?.fursonaName ?? "Yo"

  const [convs, setConvs] = React.useState<Conversation[]>(SEED)
  const [tab, setTab] = React.useState<"dm" | "group">("dm")
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState("")
  const endRef = React.useRef<HTMLDivElement>(null)

  const active = convs.find((c) => c.id === activeId) ?? null
  const list = convs.filter((c) => c.kind === tab)

  // Avisa al dock móvil si hay una conversación abierta (para ocultarse y no chocar con el teclado).
  const setConversationOpen = useChatUiStore((s) => s.setConversationOpen)
  React.useEffect(() => {
    setConversationOpen(activeId !== null)
    return () => setConversationOpen(false)
  }, [activeId, setConversationOpen])

  React.useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }) }, [active?.messages.length, activeId])

  const open = (id: string) => {
    setActiveId(id)
    setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, unread: 0 } : c)))
  }

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !active) return
    const id = active.id
    setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [...c.messages, m(crypto.randomUUID(), true, me, text, now())] } : c)))
    setDraft("")
    // Respuesta simulada solo en chats 1 a 1 con la persona en línea.
    if (active.kind === "dm" && active.status === "online") {
      window.setTimeout(() => {
        setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, messages: [...c.messages, m(crypto.randomUUID(), false, c.name, "Recibido. Te respondo en un momento.", now())] } : c)))
      }, 1200)
    }
  }

  const shell = "border border-edge/10 bg-glass text-ink backdrop-blur-sm md:backdrop-blur-lg"
  const sub = "text-ink-muted"
  const line = "border-edge/10"
  const hover = "hover:bg-glass-hi"
  const field = "bg-glass-field border-edge/10 text-ink placeholder:text-ink-faint focus-visible:border-brand/60"

  return (
    <section aria-label="Chat" className={cn("grid h-[calc(100dvh-11rem)] min-h-[480px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl md:grid-cols-[320px_1fr]", shell)}>
      {/* Panel de conversaciones */}
      <div className={cn("flex min-h-0 flex-col border-r", line, active && "hidden md:flex")}>
        <div role="tablist" aria-label="Tipo de conversación" className={cn("flex gap-1 border-b p-2", line)}>
          {([["dm", "Directos", User], ["group", "Salas", Users]] as const).map(([id, label, Icon]) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
              className={cn("flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold", tab === id ? "border border-brand/25 bg-brand/15 text-brand" : cn(sub, hover))}>
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>
        <ul className="min-h-0 flex-1 touch-pan-y overflow-y-auto">
          {list.map((c) => {
            const last = c.messages[c.messages.length - 1]
            return (
              <li key={c.id}>
                <button type="button" onClick={() => open(c.id)} aria-current={c.id === activeId ? "true" : undefined}
                  className={cn("flex w-full items-center gap-3 px-3 py-3 text-left", hover, c.id === activeId && "bg-glass-hi")}>
                  <ChatAvatar c={c} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">{c.name}</span>
                      <span className={cn("shrink-0 text-xs", sub)}>{last?.time}</span>
                    </span>
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-sm", sub)}>
                        {c.kind === "dm" ? STATUS_LABEL[c.status!] + " · " : `${c.members!.length} miembros · `}{last?.text}
                      </span>
                      {c.unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cta-a to-cta-b px-1.5 text-xs font-semibold text-white">
                          <span className="sr-only">Sin leer: </span>{c.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Conversación */}
      <div className={cn("min-h-0 flex-col", active ? "flex" : "hidden md:flex")}>
        {active ? (
          <>
            <header className={cn("flex items-center gap-3 border-b px-3 py-3", line)}>
              <button type="button" onClick={() => setActiveId(null)} aria-label="Volver a las conversaciones" className={cn("flex h-9 w-9 items-center justify-center rounded-full md:hidden", hover)}>
                <ArrowLeft size={18} aria-hidden />
              </button>
              <ChatAvatar c={active} size="h-10 w-10" />
              <div className="min-w-0">
                <h2 className="truncate font-semibold leading-tight">{active.name}</h2>
                <p className={cn("truncate text-sm", sub)}>
                  {active.kind === "dm" ? STATUS_LABEL[active.status!] : active.members!.join(", ")}
                </p>
              </div>
            </header>
            <ul className="min-h-0 flex-1 touch-pan-y space-y-2 overflow-y-auto p-4" aria-live="polite">
              {active.messages.map((msg) => (
                <li key={msg.id} className={cn("flex", msg.mine ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px]",
                    msg.mine ? "rounded-br-md bg-gradient-to-br from-cta-a to-cta-b text-white" : "rounded-bl-md border border-edge/10 bg-glass-field")}>
                    {active.kind === "group" && !msg.mine && <p className="text-xs font-semibold text-brand">{msg.author}</p>}
                    <p>{msg.text}</p>
                    <p className={cn("mt-0.5 text-right text-[11px]", msg.mine ? "text-ink-soft" : sub)}>{msg.time}</p>
                  </div>
                </li>
              ))}
              <div ref={endRef} />
            </ul>
            <form onSubmit={send} className={cn("flex items-center gap-2 border-t p-3", line)}>
              <label htmlFor="chat-input" className="sr-only">Escribir un mensaje</label>
              <input id="chat-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Escribile a ${active.name}...`}
                className={cn("min-h-11 flex-1 rounded-full border px-4 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40", field)} />
              <button type="submit" disabled={!draft.trim()} aria-label="Enviar mensaje"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-cta-a to-cta-b text-white transition-shadow hover:shadow-[0_0_0_1px_rgba(45,212,191,0.55),0_6px_18px_rgba(45,212,191,0.25)] disabled:opacity-50">
                <Send size={18} aria-hidden />
              </button>
            </form>
          </>
        ) : (
          <div className={cn("flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center", sub)}>
            <Users size={36} aria-hidden />
            <p className="font-semibold">Elegí una conversación</p>
            <p className="text-sm">Chats 1 a 1 con su estado y salas grupales de la manada.</p>
          </div>
        )}
      </div>
    </section>
  )
}
