import { useState, type FormEvent, type ReactNode } from 'react'
import { Ban, BookOpenCheck, Camera, IdCard, LifeBuoy, Music, PawPrint, Pencil, Plus, Shirt, ShieldCheck, SlidersHorizontal, Users, X, MapPin } from 'lucide-react'
import { Aviso, Avatar, Btn, Campo, Chip, Fobico, Modal, SelectorAlcance, SelectorEspecies, inputCls } from '../ui'
import { COLORES, type Therian } from '../data'
import { esPatitaActiva } from '../domain/profiles/modoPatita'
import { ErrorPerfil, PerfilTherianBuilder } from '../domain/profiles/PerfilTherianBuilder'
import { useMe, useStore } from '../store'
import { SubidaImagen } from '../components/SubidaImagen'
import { TarjetaTherian } from '../components/TarjetaTherian'
import { Tiempo } from '../components/Tiempo'

const PRONOMBRES = ['ella', 'él', 'elle', 'ella/elle', 'él/elle', 'cualquiera']
const MAX_BIO = 240
const ETIQUETA_REPORTE = { 'bug-visual': 'Bug visual', abuso: 'Abuso / seguridad', 'error-tecnico': 'Error técnico', sugerencia: 'Sugerencia' } as const

const aHandle = (nombre: string) =>
  `@${nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'therian'}`

function Seccion({ icono, titulo, children, className = '' }: { icono: ReactNode; titulo: string; children: ReactNode; className?: string }) {
  return (
    <section className={`surface-card p-4 md:p-5 ${className}`}>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-ink-soft"><span className="text-brand">{icono}</span>{titulo}</h2>
      {children}
    </section>
  )
}

export function Perfil() {
  const me = useMe()
  const { updateMe } = useStore()
  const [editarPerfil, setEditarPerfil] = useState(false)
  const [tarjeta, setTarjeta] = useState<string | null>(null) // id del therian, 'nuevo' o null (cerrado)
  const activo = me.therians.find((t) => t.id === me.activoId)

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="surface-glass overflow-hidden">
        <div className={`${me.portadaUrl ? '' : `cover-${me.portada ?? 0}`} relative h-32 bg-cover bg-center md:h-44`} style={me.portadaUrl ? { backgroundImage: `url(${me.portadaUrl})` } : undefined}>
          <button onClick={() => setEditarPerfil(true)} aria-label="Cambiar portada"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/45 text-white transition hover:bg-black/60"><Camera size={19} aria-hidden /></button>
        </div>
        <div className="px-4 pb-5 md:px-6">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div className="relative">
              <span className="block rounded-full bg-surface p-1 ring-1 ring-edge/15"><Avatar especies={activo?.especies ?? []} color={COLORES[me.avatarColor ?? 0]} size={88} src={me.avatarUrl} /></span>
              <button onClick={() => setEditarPerfil(true)} aria-label="Cambiar foto de perfil"
                className="absolute -bottom-1 -right-1 grid size-11 place-items-center rounded-full border border-edge/20 bg-surface text-ink shadow-sm hover:bg-surface-field"><Pencil size={16} aria-hidden /></button>
            </div>
            <div className="flex flex-wrap gap-2">
              {me.esTherian && <Btn onClick={() => setTarjeta(me.activoId ?? 'nuevo')}><IdCard size={18} aria-hidden /> Mi Tarjeta Descubrir</Btn>}
              <Btn variante="secundario" onClick={() => setEditarPerfil(true)}><Pencil size={16} aria-hidden /> Editar perfil</Btn>
            </div>
          </div>

          <h1 className="mt-3 flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight text-ink">
            {me.nombre}
            {me.fobico && <Fobico />}
          </h1>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {activo ? activo.especies.map((e) => <Chip key={e} tono="marca"><PawPrint size={11} aria-hidden /> {e}</Chip>) : <Chip>{me.esTherian ? 'Therian' : 'No-Therian'}</Chip>}
            {me.rol === 'admin' && <Chip tono="aviso"><ShieldCheck size={12} aria-hidden /> Administrador</Chip>}
          </div>
          <p className="mt-2 text-sm text-ink-muted">{aHandle(me.nombre)}{me.pronombre ? ` · ${me.pronombre}` : ''} · {me.edad} años</p>
          <p className={`mt-2 max-w-[65ch] ${me.bio ? 'text-ink-soft' : 'italic text-ink-muted'}`}>{me.bio || 'Todavía no escribiste tu descripción. Tocá «Editar perfil».'}</p>
        </div>
      </header>

      <MisTherians onEditar={setTarjeta} />

      <div className="grid gap-4 md:grid-cols-2">
        <Seccion icono={<Music size={16} aria-hidden />} titulo="Gustos y música">
          <ListaChips valor={me.gustos} onChange={(gustos) => updateMe({ gustos })} placeholder="Ej: caminatas, mate, música" etiqueta="Agregar gusto" />
        </Seccion>
        <Seccion icono={<Shirt size={16} aria-hidden />} titulo="Vestuario y gear">
          <ListaChips valor={me.vestuario} onChange={(vestuario) => updateMe({ vestuario })} placeholder="Ej: cola de peluche, orejas" etiqueta="Agregar pieza" />
        </Seccion>
      </div>

      <InformacionVisible />
      <Preferencias />
      {me.rol === 'admin' && <Admin />}

      {editarPerfil && <EditarPerfil onClose={() => setEditarPerfil(false)} />}
      {tarjeta && <EditorTarjeta inicial={tarjeta} onClose={() => setTarjeta(null)} />}
    </div>
  )
}

/** Lista editable de ítems guardada como texto separado por comas (campos gustos / vestuario de la cuenta). */
function ListaChips({ valor, onChange, placeholder, etiqueta }: { valor: string; onChange: (v: string) => void; placeholder: string; etiqueta: string }) {
  const [nuevo, setNuevo] = useState('')
  const items = valor.split(',').map((x) => x.trim()).filter(Boolean)
  const agregar = (e: FormEvent) => {
    e.preventDefault()
    const t = nuevo.trim()
    if (!t || items.some((i) => i.toLowerCase() === t.toLowerCase())) return setNuevo('')
    onChange([...items, t].join(', '))
    setNuevo('')
  }
  return (
    <div>
      <form onSubmit={agregar} className="flex gap-2">
        <input className={inputCls} value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder={placeholder} aria-label={etiqueta} maxLength={40} />
        <Btn type="submit" variante="secundario" aria-label={etiqueta} className="px-3"><Plus size={18} aria-hidden /></Btn>
      </form>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">Todavía no agregaste nada.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {items.map((i) => (
            <li key={i} className="inline-flex min-h-11 items-center gap-0.5 rounded-full border border-brand/30 bg-brand/12 pl-3 text-sm font-semibold text-brand">
              {i}
              <button onClick={() => onChange(items.filter((x) => x !== i).join(', '))} aria-label={`Quitar «${i}»`} className="grid size-11 place-items-center rounded-full hover:text-danger"><X size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="rounded-xl border border-edge/15 bg-surface-field/80 px-3 py-2.5">
      <p className="text-xs font-semibold text-brand">{label}</p>
      <p className="mt-0.5 font-semibold text-ink">{valor}</p>
    </div>
  )
}

function InformacionVisible() {
  const me = useMe()
  const activo = me.therians.find((t) => t.id === me.activoId)
  const privado = esPatitaActiva(me)
  return (
    <Seccion icono={<MapPin size={16} aria-hidden />} titulo="Información visible">
      <div className="grid grid-cols-2 gap-3">
        <Dato label="Especies" valor={activo ? activo.especies.join(' + ') : 'Sin especie'} />
        <Dato label="Intención / Alcance" valor={me.alcance === 'zona' ? `Por zona · ${me.km} km` : 'Global'} />
        <Dato label="Ubicación" valor={me.ciudad} />
        <Dato label="Visibilidad" valor={privado ? 'Privada +18 (Modo Patita)' : 'Pública'} />
      </div>
    </Seccion>
  )
}

// ───────────── Therians de la cuenta (REQ-08) ─────────────
function MisTherians({ onEditar }: { onEditar: (id: string) => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  const activar = (id: string) => {
    const u = PerfilTherianBuilder.desde(me).activar(id).build()
    updateMe({ therians: u.therians, activoId: u.activoId, alcance: u.alcance, ciudad: u.ciudad, km: u.km })
  }

  return (
    <Seccion icono={<Users size={16} aria-hidden />} titulo="Mis therians">
      {!me.esTherian ? (
        <p className="text-ink-soft">Los perfiles therian son solo para cuentas que se identifican como therian. Tu chat 1 a 1 y las alertas de perdidos siguen disponibles.</p>
      ) : (
        <>
          <ul className="grid gap-2" aria-label="Therians de la cuenta">
            {me.therians.map((t, i) => {
              const activo = t.id === me.activoId
              return (
                <li key={t.id} className={`flex flex-wrap items-center gap-3 rounded-2xl border p-3 ${activo ? 'border-brand bg-brand/10' : 'border-edge/15 bg-surface-field/60'}`}>
                  <Avatar especies={t.especies} color={COLORES[i % COLORES.length]} size={48} src={t.fotoUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-ink">{t.nombre}, {t.edad}</p>
                    <div className="mt-1 flex flex-wrap gap-1">{t.especies.map((e) => <Chip key={e}>{e}</Chip>)}</div>
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                    <Btn variante={activo ? 'suave' : 'secundario'} disabled={activo} aria-pressed={activo} onClick={() => activar(t.id)}>{activo ? 'Activo' : 'Usar este'}</Btn>
                    <Btn variante="secundario" onClick={() => onEditar(t.id)} aria-label={`Editar la tarjeta de ${t.nombre}`}><Pencil size={16} aria-hidden /> Editar</Btn>
                  </div>
                </li>
              )
            })}
          </ul>
          <Btn variante="contorno" className="mt-3 w-full" onClick={() => onEditar('nuevo')}><Plus size={18} aria-hidden /> Crear otro therian</Btn>
        </>
      )}
    </Seccion>
  )
}

// ───────────── Editar perfil (portada, foto, pronombre, descripción) ─────────────
function EditarPerfil({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  const [pronombre, setPronombre] = useState(me.pronombre ?? '')
  const [bio, setBio] = useState(me.bio ?? '')
  const [portada, setPortada] = useState(me.portada ?? 0)
  const [color, setColor] = useState(me.avatarColor ?? 0)
  const [avatarUrl, setAvatarUrl] = useState(me.avatarUrl)
  const [portadaUrl, setPortadaUrl] = useState(me.portadaUrl)
  const activo = me.therians.find((t) => t.id === me.activoId)

  const guardar = (e: FormEvent) => {
    e.preventDefault()
    updateMe({ pronombre, bio: bio.trim(), portada, avatarColor: color, avatarUrl, portadaUrl })
    onClose()
  }

  return (
    <Modal titulo="Editar perfil" onClose={onClose}>
      <form onSubmit={guardar}>
        <Campo label="Alias"><input className={`${inputCls} opacity-70`} value={me.nombre} readOnly aria-describedby="alias-nota" /></Campo>
        <p id="alias-nota" className="-mt-2 mb-3 text-xs text-ink-muted">El alias se fija al registrarte para no perder tus encuentros ni tus chats.</p>
        <p className="mb-1 text-sm font-semibold text-ink">Pronombre</p>
        <div className="mb-3 flex flex-wrap gap-2">
          {PRONOMBRES.map((p) => <Chip key={p} activo={pronombre === p} onClick={() => setPronombre(pronombre === p ? '' : p)}>{p}</Chip>)}
        </div>
        <Campo label="Descripción">
          <textarea className={`${inputCls} min-h-24 py-2`} value={bio} maxLength={MAX_BIO} onChange={(e) => setBio(e.target.value)} placeholder="Contá algo para romper el hielo" />
        </Campo>
        <p className="-mt-2 mb-3 text-xs text-ink-muted">{bio.length}/{MAX_BIO}</p>
        <div className="mb-4"><SubidaImagen kind="avatar" etiqueta="Foto de perfil" valor={avatarUrl} onChange={setAvatarUrl} /></div>
        <div className="mb-4"><SubidaImagen kind="cover" etiqueta="Banner / portada" valor={portadaUrl} onChange={setPortadaUrl} /></div>
        <p className="mb-1 text-sm font-semibold text-ink">Portada de color (si no subís imagen)</p>
        <div className="mb-3 grid grid-cols-4 gap-2" role="group" aria-label="Portada">
          {[0, 1, 2, 3].map((n) => (
            <button key={n} type="button" onClick={() => setPortada(n)} aria-pressed={portada === n} aria-label={`Portada ${n + 1}`}
              className={`cover-${n} h-12 rounded-xl ring-offset-2 ring-offset-surface-elev transition ${portada === n ? 'ring-2 ring-brand' : 'ring-1 ring-edge/15'}`} />
          ))}
        </div>
        <p className="mb-1 text-sm font-semibold text-ink">Color del avatar (si no subís foto)</p>
        <div className="mb-4 flex flex-wrap items-center gap-3" role="group" aria-label="Color del avatar">
          <Avatar especies={activo?.especies ?? []} color={COLORES[color]} size={56} src={avatarUrl} />
          <div className="flex flex-wrap gap-1">
            {COLORES.map((c, n) => (
              <button key={c} type="button" onClick={() => setColor(n)} aria-pressed={color === n} aria-label={`Color ${n + 1}`} className="grid size-11 place-items-center rounded-full">
                <span className={`size-8 rounded-full ring-offset-2 ring-offset-surface-elev ${color === n ? 'ring-2 ring-brand' : 'ring-1 ring-edge/20'}`} style={{ backgroundColor: c }} />
              </button>
            ))}
          </div>
        </div>
        <Btn type="submit" className="w-full">Guardar cambios</Btn>
      </form>
    </Modal>
  )
}

// ───────────── Mi Tarjeta Descubrir: editor con vista previa en vivo ─────────────
function EditorTarjeta({ inicial, onClose }: { inicial: string; onClose: () => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  const [sel, setSel] = useState(inicial)

  const guardar = (t: Therian) => {
    const b = PerfilTherianBuilder.desde(me).guardarTherian(t)
    const u = ((me.activoId ?? t.id) === t.id ? b.activar(t.id) : b).build()
    updateMe({ therians: u.therians, activoId: u.activoId, alcance: u.alcance, ciudad: u.ciudad, km: u.km })
    onClose()
  }

  return (
    <Modal titulo="Mi Tarjeta Descubrir" onClose={onClose} ancho="max-w-3xl">
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Therian a editar">
        {me.therians.map((t) => <Chip key={t.id} activo={sel === t.id} onClick={() => setSel(t.id)}>{t.nombre}</Chip>)}
        <Chip activo={sel === 'nuevo'} onClick={() => setSel('nuevo')}><Plus size={14} aria-hidden /> Nuevo</Chip>
      </div>
      <FormTarjeta key={sel} inicial={me.therians.find((t) => t.id === sel) ?? null} onSave={guardar} />
    </Modal>
  )
}

function FormTarjeta({ inicial, onSave }: { inicial: Therian | null; onSave: (t: Therian) => void }) {
  const me = useMe()
  const [t, setT] = useState<Therian>(inicial ?? PerfilTherianBuilder.therian({ nombre: '', edad: me.edad, especies: [], vestuario: '', gustos: '', alcance: 'global', ciudad: me.ciudad, km: 100 }))
  const [error, setError] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    try {
      onSave(PerfilTherianBuilder.desde({ ...me, therians: [] }).guardarTherian({ ...t, nombre: t.nombre.trim() }).build().therians[0])
    } catch (err) {
      setError(err instanceof ErrorPerfil ? err.message : 'No se pudo guardar.')
    }
  }
  const indice = Math.max(0, me.therians.findIndex((x) => x.id === t.id))
  return (
    <form onSubmit={enviar} className="grid gap-5 md:grid-cols-[1fr_16rem]">
      <div>
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <Campo label="Nombre visible"><input className={inputCls} value={t.nombre} onChange={(e) => setT({ ...t, nombre: e.target.value })} /></Campo>
          <Campo label="Edad"><input className={inputCls} inputMode="numeric" value={t.edad || ''} onChange={(e) => setT({ ...t, edad: Number(e.target.value.replace(/\D/g, '')) })} /></Campo>
        </div>
        <p className="mb-1 text-sm font-semibold text-ink">Especies (varias a la vez)</p>
        <div className="mb-3"><SelectorEspecies valor={t.especies} onChange={(especies) => setT({ ...t, especies })} /></div>
        <div className="mb-3"><SubidaImagen kind="card" etiqueta="Foto de la tarjeta" valor={t.fotoUrl} onChange={(fotoUrl) => setT({ ...t, fotoUrl })} /></div>
        <Campo label="Vestuario"><input className={inputCls} value={t.vestuario} onChange={(e) => setT({ ...t, vestuario: e.target.value })} /></Campo>
        <Campo label="Qué le gusta"><input className={inputCls} value={t.gustos} onChange={(e) => setT({ ...t, gustos: e.target.value })} /></Campo>
        <p className="mb-1 text-sm font-semibold text-ink">Ubicación / alcance</p>
        <SelectorAlcance alcance={t.alcance} ciudad={t.ciudad} km={t.km} onChange={(p) => setT({ ...t, ...p })} />
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <Btn type="submit" className="mt-4 w-full">Guardar tarjeta</Btn>
      </div>
      <div>
        <p className="mb-2 text-center text-sm font-semibold text-ink-muted">Vista previa en vivo</p>
        <TarjetaTherian titulo={`${t.nombre || 'Tu therian'}, ${t.edad || '—'}`} subtitulo={`${t.especies.join(' + ') || 'Elegí especies'} · ${t.alcance === 'zona' ? t.ciudad : 'Global'}`}
          chips={t.gustos.split(/,| y /).map((g) => g.trim()).filter(Boolean).slice(0, 3)} especies={t.especies} color={COLORES[indice % COLORES.length]} foto={t.fotoUrl} />
      </div>
    </form>
  )
}

// ───────────── Preferencias (REQ-01 + REQ-10) ─────────────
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
    <Seccion icono={<SlidersHorizontal size={16} aria-hidden />} titulo="Preferencias de Descubrir">
      <h3 className="font-bold text-ink">Alcance de publicación y búsqueda</h3>
      <p className="mb-3 text-sm text-ink-muted">Define dónde se publica tu perfil activo y qué tarjetas ves. Se aplica al instante.</p>
      <SelectorAlcance alcance={me.alcance} ciudad={me.ciudad} km={me.km} onChange={alcance} />
      <h3 className="mb-2 mt-5 border-t border-edge/10 pt-4 font-bold text-ink">Me gustan</h3>
      <SelectorEspecies valor={me.gustanEspecies} excluir={me.excluidas} onChange={prefs} />
      <h3 className="mb-1 mt-5 font-bold text-ink">Excluyo (no quiero ver)</h3>
      <p className="mb-2 text-sm text-ink-muted">Ej: soy perro y no quiero ver aves. Desaparecen de Descubrir al instante.</p>
      <SelectorEspecies valor={me.excluidas} excluir={me.gustanEspecies} onChange={excl} />
    </Seccion>
  )
}

// ───────────── Administración: Therian-Fóbico y diccionario persistente ─────────────
function Admin() {
  const { db, fobicosRemotos, actualizarDiccionario, quitarEtiquetaTherianfobico } = useStore()
  const [nueva, setNueva] = useState('')
  const [error, setError] = useState('')
  const marcados = fobicosRemotos ?? db.users.filter((u) => u.fobico)
  const reportes = db.reportes

  const guardar = async (palabras: string[]) => {
    const r = await actualizarDiccionario(palabras)
    setError(r.ok ? '' : r.motivo)
  }
  const agregar = (e: FormEvent) => {
    e.preventDefault()
    if (!nueva.trim()) return
    guardar([...db.palabrasProhibidas, nueva])
    setNueva('')
  }

  return (
    <div id="panel-admin" className="scroll-mt-20 space-y-4">
      <Seccion icono={<LifeBuoy size={16} aria-hidden />} titulo="Reportes de usuarios">
        {reportes.length === 0 ? <p className="text-sm text-ink-muted">Todavía no hay reportes.</p> : (
          <ul className="grid gap-2">
            {reportes.slice(0, 10).map((r) => (
              <li key={r.id} className="rounded-xl bg-surface-field p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-bold text-ink">{r.autor} <Chip tono="marca">{ETIQUETA_REPORTE[r.categoria]}</Chip><Tiempo de={r} className="text-xs font-normal text-ink-muted" /></p>
                <p className="mt-1 text-ink-soft">{r.detalle}</p>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
      <Seccion icono={<Ban size={16} aria-hidden />} titulo="Cartel Therianfóbico">
        {marcados.length === 0 ? (
          <Aviso tono="exito">No hay usuarios con el cartel Therianfóbico.</Aviso>
        ) : (
          <ul className="grid gap-2">
            {marcados.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-field p-3">
                <span className="flex items-center gap-2 font-bold text-ink">{u.nombre} <Fobico /></span>
                <Btn variante="peligro" onClick={() => void quitarEtiquetaTherianfobico(u.id)}>Quitar etiqueta Therianfóbico</Btn>
              </li>
            ))}
          </ul>
        )}
      </Seccion>
      <Seccion icono={<BookOpenCheck size={16} aria-hidden />} titulo="Diccionario de palabras prohibidas">
        <p className="mb-3 text-sm text-ink-muted">Se guarda de forma persistente y aplica al chat y a los comentarios de Perdidos.</p>
        <form onSubmit={agregar} className="mb-3 flex gap-2">
          <input className={inputCls} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Palabra o frase a prohibir" aria-label="Nueva palabra prohibida" />
          <Btn type="submit" aria-label="Agregar palabra"><Plus size={18} aria-hidden /></Btn>
        </form>
        {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
        <ul className="flex flex-wrap gap-2">
          {db.palabrasProhibidas.map((p) => (
            <li key={p} className="inline-flex min-h-11 items-center gap-0.5 rounded-full border border-edge/15 bg-surface-field pl-3 text-sm text-ink-soft">
              {p}
              <button onClick={() => guardar(db.palabrasProhibidas.filter((x) => x !== p))} aria-label={`Quitar «${p}»`} className="grid size-11 place-items-center rounded-full text-ink-muted hover:text-danger"><X size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
      </Seccion>
      <Seccion icono={<ShieldCheck size={16} aria-hidden />} titulo="Auditoría reciente">
        {db.auditoria.length === 0 ? <p className="text-sm text-ink-muted">Sin bloqueos registrados.</p> : (
          <ul className="space-y-1 text-sm text-ink-soft">{db.auditoria.slice(0, 8).map((a) => <li key={a.id}><b>{a.autor}</b> · {a.contexto} · «{a.extracto}»</li>)}</ul>
        )}
      </Seccion>
    </div>
  )
}
