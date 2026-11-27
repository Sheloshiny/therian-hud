import * as React from "react"
import { PawPrint } from "lucide-react"
import { cn } from "@/lib/utils"

export interface CardData { photos: string[]; name: string; age: number | null; location: string; bio: string; tags: string[]; species?: string }

/** Misma tarjeta que /app/discover (gradiente, panel inferior), con fotos y barra segmentada tipo Tinder. */
export function DiscoverCardPreview({ card, className }: { card: CardData; className?: string }) {
  const [i, setI] = React.useState(0)
  const n = card.photos.length
  React.useEffect(() => { if (i >= n) setI(0) }, [n, i])
  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (n < 2) return
    const r = e.currentTarget.getBoundingClientRect()
    setI((x) => (e.clientX - r.left < r.width / 2 ? Math.max(0, x - 1) : Math.min(n - 1, x + 1)))
  }
  return (
    <article aria-label={`Vista previa: ${card.name || "tu tarjeta"}`}
      className={cn("relative mx-auto flex aspect-[4/5] w-full max-w-sm select-none flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br from-accent-5 via-accent-4 to-accent-2 p-5 text-white shadow-2xl", className)}>
      {n > 0 ? <img src={card.photos[i]} alt={`Foto ${i + 1} de ${n}`} className="absolute inset-0 h-full w-full object-cover" /> : <PawPrint aria-hidden className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 text-white/80" strokeWidth={1.25} />}
      {n > 0 && <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />}
      {n > 1 && (
        <div className="absolute inset-x-3 top-3 flex gap-1" aria-hidden>
          {card.photos.map((_, k) => <span key={k} className={cn("h-1 flex-1 rounded-full", k <= i ? "bg-white" : "bg-white/35")} />)}
        </div>
      )}
      {/* Zona táctil: clic izquierda = foto anterior, derecha = siguiente */}
      <div className="absolute inset-0" onClick={tap} role="presentation" />
      <div className="pointer-events-none relative rounded-xl bg-black/55 p-3 backdrop-blur">
        <h3 className="font-display text-2xl">{card.name || "Tu nombre"}{card.age ? `, ${card.age}` : ""}</h3>
        <p className="text-sm">{[card.species, card.location].filter(Boolean).join(" · ") || "Ubicación"}</p>
        {card.bio && <p className="mt-1 line-clamp-3 text-sm text-white/90">{card.bio}</p>}
        <ul className="mt-2 flex flex-wrap gap-1">{card.tags.slice(0, 8).map((t) => <li key={t} className="rounded-full bg-white/25 px-2 py-0.5 text-xs">{t}</li>)}</ul>
      </div>
    </article>
  )
}
