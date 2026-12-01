import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Check, Heart, IdCard, Lock, MessageCircle, X } from 'lucide-react'
import { Avatar, Btn, Chip, Fobico, Modal, Vacio } from '../ui'
import { COLORES, PERFILES, distanciaKm, type Perfil } from '../data'
import { aplicarFiltros, filtrosDescubrir } from '../domain/discover/EstrategiasFiltrado'
import { esPatitaActiva } from '../domain/profiles/modoPatita'
import { useMe, useStore } from '../store'
import { TarjetaTherian } from '../components/TarjetaTherian'

const UMBRAL = 90

export function Descubrir({ irAlChat }: { irAlChat: (salaId: string) => void }) {
  const { db, updateMe, hacerMatch, descartarPerfil, reiniciarDescubrir, perfilesRemotos } = useStore()
  const me = useMe()
  const [match, setMatch] = useState<{ perfil: Perfil; salaId: string } | null>(null)
  const [dx, setDx] = useState(0)
  const [saliendo, setSaliendo] = useState<0 | 1 | -1>(0)
  const [arrastrando, setArrastrando] = useState(false)
  const [miTarjeta, setMiTarjeta] = useState(false)
  const inicio = useRef<number | null>(null)

  const privado = esPatitaActiva(me)
  const vistos = db.vistos[me.id] ?? []
  const visibles = aplicarFiltros(perfilesRemotos ?? PERFILES, filtrosDescubrir(me), { me, privado, vistos })
    .sort((a, b) => Number(b.especies.some((e) => me.gustanEspecies.includes(e))) - Number(a.especies.some((e) => me.gustanEspecies.includes(e))))
  const actual = visibles[0]

  const resolverRef = useRef<(dir: 1 | -1) => void>(() => {})
  const resolver = (dir: 1 | -1) => {
    if (!actual || saliendo) return
    setSaliendo(dir)
    window.setTimeout(() => {
      if (dir === 1) {
        void hacerMatch(actual.id).then((r) => { if (r.ok) setMatch({ perfil: actual, salaId: r.valor }) })
      } else {
        void descartarPerfil(actual.id)
      }
      setSaliendo(0)
      setDx(0)
    }, 240)
  }

  useEffect(() => { resolverRef.current = resolver })

  const bajar = (e: PointerEvent) => { inicio.current = e.clientX; setArrastrando(true); e.currentTarget.setPointerCapture(e.pointerId) }
  const mover = (e: PointerEvent) => { if (inicio.current !== null && !saliendo) setDx(e.clientX - inicio.current) }
  const soltar = () => {
    if (inicio.current === null) return
    inicio.current = null
    setArrastrando(false)
    if (Math.abs(dx) > UMBRAL) resolver(dx > 0 ? 1 : -1)
    else setDx(0)
  }

  // Teclado: ← pasar · → me gusta (equivalente a los botones ✕ y ✓)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable) return
      if (e.key === 'ArrowLeft') resolverRef.current(-1)
      if (e.key === 'ArrowRight') resolverRef.current(1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const limpiar = () => {
    updateMe({ alcance: 'global', excluidas: [] })
    void reiniciarDescubrir()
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
  const estilo = { transform: `translateX(${x}px) rotate(${x / 18}deg)`, opacity: saliendo ? 0 : 1 - Math.min(Math.abs(dx), 300) / 700, transition: arrastrando ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease-out' }
  const km = distanciaKm(me.ciudad, actual.ciudad)

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-4">
      {privado && <p className="flex items-center gap-2 rounded-xl bg-brand/15 px-3 py-2 text-sm font-semibold text-ink"><Lock size={16} aria-hidden /> Modo privado +18: solo ves contenido reservado.</p>}
      <div className="relative cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} style={estilo}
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
      {me.esTherian && <Btn variante="secundario" className="self-center" onClick={() => setMiTarjeta(true)}><IdCard size={17} aria-hidden /> Así se ve mi tarjeta</Btn>}
      {miTarjeta && <MiTarjeta onClose={() => setMiTarjeta(false)} />}
      <p className="text-center text-sm text-ink-muted">Quedan {visibles.length} tarjeta{visibles.length === 1 ? '' : 's'} · deslizá, usá ← → o tocá los botones</p>
      <div className="flex justify-center gap-6">
        <button onClick={() => resolver(-1)} aria-label="Descartar" className="surface-glass grid size-16 place-items-center rounded-full text-danger transition hover:scale-105 active:scale-90"><X size={30} strokeWidth={3} /></button>
        <button onClick={() => resolver(1)} aria-label="Aceptar y hacer match" className="btn-cta-gradient grid size-16 place-items-center rounded-full shadow-[0_12px_24px_-10px_color-mix(in_srgb,var(--cta-a)_80%,transparent)] transition hover:scale-105 active:scale-90"><Check size={30} strokeWidth={3} /></button>
      </div>
    </div>
  )
}

/** Vista de la tarjeta propia (la del therian activo): refleja al instante los cambios del editor, fotos incluidas. */
function MiTarjeta({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const i = Math.max(0, me.therians.findIndex((x) => x.id === me.activoId))
  const t = me.therians[i]
  return (
    <Modal titulo="Así se ve mi tarjeta" onClose={onClose} ancho="max-w-xs">
      {t ? (
        <TarjetaTherian titulo={`${t.nombre}, ${t.edad}`} subtitulo={`${t.especies.join(' + ')} · ${t.alcance === 'zona' ? t.ciudad : 'Global'}`}
          chips={t.gustos.split(/,| y /).map((g) => g.trim()).filter(Boolean).slice(0, 3)} especies={t.especies} color={COLORES[i % COLORES.length]} foto={t.fotoUrl} />
      ) : <p className="text-ink-muted">Todavía no tenés un therian activo. Creá uno en Perfil → Mi Tarjeta Descubrir.</p>}
    </Modal>
  )
}
