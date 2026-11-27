"use client"

import * as React from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { Compass, House, MessageCircle, User } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useChatUiStore } from "@/store/useChatUiStore"

type Item = { key: string; label: string; to: string; Icon: LucideIcon }

const DOCK: Item[] = [
  { key: "feed", label: "Feed", to: "/app/feed", Icon: House },
  { key: "discover", label: "Descubrir", to: "/app/discover", Icon: Compass },
  { key: "chat", label: "Chat", to: "/app/chat", Icon: MessageCircle },
  { key: "profile", label: "Perfil", to: "/app/profile", Icon: User },
]

/**
 * Dock flotante exclusivo de celular (< md), con magnificación por distancia.
 * La pestaña activa sale de la URL (React Router): no hay estado local duplicado.
 * Se oculta dentro de una conversación abierta para no chocar con el input ni el teclado.
 */
export function MobileGlassDock({ magnify = 1.32, spread = 2, lift = 8, labels = true }: { magnify?: number; spread?: number; lift?: number; labels?: boolean }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const conversationOpen = useChatUiStore((s) => s.conversationOpen)

  const activeKey = DOCK.find((d) => pathname === d.to || pathname.startsWith(d.to + "/"))?.key
  const hidden = conversationOpen && activeKey === "chat"

  const [hover, setHover] = React.useState<number | null>(null)

  /* El dock lee el puntero, los ítems no: un toque queda capturado por el ítem donde empezó,
     así que el índice se mide por la posición X del puntero contra el centro de cada ítem. */
  const bar = React.useRef<HTMLElement | null>(null)
  const down = React.useRef(false)
  /* Marca que el dedo ya eligió al levantarse: el click posterior (dirigido al ítem donde
     EMPEZÓ el toque) no debe deshacer la elección. Un mouse nunca la activa. */
  const chose = React.useRef(false)

  const at = (clientX: number) => {
    const items = bar.current?.querySelectorAll(".gdock-item")
    if (!items?.length) return null
    let best = 0
    let gap = Infinity
    items.forEach((el, i) => {
      const b = el.getBoundingClientRect()
      const d = Math.abs(clientX - (b.left + b.width / 2))
      if (d < gap) { gap = d; best = i }
    })
    return best
  }

  const go = (to: string) => { if (pathname !== to) navigate(to) }

  const track = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" && !down.current) return
    setHover(at(e.clientX))
  }

  if (hidden) return null

  return (
    <nav
      className="gdock fixed left-1/2 z-50 -translate-x-1/2 md:hidden"
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      aria-label="Navegación principal"
      ref={bar}
      /* Fase de captura: cada ítem frena pointerdown, así que los handlers en burbuja nunca correrían.
         Sin setPointerCapture: el toque ya está capturado por el ítem inicial y los eventos llegan con
         sus coordenadas reales; capturar también en la barra retargetearía el click. */
      onPointerDownCapture={(e) => {
        down.current = true
        /* Se desarma al INICIO del siguiente gesto: no todo toque termina en click. */
        chose.current = false
        setHover(at(e.clientX))
      }}
      onPointerMoveCapture={track}
      onPointerUpCapture={(e) => {
        if (down.current && e.pointerType !== "mouse") {
          const i = at(e.clientX)
          if (i !== null) {
            chose.current = true
            go(DOCK[i].to)
          }
        }
        down.current = false
        if (e.pointerType !== "mouse") setHover(null)
      }}
      onPointerCancelCapture={() => { down.current = false; setHover(null) }}
      onPointerLeave={() => { if (!down.current) setHover(null) }}
    >
      {DOCK.map(({ key, label, to, Icon }, i) => {
        const d = hover === null ? 99 : Math.abs(i - hover)
        /* Coseno elevado: 1 bajo el puntero, decae a 0 en el borde del alcance. */
        const f = d > spread ? 0 : (1 + Math.cos((Math.PI * d) / (spread + 1))) / 2
        const scale = 1 + (magnify - 1) * f
        const on = activeKey === key
        return (
          <button
            key={key}
            type="button"
            className="gdock-item"
            aria-label={label}
            aria-current={on ? "page" : undefined}
            data-near={d <= 1 ? d : undefined}
            data-active={on}
            onClick={() => {
              if (chose.current) return
              go(to)
            }}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="gdock-glyph" style={{ transform: `translateY(${-lift * f}px) scale(${scale})` }}>
              <Icon size={20} strokeWidth={2} aria-hidden />
            </span>
            <span className="gdock-dot" data-on={on} />
          </button>
        )
      })}
      {labels && <DockTip bar={bar} at={hover} />}
    </nav>
  )
}

/* Una sola etiqueta que viaja hasta el ítem bajo el puntero y ajusta su ancho a la palabra. */
function DockTip({ bar, at }: { bar: React.RefObject<HTMLElement | null>; at: number | null }) {
  const [last, setLast] = React.useState(0)
  const [place, setPlace] = React.useState<{ x: number; w: number } | null>(null)
  const word = React.useRef<HTMLSpanElement>(null)
  const [ready, setReady] = React.useState(false)
  if (at !== null && at !== last) setLast(at)

  React.useLayoutEffect(() => {
    const nav = bar.current
    const item = nav?.querySelectorAll<HTMLElement>(".gdock-item")[last]
    const text = word.current
    if (!nav || !item || !text) return
    const w = Math.ceil(text.scrollWidth) + 24
    setPlace({ x: item.offsetLeft + item.offsetWidth / 2 - w / 2, w })
  }, [last, bar])
  React.useLayoutEffect(() => {
    if (!place || ready) return
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [place, ready])

  return (
    <span
      className="gdock-tip"
      aria-hidden="true"
      data-on={at !== null && !!place}
      data-ready={ready || undefined}
      style={place ? { width: place.w, transform: `translateX(${place.x}px)` } : undefined}
    >
      <span ref={word}>{DOCK[last].label}</span>
    </span>
  )
}
