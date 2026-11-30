import { ExternalLink, MapPin } from 'lucide-react'
import { mapa } from '../store'

/** Vista previa de OpenStreetMap (sin API keys) vía AdaptadorMapaOSM. */
export function MapaOSM({ ciudad, lugar }: { ciudad: string; lugar: string }) {
  const src = mapa.urlEmbed(ciudad)
  const enlace = mapa.urlEnlace(ciudad)
  if (!src) return <p className="text-sm text-ink-muted">No hay mapa para esta ubicación.</p>
  return (
    <div className="overflow-hidden rounded-2xl border border-edge/20 shadow-sm">
      <iframe title={`Mapa de ${lugar}, ${ciudad}`} src={src} loading="lazy" referrerPolicy="no-referrer" className="block h-48 w-full border-0 md:h-56" />
      <div className="flex items-center justify-between gap-2 bg-surface-field px-3 py-2 text-xs text-ink-muted">
        <span className="flex min-w-0 items-center gap-1"><MapPin size={14} aria-hidden className="shrink-0" /><span className="truncate">{lugar} · {ciudad}</span></span>
        {enlace && <a href={enlace} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 font-semibold text-brand">Abrir <ExternalLink size={12} aria-hidden /></a>}
      </div>
    </div>
  )
}
