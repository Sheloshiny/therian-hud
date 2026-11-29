import { useMemo, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { notificacionVisiblePara } from '../domain/events/visibilidad'
import { comunidad, useMe, useStore } from '../store'

const hace = (ts: number) => {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000))
  if (m < 60) return `hace ${m} min`
  const h = Math.round(m / 60)
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`
}

/** Campana con contador de no leídas. Sin sonidos. */
export function Notificaciones() {
  const me = useMe()
  const { db } = useStore()
  const [abierto, setAbierto] = useState(false)
  const mias = useMemo(() => db.notificaciones.filter((n) => notificacionVisiblePara(n, me)), [db.notificaciones, me])
  const sinLeer = mias.filter((n) => !n.leidaPor.includes(me.id)).length

  const alternar = () => {
    if (abierto) comunidad.marcarNotificacionesLeidas(me)
    setAbierto(!abierto)
  }

  return (
    <div className="relative">
      <button onClick={alternar} aria-label={`Notificaciones${sinLeer ? `, ${sinLeer} sin leer` : ''}`} aria-expanded={abierto}
        className="relative grid size-11 place-items-center rounded-full border border-edge/20 bg-surface text-ink hover:bg-surface-field">
        <Bell size={20} aria-hidden />
        {sinLeer > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold leading-5 text-canvas">{sinLeer > 9 ? '9+' : sinLeer}</span>}
      </button>
      {abierto && (
        <>
          <div className="fixed inset-0 z-30" onClick={alternar} aria-hidden />
          <div role="dialog" aria-label="Notificaciones" className="surface-popover fixed inset-x-3 top-[4.25rem] z-40 max-h-[70dvh] overflow-y-auto md:absolute md:inset-x-auto md:right-0 md:top-12 md:w-96">
            <div className="flex items-center justify-between border-b border-edge/10 px-4 py-3">
              <p className="font-bold text-ink">Notificaciones</p>
              <p className="text-xs text-ink-muted">{sinLeer} sin leer</p>
            </div>
            {mias.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-6 text-center text-ink-muted"><BellOff size={28} aria-hidden /><p className="text-sm">Todavía no tenés novedades. Cuando haya matches, mensajes o encuentros nuevos, aparecen acá.</p></div>
            ) : (
              <ul>
                {mias.map((n) => {
                  const nueva = !n.leidaPor.includes(me.id)
                  return (
                    <li key={n.id} className={`border-b border-edge/10 px-4 py-3 last:border-0 ${nueva ? 'bg-brand/10' : ''}`}>
                      <p className={`text-sm ${nueva ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{n.texto}</p>
                      <p className="text-xs text-ink-muted">{hace(n.ts)}</p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  )
}
