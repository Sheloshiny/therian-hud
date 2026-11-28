import { useState } from 'react'
import { Check, Lock, MapPin, MessageCircle, Shirt, Heart, X } from 'lucide-react'
import { Avatar, Btn, Chip, Fobico, Vacio } from '../ui'
import { PERFILES, distanciaKm, type Perfil, type Sala } from '../data'
import { uid, useMe, useStore } from '../store'

export function Explorar({ irAlChat }: { irAlChat: (salaId: string) => void }) {
  const { db, setDb, updateMe } = useStore()
  const me = useMe()
  const [match, setMatch] = useState<{ perfil: Perfil; salaId: string } | null>(null)

  const vistos = db.vistos[me.id] ?? []
  const privado = me.patita && me.edad >= 18

  const visibles = (() => {
    return PERFILES.filter((p) => {
      if (vistos.includes(p.id)) return false
      if (p.privado !== privado) return false // modo Patita aísla el contenido privado
      if (p.especies.some((e) => me.excluidas.includes(e))) return false
      if (me.alcance === 'zona' && distanciaKm(me.ciudad, p.ciudad) > me.km) return false
      return true
    }).sort((a, b) => Number(b.especies.some((e) => me.gustanEspecies.includes(e))) - Number(a.especies.some((e) => me.gustanEspecies.includes(e))))
  })()

  const actual = visibles[0]

  const marcarVisto = (id: string) => setDb((d) => ({ ...d, vistos: { ...d.vistos, [me.id]: [...(d.vistos[me.id] ?? []), id] } }))

  const aceptar = (p: Perfil) => {
    const salaId = `${me.id}-m-${p.id}`
    const nueva: Sala = {
      id: salaId, owner: me.id, tipo: '1a1', nombre: p.nombre,
      sub: `Match · ${p.esTherian ? p.especies.join(' + ') : 'No-Therian'}`,
      mensajes: [{ id: uid(), autor: p.nombre, texto: '¡Hicimos match! Contame un poco de vos.' }],
    }
    setDb((d) => ({
      ...d,
      vistos: { ...d.vistos, [me.id]: [...(d.vistos[me.id] ?? []), p.id] },
      salas: d.salas.some((s) => s.id === salaId) ? d.salas : [...d.salas, nueva],
    }))
    setMatch({ perfil: p, salaId })
  }

  const limpiar = () => {
    updateMe({ alcance: 'global', excluidas: [] })
    setDb((d) => ({ ...d, vistos: { ...d.vistos, [me.id]: [] } }))
  }

  if (match)
    return (
      <div className="flex flex-col items-center gap-3 p-6 text-center">
        <div className="w-full rounded-2xl border-2 border-black bg-lima p-6 shadow-nb-lg">
          <Heart size={40} className="mx-auto fill-accent text-accent" aria-hidden />
          <p className="mt-2 text-2xl font-black">¡Hicieron match!</p>
          <p className="mb-4 font-medium">Vos y {match.perfil.nombre} se gustaron.</p>
          <Avatar especies={match.perfil.especies} color={match.perfil.color} size={88} />
          <div className="mt-4 grid gap-2">
            <Btn onClick={() => irAlChat(match.salaId)}><MessageCircle size={18} aria-hidden /> Ir al chat</Btn>
            <Btn variante="secundario" onClick={() => setMatch(null)}>Seguir explorando</Btn>
          </div>
        </div>
      </div>
    )

  if (!actual)
    return (
      <Vacio
        titulo="No hay tarjetas con tus filtros actuales"
        texto={privado ? 'Modo Patita activo: solo ves perfiles privados +18.' : 'Probá ampliando la zona o quitando especies excluidas.'}
        accion={<Btn onClick={limpiar}>Limpiar filtros</Btn>}
      />
    )

  return (
    <div className="flex flex-col gap-3 p-4">
      {privado && (
        <p className="flex items-center gap-2 rounded-lg border-2 border-black bg-black px-3 py-2 text-sm font-bold text-white">
          <Lock size={16} aria-hidden /> Modo privado +18: solo ves contenido reservado.
        </p>
      )}
      <article className="overflow-hidden rounded-2xl border-2 border-black bg-white shadow-nb-lg" aria-label={`Tarjeta de ${actual.nombre}`}>
        <div className="flex items-center justify-center py-5" style={{ background: actual.color }}>
          <Avatar especies={actual.especies} color="#fff" size={120} />
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-black">{actual.nombre}, {actual.edad}</h2>
            {actual.esTherian ? <Chip tono="accent">Therian</Chip> : <Chip tono="negro">No-Therian</Chip>}
            {actual.privado && <Chip tono="negro"><Lock size={12} aria-hidden /> +18</Chip>}
            {actual.fobico && <Fobico />}
          </div>
          {actual.esTherian && (
            <div className="flex flex-wrap gap-2">
              {actual.especies.map((e) => <Chip key={e} color={actual.color}>{e}</Chip>)}
            </div>
          )}
          <p className="flex items-start gap-2"><Shirt size={18} className="mt-0.5 shrink-0" aria-hidden /><span><b>Vestuario:</b> {actual.vestuario}</span></p>
          <p className="flex items-start gap-2"><Heart size={18} className="mt-0.5 shrink-0" aria-hidden /><span><b>Le gusta:</b> {actual.gustos}</span></p>
          <p className="flex items-center gap-2 text-sm text-soft"><MapPin size={16} aria-hidden />{actual.ciudad} · a {distanciaKm(me.ciudad, actual.ciudad)} km</p>
        </div>
      </article>
      <p className="text-center text-sm font-medium text-soft">Quedan {visibles.length} tarjeta{visibles.length === 1 ? '' : 's'}</p>
      <div className="grid grid-cols-2 gap-4">
        <Btn variante="secundario" className="min-h-16 text-lg" aria-label="Descartar" onClick={() => marcarVisto(actual.id)}><X size={30} strokeWidth={3} /></Btn>
        <Btn className="min-h-16 text-lg" aria-label="Aceptar y conectar" onClick={() => aceptar(actual)}><Check size={30} strokeWidth={3} /></Btn>
      </div>
    </div>
  )
}
