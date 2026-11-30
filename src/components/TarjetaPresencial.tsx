import { useState } from 'react'
import { CalendarDays, Map, MapPin } from 'lucide-react'
import type { Presencial, Respuesta } from '../data'
import { Aviso, Btn, Chip } from '../ui'
import { useMe, useStore } from '../store'
import { MapaOSM } from './MapaOSM'
import { Tiempo } from './Tiempo'

const OPCIONES: { r: Respuesta; label: string }[] = [
  { r: 'asistire', label: 'Asistiré' },
  { r: 'tal-vez', label: 'Tal vez' },
  { r: 'no-puedo', label: 'No puedo' },
]

export function TarjetaPresencial({ p, mapaInicial = false }: { p: Presencial; mapaInicial?: boolean }) {
  const me = useMe()
  const { responderRSVP } = useStore()
  const [mapa, setMapa] = useState(mapaInicial)
  const [error, setError] = useState('')
  const miResp = p.rsvp[me.id]?.resp
  const cuenta = (r: Respuesta) => Object.values(p.rsvp).filter((x) => x.resp === r).length

  const responder = async (r: Respuesta) => {
    const res = await responderRSVP(p.id, r)
    setError(res.ok ? '' : res.motivo)
  }

  return (
    <article className="surface-card space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-ink">{p.titulo}</h3>
        <Chip tono="marca">Presencial</Chip>
      </div>
      <p className="flex items-center gap-1 text-sm text-ink-muted"><CalendarDays size={15} aria-hidden /> {p.fecha} · {p.hora} h · Organiza {p.creador} · <Tiempo de={p} /></p>
      {p.descripcion && <p className="text-ink-soft">{p.descripcion}</p>}
      {(p.etiqueta || p.especies?.length || p.capacidad) && (
        <div className="flex flex-wrap gap-2">
          {p.etiqueta && <Chip tono="marca">{p.etiqueta}</Chip>}
          {p.especies?.length ? <Chip>{p.especies.join(', ')}</Chip> : null}
          {p.capacidad ? <Chip>Cupo {p.capacidad}</Chip> : null}
        </div>
      )}
      <p className="flex items-center gap-1 text-sm text-ink"><MapPin size={15} aria-hidden /> {p.lugar}, {p.ciudad}</p>
      <Btn variante="suave" className="w-full" onClick={() => setMapa(!mapa)} aria-expanded={mapa}><Map size={16} aria-hidden /> {mapa ? 'Ocultar mapa' : 'Ver mapa'}</Btn>
      {mapa && <MapaOSM ciudad={p.ciudad} lugar={p.lugar} />}
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Confirmar asistencia">
        {OPCIONES.map(({ r, label }) => (
          <Btn key={r} variante={miResp === r ? 'primario' : 'secundario'} aria-pressed={miResp === r} onClick={() => responder(r)} className="flex-col gap-0 py-1">
            <span>{label}</span><span className="text-xs font-bold opacity-80">{cuenta(r)}</span>
          </Btn>
        ))}
      </div>
      {error && <Aviso>{error}</Aviso>}
    </article>
  )
}
