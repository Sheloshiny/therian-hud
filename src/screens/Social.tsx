import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarPlus, Check, Lock, MessageSquare, Plus, Send, ShieldAlert, User, Users } from 'lucide-react'
import { Aviso, Btn, Campo, Chip, Fobico, Modal, Vacio, inputCls } from '../ui'
import { ACTIVIDADES, CIUDADES, PALABRA_SUGERIDA, type Sala } from '../data'
import { aplicarFiltros, FiltroModoPatita } from '../domain/discover/EstrategiasFiltrado'
import { comunidad, useMe, useStore } from '../store'
import { TarjetaPresencial } from '../components/TarjetaPresencial'
import { TarjetaVirtual } from '../components/TarjetaVirtual'

type Sub = 'chat' | 'virtuales' | 'presenciales'
const SUBS: { id: Sub; label: string }[] = [
  { id: 'chat', label: 'Chat' },
  { id: 'virtuales', label: 'Virtuales' },
  { id: 'presenciales', label: 'Presenciales' },
]

export function Social({ salaInicial, onChatAbierto }: { salaInicial: string | null; onChatAbierto: (abierto: boolean) => void }) {
  const [sub, setSub] = useState<Sub>('chat')
  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="grid grid-cols-3 gap-2 p-4 pb-0" role="tablist" aria-label="Secciones de Social">
        {SUBS.map((s) => (
          <Btn key={s.id} role="tab" aria-selected={sub === s.id} variante={sub === s.id ? 'primario' : 'secundario'} onClick={() => setSub(s.id)}>{s.label}</Btn>
        ))}
      </div>
      {sub === 'chat' && <Chat salaInicial={salaInicial} onChatAbierto={onChatAbierto} />}
      {sub === 'virtuales' && <Virtuales />}
      {sub === 'presenciales' && <Presenciales />}
    </div>
  )
}

function BloqueoEncuentros() {
  return (
    <div className="surface-card m-4 flex flex-col items-center gap-3 p-6 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-danger/15 text-danger"><Lock size={26} aria-hidden /></span>
      <h2 className="text-xl font-bold text-ink">Encuentros solo para therians</h2>
      <p className="text-ink-soft">Tu perfil figura como <b>No-Therian</b>, así que no podés entrar a los encuentros virtuales ni de manada entre therians.</p>
      <p className="text-sm text-ink-muted">Tu chat 1 a 1 sigue disponible, y podés ayudar con las alertas de perdidos en Inicio.</p>
    </div>
  )
}

function useVisibles<T extends { privado: boolean; ts: number }>(items: T[]): T[] {
  const me = useMe()
  return aplicarFiltros<T>(items, [new FiltroModoPatita()], { me, privado: me.patita && me.edad >= 18, vistos: [] }).sort((a, b) => b.ts - a.ts)
}

// ───────────── Virtuales ─────────────
function Virtuales() {
  const me = useMe()
  const { db } = useStore()
  const [crear, setCrear] = useState(false)
  const lista = useVisibles(db.virtuales)
  if (!comunidad.permisos(me).encuentros) return <BloqueoEncuentros />
  return (
    <div className="space-y-3 p-4">
      <Btn className="w-full" onClick={() => setCrear(true)}><Plus size={18} aria-hidden /> Crear encuentro virtual</Btn>
      {lista.length === 0 && <Vacio titulo="Todavía no hay encuentros virtuales" texto="Creá el primero y convocá a la manada." />}
      <div className="grid gap-3 md:grid-cols-2">{lista.map((v) => <TarjetaVirtual key={v.id} v={v} />)}</div>
      {crear && <CrearVirtual onClose={() => setCrear(false)} />}
    </div>
  )
}

function CrearVirtual({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const [titulo, setTitulo] = useState('')
  const [cuando, setCuando] = useState('')
  const [modalidad, setModalidad] = useState<'Amoroso' | 'Manada / Amigos'>('Manada / Amigos')
  const [acts, setActs] = useState<string[]>([])
  const [error, setError] = useState('')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const r = comunidad.crearEncuentroVirtual(me, { titulo, cuando, modalidad, actividades: acts })
    if (r.ok) onClose()
    else setError(r.motivo)
  }

  return (
    <Modal titulo="Nuevo encuentro virtual" onClose={onClose}>
      <form onSubmit={enviar}>
        <Campo label="Título"><input className={inputCls} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Ladridos a la luna" /></Campo>
        <Campo label="Cuándo"><input className={inputCls} value={cuando} onChange={(e) => setCuando(e.target.value)} placeholder="Ej: Sábado 22:00" /></Campo>
        <p className="mb-1 text-sm font-semibold text-ink">Modalidad</p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(['Amoroso', 'Manada / Amigos'] as const).map((m) => <Btn key={m} type="button" variante={modalidad === m ? 'primario' : 'secundario'} aria-pressed={modalidad === m} onClick={() => setModalidad(m)}>{m}</Btn>)}
        </div>
        <p className="mb-1 text-sm font-semibold text-ink">Actividades</p>
        <div className="flex flex-wrap gap-2">
          {ACTIVIDADES.map((a) => {
            const on = acts.includes(a)
            return <Chip key={a} activo={on} onClick={() => setActs(on ? acts.filter((x) => x !== a) : [...acts, a])}>{on && <Check size={14} aria-hidden />}{a}</Chip>
          })}
        </div>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <Btn type="submit" className="mt-4 w-full">Publicar encuentro</Btn>
      </form>
    </Modal>
  )
}

// ───────────── Presenciales ─────────────
function Presenciales() {
  const me = useMe()
  const { db } = useStore()
  const [crear, setCrear] = useState(false)
  const lista = useVisibles(db.presenciales)
  if (!comunidad.permisos(me).encuentros) return <BloqueoEncuentros />
  return (
    <div className="space-y-3 p-4">
      <Btn className="w-full" onClick={() => setCrear(true)}><CalendarPlus size={18} aria-hidden /> Proponer encuentro presencial</Btn>
      {lista.length === 0 && <Vacio titulo="No hay encuentros presenciales" texto="Proponé uno con lugar, fecha y hora." />}
      <div className="grid gap-3 md:grid-cols-2">{lista.map((p) => <TarjetaPresencial key={p.id} p={p} />)}</div>
      {crear && <ProponerPresencial onClose={() => setCrear(false)} />}
    </div>
  )
}

function ProponerPresencial({ onClose, salaId }: { onClose: () => void; salaId?: string }) {
  const me = useMe()
  const [p, setP] = useState({ titulo: '', lugar: '', ciudad: Object.keys(CIUDADES)[0], fecha: '', hora: '' })
  const [error, setError] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const r = comunidad.crearEncuentroPresencial(me, { ...p, salaId })
    if (r.ok) onClose()
    else setError(r.motivo)
  }
  return (
    <Modal titulo="Proponer encuentro presencial" onClose={onClose}>
      <form onSubmit={enviar}>
        <Campo label="Título"><input className={inputCls} value={p.titulo} onChange={(e) => setP({ ...p, titulo: e.target.value })} placeholder="Ej: Mateada en la plaza" /></Campo>
        <Campo label="Lugar"><input className={inputCls} value={p.lugar} onChange={(e) => setP({ ...p, lugar: e.target.value })} placeholder="Ej: Plaza Francia, bajo el árbol" /></Campo>
        <Campo label="Ciudad (centra el mapa)">
          <select className={inputCls} value={p.ciudad} onChange={(e) => setP({ ...p, ciudad: e.target.value })}>{Object.keys(CIUDADES).map((c) => <option key={c}>{c}</option>)}</select>
        </Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo label="Fecha"><input className={inputCls} type="date" value={p.fecha} onChange={(e) => setP({ ...p, fecha: e.target.value })} /></Campo>
          <Campo label="Hora"><input className={inputCls} type="time" value={p.hora} onChange={(e) => setP({ ...p, hora: e.target.value })} /></Campo>
        </div>
        {error && <div className="mb-2"><Aviso>{error}</Aviso></div>}
        <Btn type="submit" className="w-full">{salaId ? 'Enviar propuesta al chat' : 'Publicar propuesta'}</Btn>
      </form>
    </Modal>
  )
}

// ───────────── Chat ─────────────
function Chat({ salaInicial, onChatAbierto }: { salaInicial: string | null; onChatAbierto: (abierto: boolean) => void }) {
  const me = useMe()
  const { db } = useStore()
  const [abierta, setAbierta] = useState<string | null>(salaInicial)
  const [lista, setLista] = useState<'1a1' | 'grupo'>('1a1')
  const salas = db.salas.filter((s) => s.owner === me.id)
  const sala = salas.find((s) => s.id === abierta) ?? null

  useEffect(() => { onChatAbierto(!!sala); return () => onChatAbierto(false) }, [sala, onChatAbierto])
  useEffect(() => { if (sala) setLista(sala.tipo) }, [sala])

  const filtradas = salas.filter((s) => s.tipo === lista)
  const grupoBloqueado = lista === 'grupo' && !comunidad.permisos(me).chatGrupal

  const panelLista = (
    <div className={`surface-card overflow-hidden md:block ${sala ? 'hidden' : 'block'}`}>
      <div className="grid grid-cols-2 gap-1 border-b border-edge/10 p-2">
        {([['1a1', 'Directos', User], ['grupo', 'Salas', Users]] as const).map(([id, label, Icono]) => (
          <button key={id} onClick={() => setLista(id)} aria-pressed={lista === id}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${lista === id ? 'bg-brand/15 text-brand' : 'text-ink-muted hover:bg-surface-field'}`}>
            <Icono size={16} aria-hidden /> {label}
          </button>
        ))}
      </div>
      {grupoBloqueado ? (
        <p className="p-4 text-sm text-ink-muted"><Lock size={16} className="mb-1 inline" aria-hidden /> Las salas de manada son solo para therians. Tus chats directos siguen disponibles.</p>
      ) : filtradas.length === 0 ? (
        <p className="p-4 text-sm text-ink-muted">{lista === '1a1' ? 'Todavía no tenés chats directos. Hacé match en Descubrir o tocá «Contactar» en una alerta.' : 'No estás en salas todavía.'}</p>
      ) : (
        <ul>
          {filtradas.map((s) => (
            <li key={s.id}>
              <button onClick={() => setAbierta(s.id)} aria-current={sala?.id === s.id}
                className={`flex min-h-16 w-full items-center gap-3 border-b border-edge/10 p-3 text-left last:border-0 ${sala?.id === s.id ? 'bg-brand/10' : 'hover:bg-surface-field'}`}>
                <span className={`grid size-11 shrink-0 place-items-center rounded-full font-bold ${s.tipo === 'grupo' ? 'bg-brand-2/20 text-brand-2' : 'bg-brand/15 text-brand'}`}>
                  {s.tipo === 'grupo' ? <Users size={20} aria-hidden /> : s.nombre[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-ink">{s.nombre}</span>
                  <span className="block truncate text-sm text-ink-muted">{s.mensajes.at(-1)?.texto || s.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  return (
    <div className="grid gap-3 p-4 md:grid-cols-[20rem_1fr]">
      {panelLista}
      {sala ? (
        <SalaChat key={sala.id} sala={sala} volver={() => setAbierta(null)} />
      ) : (
        <div className="surface-card hidden place-items-center p-10 text-center md:grid">
          <div><MessageSquare size={36} className="mx-auto mb-2 text-ink-muted" aria-hidden /><p className="font-bold text-ink">Elegí una conversación</p><p className="text-sm text-ink-muted">Chats 1 a 1 y salas grupales de la manada.</p></div>
        </div>
      )}
    </div>
  )
}

function SalaChat({ sala, volver }: { sala: Sala; volver: () => void }) {
  const me = useMe()
  const { db } = useStore()
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [proponer, setProponer] = useState(false)
  const fin = useRef<HTMLDivElement>(null)
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [sala.mensajes.length])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const r = comunidad.enviarMensaje(me, sala.id, texto)
    setAviso(r.ok ? '' : r.motivo)
    if (r.ok || r.motivo.startsWith('Bloqueado')) setTexto('')
  }

  return (
    <div className="surface-card flex h-[calc(100dvh-13rem)] min-h-[22rem] flex-col overflow-hidden md:h-[calc(100dvh-11rem)]">
      <div className="flex items-center gap-2 border-b border-edge/10 px-3 py-2">
        <button onClick={volver} aria-label="Volver a los chats" className="grid size-11 place-items-center rounded-xl text-ink hover:bg-surface-field md:hidden"><ArrowLeft size={20} /></button>
        <div className="min-w-0 flex-1"><p className="truncate font-bold text-ink">{sala.nombre}</p><p className="text-xs text-ink-muted">{sala.sub}</p></div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {sala.mensajes.map((m) => {
          const mio = m.autorId === me.id
          const fobico = mio ? me.fobico : m.autorFobico
          const pres = m.presencialId ? db.presenciales.find((p) => p.id === m.presencialId) : undefined
          return (
            <div key={m.id} className={`flex flex-col ${mio ? 'items-end' : 'items-start'}`}>
              <div className="mb-0.5 flex items-center gap-1 text-xs font-semibold text-ink-muted">{m.autor}{fobico && <Fobico />}</div>
              {m.presencialId ? (
                <div className="w-full max-w-[92%] md:max-w-[80%]">{pres ? <TarjetaPresencial p={pres} /> : <p className="text-sm text-ink-muted">Esta propuesta ya no está disponible.</p>}</div>
              ) : (
                <p className={`max-w-[85%] rounded-2xl px-3 py-2 ${mio ? 'bg-brand text-on-brand' : 'bg-surface-field text-ink'}`}>{m.texto}</p>
              )}
            </div>
          )
        })}
        <div ref={fin} />
      </div>
      {aviso && <div className="mx-3 mb-2 flex items-start gap-2"><ShieldAlert size={18} className="mt-2 shrink-0 text-danger" aria-hidden /><Aviso>{aviso}</Aviso></div>}
      <form onSubmit={enviar} className="border-t border-edge/10 p-3">
        {comunidad.permisos(me).encuentros && (
          <Btn type="button" variante="suave" className="mb-2 w-full" onClick={() => setProponer(true)}><CalendarPlus size={18} aria-hidden /> Proponer encuentro presencial</Btn>
        )}
        <div className="flex gap-2">
          <input className={inputCls} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí un mensaje" aria-label="Mensaje" />
          <Btn type="submit" aria-label="Enviar" className="px-4"><Send size={20} /></Btn>
        </div>
        <p className="mt-1 text-xs text-ink-faint">Prueba del filtro: escribí «{PALABRA_SUGERIDA}» y mirá qué pasa.</p>
      </form>
      {proponer && <ProponerPresencial salaId={sala.id} onClose={() => setProponer(false)} />}
    </div>
  )
}
