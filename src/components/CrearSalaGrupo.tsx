import { useState, type FormEvent } from 'react'
import { Check, Lock, MessageSquare, Video, MapPin } from 'lucide-react'
import { ACTIVIDADES, CIUDADES } from '../data'
import type { DatosComunes } from '../domain/tipos'
import { Aviso, Btn, Campo, Chip, Modal, SelectorEspecies, inputCls } from '../ui'
import { puedeActivarPatita } from '../domain/profiles/modoPatita'
import { comunidad, useMe, useStore } from '../store'

export type TipoCreacion = 'sala' | 'virtual' | 'presencial'

const TIPOS: { id: TipoCreacion; label: string; Icono: typeof MessageSquare }[] = [
  { id: 'sala', label: 'Sala grupal (chat de manada)', Icono: MessageSquare },
  { id: 'virtual', label: 'Encuentro virtual', Icono: Video },
  { id: 'presencial', label: 'Encuentro presencial', Icono: MapPin },
]

/** Modal único para crear una sala de chat, un encuentro virtual o uno presencial (`ControlAccesoLocal` decide los permisos en modo Local). */
export function CrearSalaGrupo({ tipoInicial, onClose, onCreada }: { tipoInicial: TipoCreacion; onClose: () => void; onCreada: (t: TipoCreacion) => void }) {
  const me = useMe()
  const { crearEncuentroVirtual, crearEncuentroPresencial, crearSala } = useStore()
  const permitido = comunidad.permisos(me).encuentros
  const [tipo, setTipo] = useState<TipoCreacion>(tipoInicial)
  const [f, setF] = useState({ nombre: '', descripcion: '', etiqueta: '', capacidad: '', cuando: '', lugar: '', ciudad: Object.keys(CIUDADES)[0], fecha: '', hora: '' })
  const [abierta, setAbierta] = useState(true)
  const [especies, setEspecies] = useState<string[]>([])
  const [modalidad, setModalidad] = useState<'Amoroso' | 'Manada / Amigos'>('Manada / Amigos')
  const [acts, setActs] = useState<string[]>([])
  const [privadaOpt, setPrivadaOpt] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (v: string) => { setF({ ...f, [k]: v }); setError('') }

  const mayor = puedeActivarPatita(me)
  const privada = mayor && (me.patita || privadaOpt)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const cap = Number(f.capacidad)
    if (f.capacidad && (!Number.isInteger(cap) || cap < 2 || cap > 500)) return setError('La capacidad tiene que ser un número entero entre 2 y 500.')
    if (!abierta && especies.length === 0) return setError('Elegí al menos una especie o dejala abierta a todas.')
    const comunes: DatosComunes = { descripcion: f.descripcion, especies: abierta ? [] : especies, etiqueta: f.etiqueta, capacidad: f.capacidad ? cap : undefined, privado: privada }
    const r = tipo === 'sala'
      ? await crearSala({ nombre: f.nombre, ...comunes })
      : tipo === 'virtual'
        ? await crearEncuentroVirtual({ titulo: f.nombre, cuando: f.cuando, modalidad, actividades: acts, ...comunes })
        : await crearEncuentroPresencial({ titulo: f.nombre, lugar: f.lugar, ciudad: f.ciudad, fecha: f.fecha, hora: f.hora, ...comunes })
    if (r.ok) { onCreada(tipo); onClose() } else setError(r.motivo)
  }

  return (
    <Modal titulo="Crear sala / grupo" onClose={onClose}>
      {!permitido ? (
        <div className="space-y-3 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-danger/15 text-danger"><Lock size={26} aria-hidden /></span>
          <p className="text-lg font-bold text-ink">Solo para therians</p>
          <Aviso>Las salas y encuentros de manada son exclusivos para therians. No podés crearlos con una cuenta No-Therian.</Aviso>
          <p className="text-sm text-ink-muted">Tu chat 1 a 1 sigue libre: podés escribirle a quien hizo match o publicó una alerta.</p>
          <Btn className="w-full" onClick={onClose}>Entendido</Btn>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <fieldset className="mb-4">
            <legend className="mb-1 text-sm font-semibold text-ink">Tipo</legend>
            <div className="grid gap-2">
              {TIPOS.map(({ id, label, Icono }) => (
                <button key={id} type="button" aria-pressed={tipo === id} onClick={() => { setTipo(id); setError('') }}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl border px-3 text-left text-sm font-semibold transition ${tipo === id ? 'border-brand bg-brand/12 text-brand' : 'border-edge/20 bg-surface-field/70 text-ink hover:bg-surface-field'}`}>
                  <Icono size={18} aria-hidden /> {label}
                </button>
              ))}
            </div>
          </fieldset>

          <Campo label="Nombre"><input className={inputCls} value={f.nombre} maxLength={40} onChange={(e) => set('nombre')(e.target.value)} placeholder={tipo === 'sala' ? 'Ej: Aullidos del finde' : 'Ej: Ladridos a la luna'} /></Campo>
          <Campo label="Descripción / temática (opcional)"><textarea className={`${inputCls} min-h-20 py-2`} value={f.descripcion} maxLength={200} onChange={(e) => set('descripcion')(e.target.value)} placeholder="De qué se trata" /></Campo>

          <p className="mb-1 text-sm font-semibold text-ink">Especies</p>
          <div className="mb-2"><Chip activo={abierta} onClick={() => setAbierta(!abierta)}>{abierta && <Check size={14} aria-hidden />}Abierta a todas</Chip></div>
          {!abierta && <div className="mb-3"><SelectorEspecies valor={especies} onChange={setEspecies} /></div>}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Campo label="Etiqueta (opcional)"><input className={inputCls} value={f.etiqueta} maxLength={20} onChange={(e) => set('etiqueta')(e.target.value)} placeholder="Ej: Cánidos" /></Campo>
            <Campo label="Capacidad (opcional)"><input className={inputCls} inputMode="numeric" value={f.capacidad} onChange={(e) => set('capacidad')(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="Ej: 12" /></Campo>
          </div>

          {tipo === 'virtual' && (
            <>
              <Campo label="Cuándo"><input className={inputCls} value={f.cuando} onChange={(e) => set('cuando')(e.target.value)} placeholder="Ej: Sábado 22:00" /></Campo>
              <p className="mb-1 text-sm font-semibold text-ink">Modalidad</p>
              <div className="mb-3 grid grid-cols-2 gap-2">
                {(['Amoroso', 'Manada / Amigos'] as const).map((m) => <Btn key={m} type="button" variante={modalidad === m ? 'primario' : 'secundario'} aria-pressed={modalidad === m} onClick={() => setModalidad(m)}>{m}</Btn>)}
              </div>
              <p className="mb-1 text-sm font-semibold text-ink">Actividades</p>
              <div className="mb-3 flex flex-wrap gap-2">
                {ACTIVIDADES.map((a) => { const on = acts.includes(a); return <Chip key={a} activo={on} onClick={() => setActs(on ? acts.filter((x) => x !== a) : [...acts, a])}>{on && <Check size={14} aria-hidden />}{a}</Chip> })}
              </div>
            </>
          )}
          {tipo === 'presencial' && (
            <>
              <Campo label="Lugar"><input className={inputCls} value={f.lugar} onChange={(e) => set('lugar')(e.target.value)} placeholder="Ej: Plaza Francia, bajo el árbol" /></Campo>
              <Campo label="Ciudad (centra el mapa)">
                <select className={inputCls} value={f.ciudad} onChange={(e) => set('ciudad')(e.target.value)}>{Object.keys(CIUDADES).map((c) => <option key={c}>{c}</option>)}</select>
              </Campo>
              <div className="grid grid-cols-2 gap-2">
                <Campo label="Fecha"><input className={inputCls} type="date" value={f.fecha} onChange={(e) => set('fecha')(e.target.value)} /></Campo>
                <Campo label="Hora"><input className={inputCls} type="time" value={f.hora} onChange={(e) => set('hora')(e.target.value)} /></Campo>
              </div>
            </>
          )}

          {mayor && (
            <label className="mb-3 flex min-h-11 cursor-pointer items-start gap-2 rounded-xl bg-brand/8 p-2 text-sm text-ink">
              <input type="checkbox" checked={privada} disabled={me.patita} onChange={(e) => setPrivadaOpt(e.target.checked)} className="mt-0.5 size-5 shrink-0 rounded accent-brand" />
              <span><b>Privada Modo Patita (+18)</b><span className="block text-xs text-ink-muted">{me.patita ? 'Con tu Modo Patita activo, se crea aislada en ese modo.' : 'Solo la verán quienes tengan el Modo Patita activo.'}</span></span>
            </label>
          )}

          {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
          <Btn type="submit" className="w-full">{tipo === 'sala' ? 'Crear sala' : tipo === 'virtual' ? 'Publicar encuentro virtual' : 'Publicar encuentro presencial'}</Btn>
        </form>
      )}
    </Modal>
  )
}
