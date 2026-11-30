import { useState, type FormEvent } from 'react'
import { Coins, Lock, MapPin, MessageCircle, Search, Send } from 'lucide-react'
import type { AlertaTherianPerdido, EstadoPerdido } from '../data'
import { Aviso, Btn, Chip, Fobico } from '../ui'
import { useMe, useStore } from '../store'
import { Tiempo } from './Tiempo'

const ESTADOS: EstadoPerdido[] = ['Perdido', 'Avistado', 'Encontrado']
const TONO = { Perdido: 'peligro', Avistado: 'aviso', Encontrado: 'exito' } as const

export function TarjetaPerdido({ a, irAlChat }: { a: AlertaTherianPerdido; irAlChat: (salaId: string) => void }) {
  const me = useMe()
  const { db, comentarAlerta, cambiarEstadoAlerta, contactarAlerta } = useStore()
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const esMia = a.creadorId === me.id
  const puedeCambiar = esMia || me.rol === 'admin'
  const fobicoDe = (id: string) => !!db.users.find((u) => u.id === id)?.fobico

  const comentar = async (e: FormEvent) => {
    e.preventDefault()
    const r = await comentarAlerta(a.id, texto)
    setError(r.ok ? '' : r.motivo)
    if (r.ok) setTexto('')
  }
  const contactar = async () => {
    const r = await contactarAlerta(a.id)
    if (r.ok) irAlChat(r.valor)
    else setError(r.motivo)
  }
  const cambiar = async (estado: EstadoPerdido) => {
    const r = await cambiarEstadoAlerta(a.id, estado)
    setError(r.ok ? '' : r.motivo)
  }

  return (
    <article className={`surface-card space-y-3 p-4 ${a.estado === 'Encontrado' ? 'opacity-90' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold text-ink"><Search size={18} aria-hidden /> {a.nombre}</h3>
        <div className="flex flex-wrap justify-end gap-1">
          {a.privado && <Chip tono="aviso"><Lock size={11} aria-hidden /> +18</Chip>}
          <Chip tono={TONO[a.estado]}>{a.estado}</Chip>
        </div>
      </div>
      <p className="text-ink-soft">{a.descripcion}</p>
      <p className="flex items-center gap-1 text-sm text-ink-muted"><MapPin size={14} aria-hidden /> Última zona vista: <b className="text-ink">{a.zona}</b></p>
      <p className="flex items-center gap-1 rounded-xl bg-warn/15 px-2 py-1 text-sm font-semibold text-ink"><Coins size={16} aria-hidden /> Recompensa: {a.recompensa || 'No especificada'}</p>
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">Publicó {a.creador} ({a.reportaRol}) · <Tiempo de={a} />{fobicoDe(a.creadorId) && <Fobico />}</p>

      {puedeCambiar ? (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Estado de la alerta">
          {ESTADOS.map((s) => <Btn key={s} variante={a.estado === s ? 'primario' : 'secundario'} aria-pressed={a.estado === s} onClick={() => cambiar(s)} className="px-1">{s}</Btn>)}
        </div>
      ) : (
        <Btn variante="suave" className="w-full" onClick={contactar}><MessageCircle size={17} aria-hidden /> Contactar</Btn>
      )}

      <div className="border-t border-edge/10 pt-3">
        <p className="mb-2 text-sm font-bold text-ink">Comentarios ({a.comentarios.length})</p>
        {a.comentarios.length === 0 && <p className="mb-2 text-sm text-ink-muted">Todavía nadie comentó. Si lo viste, contá dónde.</p>}
        <ul className="mb-2 space-y-2">
          {a.comentarios.map((c) => (
            <li key={c.id} className="rounded-xl bg-surface-field px-3 py-2 text-sm">
              <span className="flex flex-wrap items-center gap-1 font-bold text-ink">{c.autor}{fobicoDe(c.autorId) && <Fobico />}<Tiempo de={c} className="text-xs font-normal text-ink-muted" /></span>
              <span className="text-ink-soft">{c.texto}</span>
            </li>
          ))}
        </ul>
        <form onSubmit={comentar} className="flex gap-2">
          <input className="min-h-11 flex-1 rounded-full border border-edge/20 bg-surface-field px-4 text-base text-ink placeholder:text-ink-faint" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí un comentario…" aria-label={`Comentar la alerta de ${a.nombre}`} />
          <button type="submit" aria-label="Enviar comentario" className="grid size-11 place-items-center rounded-full bg-brand text-on-brand"><Send size={18} aria-hidden /></button>
        </form>
        {error && <div className="mt-2"><Aviso>{error}</Aviso></div>}
      </div>
    </article>
  )
}
