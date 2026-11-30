import { useState } from 'react'
import { Lock, Users } from 'lucide-react'
import type { Virtual } from '../data'
import { Aviso, Btn, Chip } from '../ui'
import { useMe, useStore } from '../store'
import { Tiempo } from './Tiempo'

export function TarjetaVirtual({ v }: { v: Virtual }) {
  const me = useMe()
  const { alternarVirtual } = useStore()
  const [error, setError] = useState('')
  const unido = v.miembros.includes(me.nombre)
  const alternar = async () => {
    const r = await alternarVirtual(v.id)
    setError(r.ok ? '' : r.motivo)
  }
  return (
    <article className="surface-card space-y-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-ink">{v.titulo}</h3>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          {v.privado && <Chip tono="aviso"><Lock size={11} aria-hidden /> +18</Chip>}
          <Chip tono={v.modalidad === 'Amoroso' ? 'peligro' : 'marca'}>{v.modalidad}</Chip>
        </div>
      </div>
      <p className="text-sm text-ink-muted">Virtual · {v.cuando} · Organiza {v.creador} · <Tiempo de={v} /></p>
      {v.descripcion && <p className="text-ink-soft">{v.descripcion}</p>}
      <div className="flex flex-wrap gap-2">
        {v.actividades.map((a) => <Chip key={a}>{a}</Chip>)}
        {v.etiqueta && <Chip tono="marca">{v.etiqueta}</Chip>}
        {v.especies?.length ? <Chip>{v.especies.join(', ')}</Chip> : null}
      </div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-sm font-semibold text-ink"><Users size={16} aria-hidden /> {v.miembros.length}{v.capacidad ? `/${v.capacidad}` : ''} participante{v.miembros.length === 1 ? '' : 's'}</span>
        <Btn variante={unido ? 'secundario' : 'primario'} onClick={alternar}>{unido ? 'Salir' : 'Unirme'}</Btn>
      </div>
      {error && <Aviso>{error}</Aviso>}
    </article>
  )
}
