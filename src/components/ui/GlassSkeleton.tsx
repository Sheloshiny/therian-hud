import * as React from "react"
import { cn } from "@/lib/utils"

const glassBase = "border border-edge/10 bg-glass backdrop-blur-lg"
const glassSkeleton = `${glassBase} motion-safe:animate-pulse`

type DivProps = React.HTMLAttributes<HTMLDivElement>

/** Bloque de cristal esmerilado con brillo suave. */
function Block({ className, ...props }: DivProps) {
  return <div aria-hidden className={cn(glassSkeleton, className)} {...props} />
}

function Wrapper({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  )
}

/** /app/feed: 2 tarjetas con avatar, cabecera, imagen y barra de reacciones. */
export function FeedSkeleton() {
  return (
    <Wrapper label="Cargando publicaciones" className="space-y-4">
      {[0, 1].map((i) => (
        <article key={i} className={cn("rounded-2xl p-5", glassSkeleton)}>
          <div className="flex items-center gap-3">
            <Block className="h-11 w-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Block className="h-3 w-1/3 rounded-full" />
              <Block className="h-3 w-1/5 rounded-full" />
            </div>
          </div>
          <Block className="mt-4 h-3 w-5/6 rounded-full" />
          <Block className="mt-4 h-56 w-full rounded-xl" />
          <div className="mt-4 flex items-center gap-3">
            <Block className="h-9 w-20 rounded-full" />
            <Block className="h-9 w-20 rounded-full" />
            <Block className="ml-auto h-9 w-9 rounded-full" />
          </div>
        </article>
      ))}
    </Wrapper>
  )
}

/** /app/chat: 4 filas de conversaciones y 3 burbujas alternadas. */
export function ChatSkeleton() {
  const bubbles = [
    { side: "start", w: "w-2/3" },
    { side: "end", w: "w-1/2" },
    { side: "start", w: "w-3/5" },
  ]
  return (
    <Wrapper label="Cargando conversaciones" className={cn("grid h-[calc(100dvh-11rem)] min-h-[480px] overflow-hidden rounded-2xl md:grid-cols-[320px_1fr]", glassBase)}>
      <div className="space-y-1 border-edge/10 p-3 md:border-r">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl p-2.5">
            <Block className="h-11 w-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Block className="h-3 w-2/5 rounded-full" />
              <Block className="h-3 w-4/5 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden flex-col justify-end gap-4 p-5 md:flex">
        {bubbles.map((b, i) => (
          <div key={i} className={cn("flex", b.side === "end" ? "justify-end" : "justify-start")}>
            <Block className={cn("h-12 rounded-2xl", b.w, b.side === "end" ? "rounded-br-md" : "rounded-bl-md")} />
          </div>
        ))}
      </div>
    </Wrapper>
  )
}

/** /app/discover: tarjeta vertical con foto y etiquetas inferiores. */
export function DiscoverSkeleton() {
  return (
    <Wrapper label="Cargando perfiles" className="mx-auto w-full max-w-sm">
      <div className={cn("relative flex aspect-[4/5] flex-col justify-end rounded-2xl p-5", glassSkeleton)}>
        <Block className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full" />
        <div className="relative space-y-3">
          <Block className="h-5 w-1/2 rounded-full" />
          <Block className="h-3 w-2/3 rounded-full" />
          <div className="flex gap-2">
            <Block className="h-6 w-16 rounded-full" />
            <Block className="h-6 w-20 rounded-full" />
            <Block className="h-6 w-14 rounded-full" />
          </div>
        </div>
      </div>
    </Wrapper>
  )
}
