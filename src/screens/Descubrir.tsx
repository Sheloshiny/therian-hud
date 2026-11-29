import { useRef, useState, type PointerEvent } from 'react'
import { Check, Heart, Lock, MessageCircle, X } from 'lucide-react'
import { Avatar, Btn, Chip, Fobico, Vacio } from '../ui'
import { PERFILES, distanciaKm, type Perfil } from '../data'
import { aplicarFiltros, filtrosDescubrir } from '../domain/discover/EstrategiasFiltrado'
import { comunidad, servicios, useMe, useStore } from '../store'
import { TarjetaTherian } from '../components/TarjetaTherian'

const UMBRAL = 90

export function Descubrir({ irAlChat }: { irAlChat: (salaId: string) => void }) {
  const { db, updateMe } = useStore()
  const me = useMe()
  const [match, setMatch] = useState<{ perfil: Perfil; salaId: string } | null>(null)
  const [dx, setDx] = useState(0)
  const [saliendo, setSaliendo] = useState<0 | 1 | -1>(0)
  const inicio = useRef<number | null>(null)

  const privado = me.patita && me.edad >= 18
  const vistos = db.vistos[me.id] ?? []
  const visibles = aplicarFiltros(PERFILES, filtrosDescubrir(me), { me, privado, vistos })
    .sort((a, b) => Number(b.especies.some((e) => me.gustanEspecies.includes(e))) - Number(a.especies.some((e) => me.gustanEspecies.includes(e))))
  const actual = visibles[0]

  const resolver = (dir: 1 | -1) => {
    if (!actual || saliendo) return
    setSaliendo(dir)
    window.setTimeout(() => {
      if (dir === 1) {
        const r = comunidad.hacerMatch(me, actual.id)
        if (r.ok) setMatch({ perfil: actual, salaId: r.valor })
      } else {
        comunidad.descartarPerfil(me, actual.id)
      }
      setSaliendo(0)
      setDx(0)
    }, 240)
  }

  const bajar = (e: PointerEvent) => { inicio.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }
  const mover = (e: PointerEvent) => { if (inicio.current !== null && !saliendo) setDx(e.clientX - inicio.current) }
  const soltar = () => {
    if (inicio.current === null) return
    inicio.current = null
    if (Math.abs(dx) > UMBRAL) resolver(dx > 0 ? 1 : -1)
    else setDx(0)
  }

  const limpiar = () => {
    updateMe({ alcance: 'global', excluidas: [] })
    servicios.repo.mutar((d) => ({ ...d, vistos: { ...d.vistos, [me.id]: [] } }))
  }

  if (match)
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3 p-6 text-center">
        <div className="surface-card w-full space-y-3 p-6">
          <Heart size={44} className="mx-auto fill-love text-love transition-transform duration-500" aria-hidden />
          <p className="text-2xl font-extrabold text-ink">¡Hicieron match!</p>
          <p className="text-ink-muted">Vos y {match.perfil.nombre} se gustaron.</p>
          <div className="flex justify-center"><Avatar especies={match.perfil.especies} color={match.perfil.color} size={96} /></div>
          <div className="grid gap-2">
            <Btn onClick={() => irAlChat(match.salaId)}><MessageCircle size={18} aria-hidden /> Ir al chat</Btn>
            <Btn variante="secundario" onClick={() => setMatch(null)}>Seguir descubriendo</Btn>
          </div>
        </div>
      </div>
    )

  if (!actual)
    return (
      <Vacio titulo="No hay tarjetas con tus filtros actuales"
        texto={privado ? 'Modo Patita activo: solo ves perfiles privados +18.' : 'Probá ampliando la zona o quitando especies excluidas.'}
        accion={<Btn onClick={limpiar}>Limpiar filtros</Btn>} />
    )

  const salida = saliendo * 520
  const x = saliendo ? salida : dx
  const estilo = { transform: `translateX(${x}px) rotate(${x / 18}deg)`, opacity: saliendo ? 0 : 1 - Math.min(Math.abs(dx), 300) / 700, transition: inicio.current === null ? 'transform 240ms ease-out, opacity 240ms ease-out' : 'none' }
  const km = distanciaKm(me.ciudad, actual.ciudad)

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-4">
      {privado && <p className="flex items-center gap-2 rounded-xl bg-brand/15 px-3 py-2 text-sm font-semibold text-ink"><Lock size={16} aria-hidden /> Modo privado +18: solo ves contenido reservado.</p>}
      <div className="relative touch-pan-y select-none" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} style={estilo}
        role="group" aria-label={`Tarjeta de ${actual.nombre}`}>
        <TarjetaTherian
          titulo={`${actual.nombre}, ${actual.edad}`}
          subtitulo={`${actual.esTherian ? actual.especies.join(' + ') : 'No-Therian'} · ${actual.ciudad} · a ${km} km`}
          chips={actual.gustos.split(/,| y /).map((g) => g.trim()).filter(Boolean).slice(0, 3)}
          especies={actual.especies} color={actual.color}
          extra={<div className="flex gap-1">{actual.fobico && <Fobico />}{actual.privado && <Chip tono="aviso"><Lock size={11} aria-hidden /> +18</Chip>}</div>}
        />
        <span className="pointer-events-none absolute left-4 top-12 rotate-[-12deg] rounded-lg border-2 border-white px-2 font-extrabold text-white" style={{ opacity: dx > 30 ? Math.min(dx / UMBRAL, 1) : 0 }}>ME GUSTA</span>
        <span className="pointer-events-none absolute right-4 top-12 rotate-[12deg] rounded-lg border-2 border-white px-2 font-extrabold text-white" style={{ opacity: dx < -30 ? Math.min(-dx / UMBRAL, 1) : 0 }}>PASO</span>
      </div>
      <p className="text-center text-sm text-ink-muted">Quedan {visibles.length} tarjeta{visibles.length === 1 ? '' : 's'} · deslizá o tocá los botones</p>
      <div className="flex justify-center gap-6">
        <button onClick={() => resolver(-1)} aria-label="Descartar" className="grid size-16 place-items-center rounded-full bg-surface text-danger shadow-lg transition active:scale-90"><X size={30} strokeWidth={3} /></button>
        <button onClick={() => resolver(1)} aria-label="Aceptar y hacer match" className="grid size-16 place-items-center rounded-full bg-brand text-on-brand shadow-lg transition active:scale-90"><Check size={30} strokeWidth={3} /></button>
      </div>
    </div>
  )
}
