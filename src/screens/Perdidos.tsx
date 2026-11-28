import { useState, type FormEvent } from 'react'
import { Coins, MapPin, Plus, Search } from 'lucide-react'
import { Btn, Campo, Chip, Fobico, Modal, Vacio, inputCls } from '../ui'
import { detectarInsulto, type Perdido } from '../data'
import { uid, useMe, useStore } from '../store'

export function Perdidos() {
  const me = useMe()
  const { db, setDb } = useStore()
  const [crear, setCrear] = useState(false)

  const alternar = (id: string) =>
    setDb((d) => ({ ...d, perdidos: d.perdidos.map((p) => (p.id === id ? { ...p, estado: p.estado === 'Perdido' ? 'Encontrado' : 'Perdido' } : p)) }))

  return (
    <div className="space-y-3 p-4">
      <Btn className="w-full" onClick={() => setCrear(true)}><Plus size={18} aria-hidden /> Publicar alerta de therian perdido</Btn>
      {db.perdidos.length === 0 && <Vacio titulo="No hay alertas activas" texto="Ojalá siga así. Si se pierde alguien, publicá la alerta acá." />}
      {db.perdidos.map((p) => {
        const autor = db.users.find((u) => u.id === p.reportaId)
        const puedeCambiar = p.reportaId === me.id || me.rol === 'admin'
        return (
          <article key={p.id} className={`rounded-xl border-2 border-black p-4 shadow-nb ${p.estado === 'Perdido' ? 'bg-white' : 'bg-lima'}`}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="flex items-center gap-2 text-lg font-black"><Search size={18} aria-hidden /> {p.nombre}</h3>
              <Chip tono={p.estado === 'Perdido' ? 'rojo' : 'negro'}>{p.estado}</Chip>
            </div>
            <p className="my-2">{p.descripcion}</p>
            <p className="flex items-center gap-1 text-sm"><MapPin size={14} aria-hidden /> Última zona vista: <b>{p.zona}</b></p>
            <p className="mt-1 flex items-center gap-1 rounded-lg border-2 border-black bg-paper px-2 py-1 text-sm font-bold"><Coins size={16} aria-hidden /> Recompensa: {p.recompensa || 'No especificada'}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-soft">Publicó {p.reportaNombre} ({p.reportaRol}){autor?.fobico && <Fobico />}</p>
            {puedeCambiar && (
              <Btn variante="secundario" className="mt-3 w-full" onClick={() => alternar(p.id)}>
                Marcar como {p.estado === 'Perdido' ? 'Encontrado' : 'Perdido'}
              </Btn>
            )}
          </article>
        )
      })}
      {crear && <Crear onClose={() => setCrear(false)} />}
    </div>
  )
}

function Crear({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { setDb, updateMe } = useStore()
  const [f, setF] = useState({ nombre: '', descripcion: '', zona: '', recompensa: '' })
  const [rol, setRol] = useState<'Dueño' | 'Amigo'>('Dueño')
  const [estado, setEstado] = useState<'Perdido' | 'Encontrado'>('Perdido')
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!f.nombre.trim() || !f.descripcion.trim() || !f.zona.trim()) return setError('Completá nombre, descripción y última zona vista.')
    // REQ-09: las publicaciones también pasan por el filtro
    if (detectarInsulto(`${f.nombre} ${f.descripcion} ${f.zona} ${f.recompensa}`)) {
      updateMe({ fobico: true })
      return setError('Publicación bloqueada por lenguaje agresivo. Se te asignó el cartel público "Therianfóbico".')
    }
    const p: Perdido = { id: uid(), ...f, nombre: f.nombre.trim(), estado, reportaId: me.id, reportaNombre: me.nombre, reportaRol: rol }
    setDb((d) => ({ ...d, perdidos: [p, ...d.perdidos] }))
    onClose()
  }

  return (
    <Modal titulo="Alerta de therian perdido" onClose={onClose}>
      <form onSubmit={enviar}>
        <p className="mb-1 text-sm font-bold">¿Quién publica?</p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(['Dueño', 'Amigo'] as const).map((r) => <Btn key={r} type="button" variante={rol === r ? 'primario' : 'secundario'} aria-pressed={rol === r} onClick={() => setRol(r)}>{r === 'Dueño' ? 'Soy el dueño' : 'Soy amigo'}</Btn>)}
        </div>
        <Campo label="Nombre del therian"><input className={inputCls} value={f.nombre} onChange={set('nombre')} /></Campo>
        <Campo label="Descripción"><textarea className={`${inputCls} min-h-24 py-2`} value={f.descripcion} onChange={set('descripcion')} placeholder="Especie, vestuario, cómo reacciona…" /></Campo>
        <Campo label="Última zona vista"><input className={inputCls} value={f.zona} onChange={set('zona')} placeholder="Ej: Plaza San Martín, Rosario" /></Campo>
        <Campo label="Recompensa"><input className={inputCls} value={f.recompensa} onChange={set('recompensa')} placeholder="Ej: $30.000 o un abrazo" /></Campo>
        <p className="mb-1 text-sm font-bold">Estado</p>
        <div className="grid grid-cols-2 gap-2">
          {(['Perdido', 'Encontrado'] as const).map((s) => <Btn key={s} type="button" variante={estado === s ? 'primario' : 'secundario'} aria-pressed={estado === s} onClick={() => setEstado(s)}>{s}</Btn>)}
        </div>
        {error && <p role="alert" className="mt-3 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
        <Btn type="submit" className="mt-4 w-full">Publicar alerta</Btn>
      </form>
    </Modal>
  )
}
