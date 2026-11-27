import * as React from "react"
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react"
import { cn } from "@/lib/utils"

/** Carrusel de fotos: flechas, puntitos y teclado (← →). */
export function Carousel({ images, className, alt = "Foto" }: { images: string[]; className?: string; alt?: string }) {
  const [i, setI] = React.useState(0)
  const n = images.length
  React.useEffect(() => { if (i >= n) setI(0) }, [n, i])
  if (!n) return <div className={cn("flex aspect-[4/3] items-center justify-center rounded-xl bg-edge/10 text-ink-faint", className)}><ImageOff aria-hidden /></div>
  const go = (d: number) => setI((x) => (x + d + n) % n)
  const btn = "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
  return (
    <div
      role="group" aria-roledescription="carrusel" aria-label={`${alt} ${i + 1} de ${n}`} tabIndex={0}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1) }}
      className={cn("relative aspect-[4/3] overflow-hidden rounded-xl bg-edge/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60", className)}
    >
      <img src={images[i]} alt={`${alt} ${i + 1}`} className="h-full w-full object-cover" />
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className={cn(btn, "left-2")}><ChevronLeft size={20} aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label="Foto siguiente" className={cn(btn, "right-2")}><ChevronRight size={20} aria-hidden /></button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {images.map((_, k) => (
              <button key={k} type="button" onClick={() => setI(k)} aria-label={`Ir a la foto ${k + 1}`} aria-current={k === i}
                className={cn("h-2 rounded-full transition-all", k === i ? "w-5 bg-white" : "w-2 bg-white/55")} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
