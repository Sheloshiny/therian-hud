import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarPlus, Check, Lock, MapPin, Plus, Send, ShieldAlert, Users } from 'lucide-react'
import { Btn, Campo, Chip, Fobico, Modal, Vacio, inputCls } from '../ui'
import { ACTIVIDADES, PALABRA_SUGERIDA, detectarInsulto, type Mensaje, type Sala } from '../data'
import { uid, useMe, useStore } from '../store'

export function Encuentros({ salaInicial }: { salaInicial: string | null }) {
  const me = useMe()
  const [sub, setSub] = useState<'virtuales' | 'chat'>(salaInicial ? 'chat' : 'virtuales')

  // REQ-06: bloqueo a quienes no son therian
  if (!me.esTherian)
    return (
      <div className="m-4 flex flex-col items-center gap-3 rounded-2xl border-2 border-black bg-white p-6 text-center shadow-nb-lg">
        <span className="grid size-16 place-items-center rounded-full border-2 border-black bg-peligro text-white"><Lock size={30} aria-hidden /></span>
        <h2 className="text-xl font-black">Encuentros solo para therians</h2>
        <p>Tu perfil figura como <b>No-Therian</b>, así que no podés entrar a los encuentros entre therians (virtuales ni chats).</p>
        <p className="text-sm text-soft">Podés seguir explorando perfiles y ayudar en la pestaña Perdidos.</p>
      </div>
    )

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-2 gap-2 p-4 pb-0">
        {(['virtuales', 'chat'] as const).map((s) => (
          <Btn key={s} variante={sub === s ? 'primario' : 'secundario'} onClick={() => setSub(s)} aria-pressed={sub === s}>
            {s === 'virtuales' ? 'Virtuales' : 'Chat'}
          </Btn>
        ))}
      </div>
      {sub === 'virtuales' ? <Virtuales /> : <Chat salaInicial={salaInicial} />}
    </div>
  )
}

function Virtuales() {
  const me = useMe()
  const { db, setDb } = useStore()
  const [crear, setCrear] = useState(false)

  const alternar = (id: string) =>
    setDb((d) => ({
      ...d,
      virtuales: d.virtuales.map((v) =>
        v.id !== id ? v : { ...v, miembros: v.miembros.includes(me.nombre) ? v.miembros.filter((m) => m !== me.nombre) : [...v.miembros, me.nombre] },
      ),
    }))

  return (
    <div className="space-y-3 p-4">
      <Btn className="w-full" onClick={() => setCrear(true)}><Plus size={18} aria-hidden /> Crear encuentro virtual</Btn>
      {db.virtuales.length === 0 && <Vacio titulo="Todavía no hay encuentros virtuales" texto="Creá el primero y convocá a la manada." />}
      {db.virtuales.map((v) => {
        const unido = v.miembros.includes(me.nombre)
        return (
          <article key={v.id} className="rounded-xl border-2 border-black bg-white p-4 shadow-nb">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-lg font-black">{v.titulo}</h3>
              <Chip tono={v.modalidad === 'Amoroso' ? 'accent' : 'negro'}>{v.modalidad}</Chip>
            </div>
            <p className="text-sm text-soft">{v.cuando} · Organiza {v.creador}</p>
            <div className="my-2 flex flex-wrap gap-2">{v.actividades.map((a) => <Chip key={a}>{a}</Chip>)}</div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-sm font-bold"><Users size={16} aria-hidden /> {v.miembros.length} participante{v.miembros.length === 1 ? '' : 's'}</span>
              <Btn variante={unido ? 'secundario' : 'primario'} onClick={() => alternar(v.id)}>{unido ? 'Salir' : 'Unirme'}</Btn>
            </div>
          </article>
        )
      })}
      {crear && <CrearVirtual onClose={() => setCrear(false)} />}
    </div>
  )
}

function CrearVirtual({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { setDb } = useStore()
  const [titulo, setTitulo] = useState('')
  const [cuando, setCuando] = useState('')
  const [modalidad, setModalidad] = useState<'Amoroso' | 'Manada / Amigos'>('Manada / Amigos')
  const [acts, setActs] = useState<string[]>([])
  const [error, setError] = useState('')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!titulo.trim() || !cuando.trim()) return setError('Poné un título y cuándo es.')
    if (acts.length === 0) return setError('Elegí al menos una actividad.')
    const v = { id: uid(), titulo: titulo.trim(), modalidad, actividades: acts, cuando: cuando.trim(), creador: me.nombre, miembros: [me.nombre] }
    setDb((d) => ({ ...d, virtuales: [v, ...d.virtuales] }))
    onClose()
  }

  return (
    <Modal titulo="Nuevo encuentro virtual" onClose={onClose}>
      <form onSubmit={enviar}>
        <Campo label="Título"><input className={inputCls} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Ladridos a la luna" /></Campo>
        <Campo label="Cuándo"><input className={inputCls} value={cuando} onChange={(e) => setCuando(e.target.value)} placeholder="Ej: Sábado 22:00" /></Campo>
        <p className="mb-1 text-sm font-bold">Modalidad</p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(['Amoroso', 'Manada / Amigos'] as const).map((m) => (
            <Btn key={m} type="button" variante={modalidad === m ? 'primario' : 'secundario'} aria-pressed={modalidad === m} onClick={() => setModalidad(m)}>{m}</Btn>
          ))}
        </div>
        <p className="mb-1 text-sm font-bold">Actividades</p>
        <div className="flex flex-wrap gap-2">
          {ACTIVIDADES.map((a) => {
            const on = acts.includes(a)
            return <Chip key={a} activo={on} onClick={() => setActs(on ? acts.filter((x) => x !== a) : [...acts, a])}>{on && <Check size={14} aria-hidden />}{a}</Chip>
          })}
        </div>
        {error && <p role="alert" className="mt-3 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
        <Btn type="submit" className="mt-4 w-full">Publicar encuentro</Btn>
      </form>
    </Modal>
  )
}

function Chat({ salaInicial }: { salaInicial: string | null }) {
  const me = useMe()
  const { db } = useStore()
  const [abierta, setAbierta] = useState<string | null>(salaInicial)
  const salas = db.salas.filter((s) => s.owner === me.id)
  const sala = salas.find((s) => s.id === abierta)

  if (sala) return <SalaChat sala={sala} volver={() => setAbierta(null)} />
  if (salas.length === 0) return <Vacio titulo="Todavía no tenés chats" texto="Hacé match en Explorar para abrir una conversación." />

  return (
    <ul className="space-y-3 p-4">
      {salas.map((s) => (
        <li key={s.id}>
          <button onClick={() => setAbierta(s.id)} className="flex min-h-16 w-full items-center gap-3 rounded-xl border-2 border-black bg-white p-3 text-left shadow-nb">
            <span className={`grid size-11 shrink-0 place-items-center rounded-full border-2 border-black ${s.tipo === 'grupo' ? 'bg-lila' : 'bg-accent text-white'}`}>
              {s.tipo === 'grupo' ? <Users size={20} aria-hidden /> : <span className="font-black">{s.nombre[0]}</span>}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-black">{s.nombre}</span>
              <span className="block truncate text-sm text-soft">{s.mensajes.at(-1)?.texto ?? s.sub}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

const RESPUESTAS = ['¡Me encanta la idea!', 'Jajaja dale, contá más.', 'Yo me sumo seguro.', '¿Y si nos juntamos este finde?']

function SalaChat({ sala, volver }: { sala: Sala; volver: () => void }) {
  const me = useMe()
  const { setDb, updateMe } = useStore()
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [proponer, setProponer] = useState(false)
  const fin = useRef<HTMLDivElement>(null)

  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [sala.mensajes.length])

  const agregar = (m: Mensaje) =>
    setDb((d) => ({ ...d, salas: d.salas.map((s) => (s.id === sala.id ? { ...s, mensajes: [...s.mensajes, m] } : s)) }))

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const t = texto.trim()
    if (!t) return
    const insulto = detectarInsulto(t)
    if (insulto) {
      // REQ-09: se bloquea el mensaje y se marca públicamente
      updateMe({ fobico: true })
      setAviso('Mensaje bloqueado: detectamos lenguaje agresivo. Se te asignó el cartel público "Therianfóbico".')
      setTexto('')
      return
    }
    setAviso('')
    agregar({ id: uid(), autor: me.nombre, autorId: me.id, texto: t })
    setTexto('')
    if (sala.tipo === '1a1')
      setTimeout(() => agregar({ id: uid(), autor: sala.nombre, texto: RESPUESTAS[Math.floor(Math.random() * RESPUESTAS.length)] }), 900)
  }

  const confirmar = (msgId: string) =>
    setDb((d) => ({
      ...d,
      salas: d.salas.map((s) => s.id !== sala.id ? s : {
        ...s,
        mensajes: s.mensajes.map((m) => {
          if (m.id !== msgId || !m.propuesta) return m
          const c = m.propuesta.confirmados
          return { ...m, propuesta: { ...m.propuesta, confirmados: c.includes(me.nombre) ? c.filter((x) => x !== me.nombre) : [...c, me.nombre] } }
        }),
      }),
    }))

  return (
    <div className="flex h-[calc(100dvh-10.5rem)] flex-col md:h-[calc(100dvh-12rem)]">
      <div className="flex items-center gap-2 px-4 pt-3">
        <button onClick={volver} aria-label="Volver a los chats" className="grid size-11 place-items-center rounded-lg border-2 border-black bg-white shadow-nb"><ArrowLeft size={20} /></button>
        <div className="min-w-0 flex-1"><p className="truncate font-black leading-tight">{sala.nombre}</p><p className="text-xs text-soft">{sala.sub}</p></div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {sala.mensajes.map((m) => {
          const mio = m.autorId === me.id
          const fobico = mio ? me.fobico : m.autorFobico
          return (
            <div key={m.id} className={`flex flex-col ${mio ? 'items-end' : 'items-start'}`}>
              <div className="mb-0.5 flex items-center gap-1 text-xs font-bold">{m.autor}{fobico && <Fobico />}</div>
              {m.propuesta ? (
                <div className="w-full max-w-[85%] rounded-xl border-2 border-black bg-lima p-3 shadow-nb">
                  <p className="mb-1 flex items-center gap-1 font-black"><CalendarPlus size={18} aria-hidden /> Propuesta de encuentro presencial</p>
                  <p className="flex items-center gap-1"><MapPin size={14} aria-hidden /> {m.propuesta.lugar}</p>
                  <p className="text-sm">{m.propuesta.fecha} · {m.propuesta.hora} h</p>
                  <p className="my-2 text-sm font-bold">Confirmaron: {m.propuesta.confirmados.length ? m.propuesta.confirmados.join(', ') : 'nadie todavía'}</p>
                  <Btn className="w-full" variante={m.propuesta.confirmados.includes(me.nombre) ? 'secundario' : 'primario'} onClick={() => confirmar(m.id)}>
                    <Check size={18} aria-hidden /> {m.propuesta.confirmados.includes(me.nombre) ? 'Asistencia confirmada' : 'Confirmar asistencia'}
                  </Btn>
                </div>
              ) : (
                <p className={`max-w-[85%] rounded-xl border-2 border-black px-3 py-2 ${mio ? 'bg-accent text-white' : 'bg-white'}`}>{m.texto}</p>
              )}
            </div>
          )
        })}
        <div ref={fin} />
      </div>
      {aviso && <p role="alert" className="mx-4 mb-2 flex items-start gap-2 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white"><ShieldAlert size={18} className="shrink-0" aria-hidden />{aviso}</p>}
      <form onSubmit={enviar} className="border-t-2 border-black bg-white p-3">
        <Btn type="button" variante="oscuro" className="mb-2 w-full" onClick={() => setProponer(true)}><CalendarPlus size={18} aria-hidden /> Proponer encuentro presencial</Btn>
        <div className="flex gap-2">
          <input className={inputCls} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí un mensaje" aria-label="Mensaje" />
          <Btn type="submit" aria-label="Enviar" className="px-4"><Send size={20} /></Btn>
        </div>
        <p className="mt-1 text-xs text-soft">Prueba del filtro: escribí «{PALABRA_SUGERIDA}» y mirá qué pasa.</p>
      </form>
      {proponer && <Proponer onClose={() => setProponer(false)} onOk={(p) => { agregar({ id: uid(), autor: me.nombre, autorId: me.id, texto: '', propuesta: { ...p, confirmados: [me.nombre] } }); setProponer(false) }} />}
    </div>
  )
}

function Proponer({ onClose, onOk }: { onClose: () => void; onOk: (p: { lugar: string; fecha: string; hora: string }) => void }) {
  const [p, setP] = useState({ lugar: '', fecha: '', hora: '' })
  const [error, setError] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!p.lugar.trim() || !p.fecha || !p.hora) return setError('Completá lugar, fecha y hora.')
    const detectado = detectarInsulto(p.lugar)
    if (detectado) return setError('El lugar contiene lenguaje no permitido.')
    onOk({ ...p, lugar: p.lugar.trim() })
  }
  return (
    <Modal titulo="Proponer encuentro presencial" onClose={onClose}>
      <form onSubmit={enviar}>
        <Campo label="Lugar"><input className={inputCls} value={p.lugar} onChange={(e) => setP({ ...p, lugar: e.target.value })} placeholder="Ej: Plaza Francia, bajo el árbol" /></Campo>
        <div className="grid grid-cols-2 gap-2">
          <Campo label="Fecha"><input className={inputCls} type="date" value={p.fecha} onChange={(e) => setP({ ...p, fecha: e.target.value })} /></Campo>
          <Campo label="Hora"><input className={inputCls} type="time" value={p.hora} onChange={(e) => setP({ ...p, hora: e.target.value })} /></Campo>
        </div>
        {error && <p role="alert" className="mb-2 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
        <Btn type="submit" className="w-full">Enviar propuesta al chat</Btn>
      </form>
    </Modal>
  )
}
