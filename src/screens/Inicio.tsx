import { useMemo, useState } from 'react'
import { Lock, Plus, Rss } from 'lucide-react'
import { Aviso, Btn, Segmentado, Vacio } from '../ui'
import type { Publicacion } from '../data'
import { aplicarFiltros, FiltroVisibilidadFeed } from '../domain/discover/EstrategiasFiltrado'
import { esPatitaActiva } from '../domain/profiles/modoPatita'
import { useMe, useStore } from '../store'
import { CrearAlerta } from '../components/CrearAlerta'
import { TarjetaPerdido } from '../components/TarjetaPerdido'
import { TarjetaPresencial } from '../components/TarjetaPresencial'
import { TarjetaVirtual } from '../components/TarjetaVirtual'

type Filtro = 'todos' | 'encuentros' | 'perdidos'
const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'encuentros', label: 'Encuentros' },
  { id: 'perdidos', label: 'Perdidos' },
]

/** Feed de encuentros nuevos y alertas de therians perdidos (sin posts genéricos). */
export function Inicio({ irAlChat }: { irAlChat: (salaId: string) => void }) {
  const me = useMe()
  const { db, errorRemoto, modoRemoto } = useStore()
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [crear, setCrear] = useState(false)
  const privado = esPatitaActiva(me)

  const items = useMemo(() => {
    const todos: Publicacion[] = [...db.virtuales, ...db.presenciales, ...db.perdidos]
    const visibles = aplicarFiltros(todos, [new FiltroVisibilidadFeed()], { me, privado, vistos: [] })
    return visibles
      .filter((i) => filtro === 'todos' || (filtro === 'perdidos' ? i.tipo === 'perdido' : i.tipo !== 'perdido'))
      .sort((a, b) => b.ts - a.ts)
  }, [db.virtuales, db.presenciales, db.perdidos, me, privado, filtro])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3 p-4">
      {modoRemoto && <p className="text-center text-xs font-semibold text-ink-muted">Modo Supabase: las alertas se leen y guardan en la base</p>}
      {errorRemoto && <Aviso>{errorRemoto}</Aviso>}
      {privado && (
        <p className="flex items-center gap-2 rounded-xl bg-brand/15 px-3 py-2 text-sm font-semibold text-ink"><Lock size={16} aria-hidden /> Modo Patita +18: solo ves contenido privado.</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmentado opciones={FILTROS} valor={filtro} onChange={setFiltro} label="Filtrar el inicio" className="surface-card w-full sm:w-auto sm:min-w-80" />
        <Btn onClick={() => setCrear(true)}><Plus size={17} aria-hidden /> Alerta de perdido</Btn>
      </div>
      {!me.esTherian && <p className="rounded-xl bg-surface-field px-3 py-2 text-sm text-ink-muted">Sos No-Therian: acá ves las alertas de perdidos. Los encuentros entre therians no se muestran.</p>}

      {items.length === 0 && (
        <Vacio icono={<Rss size={40} aria-hidden />} titulo="No hay novedades con este filtro"
          texto={filtro === 'encuentros' && !me.esTherian ? 'Los encuentros son solo para therians. Podés ayudar en las alertas de perdidos.' : 'Cuando haya encuentros o alertas nuevas, aparecen acá.'}
          accion={filtro !== 'todos' ? <Btn onClick={() => setFiltro('todos')}>Ver todo</Btn> : undefined} />
      )}
      {items.map((i) =>
        i.tipo === 'virtual' ? <TarjetaVirtual key={i.id} v={i} />
        : i.tipo === 'presencial' ? <TarjetaPresencial key={i.id} p={i} />
        : <TarjetaPerdido key={i.id} a={i} irAlChat={irAlChat} />,
      )}
      {crear && <CrearAlerta onClose={() => setCrear(false)} />}
    </div>
  )
}
