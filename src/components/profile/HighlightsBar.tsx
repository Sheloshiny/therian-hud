import * as React from "react"
import { Calendar, Gamepad2, Palette, PawPrint, Plus, Star, Trash2, type LucideIcon } from "lucide-react"
import { Modal } from "@/components/profile/Modal"
import { Carousel } from "@/components/profile/Carousel"
import { ImageAdder } from "@/components/profile/ImageAdder"
import { Field, inputCls, primaryBtn, ghostBtn } from "@/components/blocks/Field"
import type { Highlight } from "@/store/useProfileExtrasStore"

const ICONS: Record<string, LucideIcon> = { paw: PawPrint, gamepad: Gamepad2, palette: Palette, calendar: Calendar, star: Star }

/** Historias / destacados: círculos translúcidos que abren un visor tipo carrusel. */
export function HighlightsBar({ highlights, onChange }: { highlights: Highlight[]; onChange: (h: Highlight[]) => void }) {
  const [viewing, setViewing] = React.useState<string | null>(null)
  const [creating, setCreating] = React.useState(false)
  const [label, setLabel] = React.useState("")
  const [images, setImages] = React.useState<string[]>([])
  const current = highlights.find((h) => h.id === viewing)

  const close = () => { setCreating(false); setLabel(""); setImages([]) }
  const save = () => {
    if (!label.trim()) return
    onChange([...highlights, { id: crypto.randomUUID(), label: label.trim().slice(0, 16), icon: "star", images }])
    close()
  }

  return (
    <>
      <ul className="flex gap-4 overflow-x-auto pb-2" aria-label="Destacados">
        {highlights.map((h) => {
          const Icon = ICONS[h.icon] ?? Star
          return (
            <li key={h.id} className="shrink-0">
              <button type="button" onClick={() => setViewing(h.id)} className="group flex w-[72px] flex-col items-center gap-1.5 focus-visible:outline-none">
                <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-brand/50 bg-glass-field text-brand backdrop-blur-md transition-transform group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-brand/60">
                  {h.images[0] ? <img src={h.images[0]} alt="" className="h-full w-full object-cover" /> : <Icon size={26} aria-hidden />}
                </span>
                <span className="w-full truncate text-center text-xs font-medium text-ink-soft">{h.label}</span>
              </button>
            </li>
          )
        })}
        <li className="shrink-0">
          <button type="button" onClick={() => setCreating(true)} className="group flex w-[72px] flex-col items-center gap-1.5 focus-visible:outline-none">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-edge/30 text-ink-muted transition-colors group-hover:border-brand/60 group-hover:text-brand group-focus-visible:ring-2 group-focus-visible:ring-brand/60">
              <Plus size={24} aria-hidden />
            </span>
            <span className="w-full truncate text-center text-xs font-medium text-ink-muted">Nuevo destacado</span>
          </button>
        </li>
      </ul>

      <Modal open={!!current} onClose={() => setViewing(null)} title={current?.label ?? ""}>
        {current && (
          <div className="space-y-3">
            {current.images.length ? <Carousel images={current.images} alt={current.label} /> : <p className="rounded-xl border border-dashed border-edge/20 p-6 text-center text-ink-muted">Este destacado todavía no tiene fotos.</p>}
            <ImageAdder onAdd={(u) => onChange(highlights.map((h) => (h.id === current.id ? { ...h, images: [...h.images, ...u] } : h)))} />
            <div className="flex justify-end">
              <button type="button" onClick={() => { onChange(highlights.filter((h) => h.id !== current.id)); setViewing(null) }} className={ghostBtn}><Trash2 size={16} aria-hidden /> Eliminar destacado</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={creating} onClose={close} title="Nuevo destacado">
        <div className="space-y-4">
          <Field label="Nombre">{(a) => <input {...a} maxLength={16} value={label} onChange={(e) => setLabel(e.target.value)} className={inputCls} placeholder="Ej.: Convención 2026" />}</Field>
          <div>
            <p className="mb-1.5 text-sm font-semibold">Fotos (opcional)</p>
            <ImageAdder onAdd={(u) => setImages((x) => [...x, ...u])} />
            {images.length > 0 && <p className="mt-2 text-sm text-ink-muted">{images.length} foto{images.length > 1 ? "s" : ""} lista{images.length > 1 ? "s" : ""}.</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} className={ghostBtn}>Cancelar</button>
            <button type="button" onClick={save} disabled={!label.trim()} className={primaryBtn + " disabled:opacity-50"}>Crear</button>
          </div>
        </div>
      </Modal>
    </>
  )
}
