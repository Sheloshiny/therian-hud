import { useState, type FormEvent } from 'react'
import { Ban, BookOpenCheck, PawPrint, PencilLine, Plus, ShieldCheck, X } from 'lucide-react'
import { Aviso, Avatar, Btn, Campo, Chip, Fobico, Interruptor, SelectorAlcance, SelectorEspecies, inputCls } from '../ui'
import { COLORES, type Therian } from '../data'
import { ErrorPerfil, PerfilTherianBuilder } from '../domain/profiles/PerfilTherianBuilder'
import { comunidad, useMe, useStore } from '../store'
import { TEXTO_PATITA, useAlternarPatita } from '../components/Cabecera'
import { TarjetaTherian } from '../components/TarjetaTherian'
import { Modal } from '../ui'

type Sub = 'sobre-mi' | 'therians' | 'preferencias' | 'admin'

export function Perfil() {
  const me = useMe()
  const [sub, setSub] = useState<Sub>('sobre-mi')
  const subs: { id: Sub; label: string }[] = [
    { id: 'sobre-mi', label: 'Sobre mí' },
    { id: 'therians', label: 'Mis Therians' },
    { id: 'preferencias', label: 'Preferencias' },
    ...(me.rol === 'admin' ? [{ id: 'admin' as const, label: 'Admin' }] : []),
  ]
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="surface-card flex flex-wrap items-center gap-3 p-4">
        <Avatar especies={me.therians.find((t) => t.id === me.activoId)?.especies ?? []} color={COLORES[0]} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-ink">{me.nombre}, {me.edad}{me.fobico && <Fobico />}</h1>
          <div className="mt-1 flex flex-wrap gap-2">
            <Chip tono={me.esTherian ? 'marca' : 'neutro'}>{me.esTherian ? 'Therian' : 'No-Therian'}</Chip>
            {me.rol === 'admin' && <Chip tono="aviso"><ShieldCheck size={12} aria-hidden /> Administrador</Chip>}
            <Chip>{me.alcance === 'zona' ? `Zona · ${me.ciudad} · ${me.km} km` : 'Global'}</Chip>
          </div>
        </div>
      </header>
      <div className="surface-card flex gap-1 overflow-x-auto p-1.5" role="tablist" aria-label="Secciones del perfil">
        {subs.map((s) => (
          <button key={s.id} role="tab" aria-selected={sub === s.id} onClick={() => setSub(s.id)}
            className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold ${sub === s.id ? 'bg-brand/15 text-brand' : 'text-ink-muted hover:bg-surface-field'}`}>{s.label}</button>
        ))}
      </div>
      {sub === 'sobre-mi' && <SobreMi />}
      {sub === 'therians' && <MisTherians />}
      {sub === 'preferencias' && <Preferencias />}
      {sub === 'admin' && me.rol === 'admin' && <Admin />}
    </div>
  )
}

function SobreMi() {
  const me = useMe()
  const { db, updateMe, alternarOscuro } = useStore()
  const { error, alternar } = useAlternarPatita()
  const menor = me.edad < 18
  return (
    <div className="space-y-4">
      <section className="surface-card p-4">
        <h2 className="mb-2 font-bold text-ink">Rasgos de tu cuenta</h2>
        <Campo label="Vestuario"><input className={inputCls} value={me.vestuario} onChange={(e) => updateMe({ vestuario: e.target.value })} /></Campo>
        <Campo label="Qué te gusta"><input className={inputCls} value={me.gustos} onChange={(e) => updateMe({ gustos: e.target.value })} /></Campo>
        <p className="text-xs text-ink-muted">Las especies, la edad y el vestuario de cada therian se editan en «Mis Therians».</p>
      </section>
      <section className="surface-card p-4">
        <div className="flex items-start gap-3">
          <PawPrint size={22} className="mt-1 shrink-0 text-brand" aria-hidden />
          <p className="flex-1 text-sm font-semibold text-ink">{TEXTO_PATITA}</p>
          <Interruptor label="Modo Patita +18" activo={me.patita && !menor} disabled={menor} onChange={alternar} />
        </div>
        {(menor || error) && <div className="mt-3"><Aviso>Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.</Aviso></div>}
        {!menor && <p className="mt-2 text-xs text-ink-muted">Al activarlo cambia el tema y se aísla el contenido privado del resto.</p>}
      </section>
      <section className="surface-card flex items-center justify-between gap-3 p-4">
        <div><h2 className="font-bold text-ink">Tema oscuro</h2><p className="text-sm text-ink-muted">Disponible para todas las edades.</p></div>
        <Interruptor label="Tema oscuro" activo={db.oscuro} onChange={alternarOscuro} />
      </section>
    </div>
  )
}

function MisTherians() {
  const me = useMe()
  const { updateMe } = useStore()
  const [edit, setEdit] = useState<Therian | 'nuevo' | null>(null)

  const aplicar = (u: ReturnType<PerfilTherianBuilder['build']>) =>
    updateMe({ therians: u.therians, activoId: u.activoId, alcance: u.alcance, ciudad: u.ciudad, km: u.km })

  const guardar = (t: Therian) => {
    const b = PerfilTherianBuilder.desde(me).guardarTherian(t)
    aplicar(((me.activoId ?? t.id) === t.id ? b.activar(t.id) : b).build())
    setEdit(null)
  }

  if (!me.esTherian)
    return <p className="surface-card p-4 font-semibold text-ink">Los perfiles therian son solo para cuentas que se identifican como therian.</p>

  return (
    <div className="space-y-3">
      <ul className="grid gap-3 md:grid-cols-2">
        {me.therians.map((t, i) => {
          const activo = t.id === me.activoId
          return (
            <li key={t.id} className={`surface-card p-4 ${activo ? 'ring-2 ring-brand' : ''}`}>
              <div className="flex gap-3">
                <Avatar especies={t.especies} color={COLORES[i % COLORES.length]} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold text-ink">{t.nombre}, {t.edad}{me.fobico && <Fobico />}</p>
                  <div className="my-1 flex flex-wrap gap-1">{t.especies.map((e) => <Chip key={e}>{e}</Chip>)}</div>
                  <p className="text-sm text-ink-soft"><b>Vestuario:</b> {t.vestuario || '—'}</p>
                  <p className="text-sm text-ink-soft"><b>Le gusta:</b> {t.gustos || '—'}</p>
                  <p className="text-xs text-ink-muted">{t.alcance === 'zona' ? `Por zona · ${t.ciudad} · ${t.km} km` : 'Global'}</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Btn variante={activo ? 'suave' : 'primario'} disabled={activo} onClick={() => aplicar(PerfilTherianBuilder.desde(me).activar(t.id).build())}>{activo ? 'Perfil activo' : 'Usar este'}</Btn>
                <Btn variante="secundario" onClick={() => setEdit(t)}><PencilLine size={16} aria-hidden /> Editar</Btn>
              </div>
            </li>
          )
        })}
      </ul>
      <Btn className="w-full" onClick={() => setEdit('nuevo')}><Plus size={18} aria-hidden /> Crear otro therian</Btn>
      {edit && <EditarTherian inicial={edit === 'nuevo' ? null : edit} onSave={guardar} onClose={() => setEdit(null)} />}
    </div>
  )
}

function EditarTherian({ inicial, onSave, onClose }: { inicial: Therian | null; onSave: (t: Therian) => void; onClose: () => void }) {
  const me = useMe()
  const [t, setT] = useState<Therian>(inicial ?? PerfilTherianBuilder.therian({ nombre: '', edad: me.edad, especies: [], vestuario: '', gustos: '', alcance: 'global', ciudad: me.ciudad, km: 100 }))
  const [error, setError] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    try {
      onSave({ ...t, nombre: t.nombre.trim() })
    } catch (err) {
      setError(err instanceof ErrorPerfil ? err.message : 'No se pudo guardar.')
    }
  }
  const indice = Math.max(0, me.therians.findIndex((x) => x.id === t.id))
  return (
    <Modal titulo={inicial ? 'Editar therian' : 'Nuevo therian'} onClose={onClose} ancho="max-w-3xl">
      <form onSubmit={enviar} className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <div>
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <Campo label="Nombre"><input className={inputCls} value={t.nombre} onChange={(e) => setT({ ...t, nombre: e.target.value })} /></Campo>
            <Campo label="Edad"><input className={inputCls} inputMode="numeric" value={t.edad || ''} onChange={(e) => setT({ ...t, edad: Number(e.target.value.replace(/\D/g, '')) })} /></Campo>
          </div>
          <p className="mb-1 text-sm font-semibold text-ink">Especies (varias a la vez)</p>
          <div className="mb-3"><SelectorEspecies valor={t.especies} onChange={(especies) => setT({ ...t, especies })} /></div>
          <Campo label="Vestuario"><input className={inputCls} value={t.vestuario} onChange={(e) => setT({ ...t, vestuario: e.target.value })} /></Campo>
          <Campo label="Qué le gusta"><input className={inputCls} value={t.gustos} onChange={(e) => setT({ ...t, gustos: e.target.value })} /></Campo>
          <p className="mb-1 text-sm font-semibold text-ink">Publicar</p>
          <SelectorAlcance alcance={t.alcance} ciudad={t.ciudad} km={t.km} onChange={(p) => setT({ ...t, ...p })} />
          {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
          <Btn type="submit" className="mt-4 w-full">Guardar</Btn>
        </div>
        <div>
          <p className="mb-2 text-center text-sm font-semibold text-ink-muted">Vista previa en vivo</p>
          <TarjetaTherian titulo={`${t.nombre || 'Tu therian'}, ${t.edad || '—'}`} subtitulo={`${t.especies.join(' + ') || 'Elegí especies'} · ${t.alcance === 'zona' ? t.ciudad : 'Global'}`}
            chips={t.gustos.split(/,| y /).map((g) => g.trim()).filter(Boolean).slice(0, 3)} especies={t.especies} color={COLORES[indice % COLORES.length]} />
        </div>
      </form>
    </Modal>
  )
}

function Preferencias() {
  const me = useMe()
  const { updateMe } = useStore()
  const alcance = (p: { alcance: 'zona' | 'global'; ciudad: string; km: number }) => {
    const u = PerfilTherianBuilder.desde(me).alcance(p).build()
    updateMe({ ...p, therians: u.therians.map((t) => (t.id === me.activoId ? { ...t, ...p } : t)) })
  }
  const prefs = (gustan: string[]) => updateMe({ gustanEspecies: PerfilTherianBuilder.desde(me).preferencias(gustan).build().gustanEspecies, excluidas: me.excluidas.filter((e) => !gustan.includes(e)) })
  const excl = (ex: string[]) => updateMe({ excluidas: ex, gustanEspecies: me.gustanEspecies.filter((e) => !ex.includes(e)) })
  return (
    <div className="space-y-4">
      <section className="surface-card p-4">
        <h2 className="mb-1 font-bold text-ink">Alcance de publicación y búsqueda</h2>
        <p className="mb-3 text-sm text-ink-muted">Define dónde se publica tu perfil activo y qué tarjetas ves en Descubrir. Se aplica al instante.</p>
        <SelectorAlcance alcance={me.alcance} ciudad={me.ciudad} km={me.km} onChange={alcance} />
      </section>
      <section className="surface-card p-4">
        <h2 className="mb-2 font-bold text-ink">Me gustan</h2>
        <SelectorEspecies valor={me.gustanEspecies} excluir={me.excluidas} onChange={prefs} />
        <h2 className="mb-1 mt-4 font-bold text-ink">Excluyo (no quiero ver)</h2>
        <p className="mb-2 text-sm text-ink-muted">Ej: soy perro y no quiero ver aves. Desaparecen de Descubrir al instante.</p>
        <SelectorEspecies valor={me.excluidas} excluir={me.gustanEspecies} onChange={excl} />
      </section>
    </div>
  )
}

function Admin() {
  const me = useMe()
  const { db } = useStore()
  const [nueva, setNueva] = useState('')
  const [error, setError] = useState('')
  const marcados = db.users.filter((u) => u.fobico)

  const guardar = (palabras: string[]) => {
    const r = comunidad.actualizarDiccionario(me, palabras)
    setError(r.ok ? '' : r.motivo)
  }
  const agregar = (e: FormEvent) => {
    e.preventDefault()
    if (!nueva.trim()) return
    guardar([...db.palabrasProhibidas, nueva])
    setNueva('')
  }

  return (
    <div className="space-y-4">
      <section className="surface-card p-4">
        <h2 className="mb-2 flex items-center gap-2 font-bold text-ink"><Ban size={18} aria-hidden /> Cartel Therianfóbico</h2>
        {marcados.length === 0 ? (
          <Aviso tono="exito">No hay usuarios con el cartel Therianfóbico.</Aviso>
        ) : (
          <ul className="grid gap-2">
            {marcados.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-field p-3">
                <span className="flex items-center gap-2 font-bold text-ink">{u.nombre} <Fobico /></span>
                <Btn variante="peligro" onClick={() => comunidad.quitarEtiquetaTherianfobico(me, u.id)}>Quitar etiqueta Therianfóbico</Btn>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="surface-card p-4">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-ink"><BookOpenCheck size={18} aria-hidden /> Diccionario de palabras prohibidas</h2>
        <p className="mb-3 text-sm text-ink-muted">Se guarda en este dispositivo y aplica al chat y a los comentarios de Perdidos.</p>
        <form onSubmit={agregar} className="mb-3 flex gap-2">
          <input className={inputCls} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Palabra o frase a prohibir" aria-label="Nueva palabra prohibida" />
          <Btn type="submit" aria-label="Agregar palabra"><Plus size={18} aria-hidden /></Btn>
        </form>
        {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
        <ul className="flex flex-wrap gap-2">
          {db.palabrasProhibidas.map((p) => (
            <li key={p} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-edge/15 bg-surface-field pl-3 text-sm text-ink-soft">
              {p}
              <button onClick={() => guardar(db.palabrasProhibidas.filter((x) => x !== p))} aria-label={`Quitar «${p}»`} className="grid size-9 place-items-center rounded-full text-ink-muted hover:text-danger"><X size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
      </section>
      <section className="surface-card p-4">
        <h2 className="mb-2 font-bold text-ink">Auditoría reciente</h2>
        {db.auditoria.length === 0 ? <p className="text-sm text-ink-muted">Sin bloqueos registrados.</p> : (
          <ul className="space-y-1 text-sm text-ink-soft">{db.auditoria.slice(0, 8).map((a) => <li key={a.id}><b>{a.autor}</b> · {a.contexto} · «{a.extracto}»</li>)}</ul>
        )}
      </section>
    </div>
  )
}
