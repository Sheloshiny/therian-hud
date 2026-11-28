import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeftRight, Ban, Globe2, LogOut, MoreVertical, PawPrint, PencilLine, Plus, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'
import { Avatar, Btn, Campo, Chip, Fobico, Interruptor, Modal, SelectorAlcance, SelectorEspecies, inputCls } from '../ui'
import { COLORES, type Alcance, type Therian } from '../data'
import { uid, useMe, useStore } from '../store'

type Panel = 'mis' | 'alcance' | 'prefs' | 'rol' | 'moderacion' | null

const ROLES = [
  { id: 'u-ther', label: 'Therian (+18)' },
  { id: 'u-no', label: 'No-Therian (+18)' },
  { id: 'u-menor', label: 'Therian menor de 18' },
  { id: 'u-admin', label: 'Administrador' },
]

export function MenuTresPuntos() {
  const me = useMe()
  const { updateMe, logout } = useStore()
  const [abierto, setAbierto] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const ref = useRef<HTMLDivElement>(null)
  const menor = me.edad < 18

  useEffect(() => {
    if (!abierto) return
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [abierto])

  const ir = (p: Panel) => { setAbierto(false); setPanel(p) }
  const item = 'flex min-h-12 w-full items-center gap-3 px-4 text-left font-bold hover:bg-paper'

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAbierto(!abierto)} aria-label="Menú" aria-haspopup="menu" aria-expanded={abierto}
        className="grid size-12 place-items-center rounded-lg border-2 border-black bg-white shadow-nb"><MoreVertical size={22} /></button>
      {abierto && (
        <div role="menu" className="absolute right-0 top-14 z-40 w-72 overflow-hidden rounded-xl border-2 border-black bg-white shadow-nb-lg">
          <button role="menuitem" className={item} onClick={() => ir('mis')}><UserRound size={20} aria-hidden /> Mis Therians</button>
          <button role="menuitem" className={item} onClick={() => ir('alcance')}><Globe2 size={20} aria-hidden /> Alcance: {me.alcance === 'zona' ? `Zona (${me.ciudad})` : 'Global'}</button>
          <button role="menuitem" className={item} onClick={() => ir('prefs')}><SlidersHorizontal size={20} aria-hidden /> Preferencias de especies</button>
          <div className="border-y-2 border-black bg-paper/60 p-3">
            <div className="flex items-start gap-3">
              <PawPrint size={22} className="mt-1 shrink-0" aria-hidden />
              <p className="flex-1 text-sm font-bold">Si sos fetichista y no querés que se enteren de tus actos, cliqueá aquí</p>
              <Interruptor label="Modo Patita +18" activo={me.patita && !menor} disabled={menor} onChange={(v) => updateMe({ patita: v })} />
            </div>
            {menor && <p className="mt-2 rounded-md border-2 border-black bg-white p-2 text-xs font-bold">Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.</p>}
          </div>
          {me.rol === 'admin' && <button role="menuitem" className={item} onClick={() => ir('moderacion')}><ShieldCheck size={20} aria-hidden /> Moderación</button>}
          <button role="menuitem" className={item} onClick={() => ir('rol')}><ArrowLeftRight size={20} aria-hidden /> Cambiar rol de prueba</button>
          <button role="menuitem" className={`${item} text-peligro`} onClick={() => { setAbierto(false); logout() }}><LogOut size={20} aria-hidden /> Cerrar sesión</button>
        </div>
      )}
      {panel === 'mis' && <MisTherians onClose={() => setPanel(null)} />}
      {panel === 'alcance' && <AlcanceModal onClose={() => setPanel(null)} />}
      {panel === 'prefs' && <Preferencias onClose={() => setPanel(null)} />}
      {panel === 'rol' && <CambiarRol onClose={() => setPanel(null)} />}
      {panel === 'moderacion' && <Moderacion onClose={() => setPanel(null)} />}
    </div>
  )
}

function AlcanceModal({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  const cambiar = (p: { alcance: Alcance; ciudad: string; km: number }) =>
    updateMe({ ...p, therians: me.therians.map((t) => (t.id === me.activoId ? { ...t, ...p } : t)) })
  return (
    <Modal titulo="Alcance de publicación y búsqueda" onClose={onClose}>
      <p className="mb-3 text-sm text-soft">Define dónde se publica tu perfil activo y qué tarjetas ves en Explorar. Se aplica en tiempo real.</p>
      <SelectorAlcance alcance={me.alcance} ciudad={me.ciudad} km={me.km} onChange={cambiar} />
      <Btn className="mt-4 w-full" onClick={onClose}>Listo</Btn>
    </Modal>
  )
}

function Preferencias({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  return (
    <Modal titulo="Preferencias de especies" onClose={onClose}>
      <p className="mb-1 font-bold">Me gustan</p>
      <SelectorEspecies valor={me.gustanEspecies} excluir={me.excluidas} onChange={(v) => updateMe({ gustanEspecies: v })} />
      <p className="mb-1 mt-4 font-bold">Excluyo (no quiero ver)</p>
      <p className="mb-2 text-sm text-soft">Ej: soy perro y no quiero ver aves. Desaparecen de Explorar al instante.</p>
      <SelectorEspecies valor={me.excluidas} excluir={me.gustanEspecies} onChange={(v) => updateMe({ excluidas: v })} />
      <Btn className="mt-4 w-full" onClick={onClose}>Listo</Btn>
    </Modal>
  )
}

function CambiarRol({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { loginId } = useStore()
  return (
    <Modal titulo="Cambiar rol de prueba" onClose={onClose}>
      <div className="grid gap-2">
        {ROLES.map((r) => (
          <Btn key={r.id} variante={me.id === r.id ? 'primario' : 'secundario'} onClick={() => { loginId(r.id); onClose() }}>{r.label}</Btn>
        ))}
      </div>
    </Modal>
  )
}

function Moderacion({ onClose }: { onClose: () => void }) {
  const { db, setDb } = useStore()
  const marcados = db.users.filter((u) => u.fobico)
  return (
    <Modal titulo="Moderación" onClose={onClose}>
      {marcados.length === 0 ? (
        <p className="rounded-lg border-2 border-black bg-lima p-3 font-bold">No hay usuarios con el cartel Therianfóbico.</p>
      ) : (
        <ul className="grid gap-3">
          {marcados.map((u) => (
            <li key={u.id} className="rounded-xl border-2 border-black p-3">
              <p className="mb-2 flex flex-wrap items-center gap-2 font-black">{u.nombre} <Fobico /></p>
              <Btn variante="peligro" className="w-full" onClick={() => setDb((d) => ({ ...d, users: d.users.map((x) => (x.id === u.id ? { ...x, fobico: false } : x)) }))}>
                <Ban size={18} aria-hidden /> Quitar etiqueta Therianfóbico
              </Btn>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

function MisTherians({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { updateMe } = useStore()
  const [edit, setEdit] = useState<Therian | 'nuevo' | null>(null)

  const guardar = (t: Therian) => {
    const existe = me.therians.some((x) => x.id === t.id)
    const lista = existe ? me.therians.map((x) => (x.id === t.id ? t : x)) : [...me.therians, t]
    updateMe({ therians: lista, activoId: me.activoId ?? t.id, ...(t.id === (me.activoId ?? t.id) ? { alcance: t.alcance, ciudad: t.ciudad, km: t.km } : {}) })
    setEdit(null)
  }
  const activar = (t: Therian) => updateMe({ activoId: t.id, alcance: t.alcance, ciudad: t.ciudad, km: t.km })

  if (edit) return <EditarTherian inicial={edit === 'nuevo' ? null : edit} edadBase={me.edad} ciudad={me.ciudad} onSave={guardar} onClose={() => setEdit(null)} />

  return (
    <Modal titulo="Mis Therians" onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border-2 border-black bg-paper p-3">
        <span className="font-black">{me.nombre}, {me.edad}</span>
        <Chip tono={me.esTherian ? 'accent' : 'negro'}>{me.esTherian ? 'Therian' : 'No-Therian'}</Chip>
        {me.fobico && <Fobico />}
      </div>
      {!me.esTherian ? (
        <p className="rounded-lg border-2 border-black bg-white p-3 font-bold">Los perfiles therian son solo para cuentas que se identifican como therian.</p>
      ) : (
        <>
          <ul className="grid gap-3">
            {me.therians.map((t, i) => {
              const activo = t.id === me.activoId
              return (
                <li key={t.id} className={`rounded-xl border-2 border-black p-3 shadow-nb ${activo ? 'bg-lima' : 'bg-white'}`}>
                  <div className="flex gap-3">
                    <Avatar especies={t.especies} color={COLORES[i % COLORES.length]} size={56} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-black">{t.nombre}, {t.edad}{me.fobico && <Fobico />}</p>
                      <div className="my-1 flex flex-wrap gap-1">{t.especies.map((e) => <Chip key={e}>{e}</Chip>)}</div>
                      <p className="text-sm"><b>Vestuario:</b> {t.vestuario || '—'}</p>
                      <p className="text-sm"><b>Le gusta:</b> {t.gustos || '—'}</p>
                      <p className="text-xs text-soft">{t.alcance === 'zona' ? `Por zona · ${t.ciudad} · ${t.km} km` : 'Global'}</p>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Btn variante={activo ? 'oscuro' : 'primario'} disabled={activo} onClick={() => activar(t)}>{activo ? 'Perfil activo' : 'Usar este'}</Btn>
                    <Btn variante="secundario" onClick={() => setEdit(t)}><PencilLine size={16} aria-hidden /> Editar</Btn>
                  </div>
                </li>
              )
            })}
          </ul>
          <Btn className="mt-3 w-full" onClick={() => setEdit('nuevo')}><Plus size={18} aria-hidden /> Crear otro therian</Btn>
        </>
      )}
    </Modal>
  )
}

function EditarTherian({ inicial, edadBase, ciudad, onSave, onClose }: {
  inicial: Therian | null; edadBase: number; ciudad: string; onSave: (t: Therian) => void; onClose: () => void
}) {
  const [t, setT] = useState<Therian>(inicial ?? { id: `t-${uid()}`, nombre: '', edad: edadBase, especies: [], vestuario: '', gustos: '', alcance: 'global', ciudad, km: 100 })
  const [error, setError] = useState('')
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!t.nombre.trim()) return setError('Poné un nombre.')
    if (!Number.isInteger(t.edad) || t.edad < 13 || t.edad > 99) return setError('Edad inválida (13 a 99).')
    if (t.especies.length === 0) return setError('Elegí al menos una especie.')
    onSave({ ...t, nombre: t.nombre.trim() })
  }
  return (
    <Modal titulo={inicial ? 'Editar therian' : 'Nuevo therian'} onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <Campo label="Nombre"><input className={inputCls} value={t.nombre} onChange={(e) => setT({ ...t, nombre: e.target.value })} /></Campo>
          <Campo label="Edad"><input className={inputCls} inputMode="numeric" value={t.edad} onChange={(e) => setT({ ...t, edad: Number(e.target.value.replace(/\D/g, '')) })} /></Campo>
        </div>
        <p className="mb-1 text-sm font-bold">Especies (varias a la vez)</p>
        <div className="mb-3"><SelectorEspecies valor={t.especies} onChange={(especies) => setT({ ...t, especies })} /></div>
        <Campo label="Vestuario"><input className={inputCls} value={t.vestuario} onChange={(e) => setT({ ...t, vestuario: e.target.value })} /></Campo>
        <Campo label="Qué le gusta"><input className={inputCls} value={t.gustos} onChange={(e) => setT({ ...t, gustos: e.target.value })} /></Campo>
        <p className="mb-1 text-sm font-bold">Publicar</p>
        <SelectorAlcance alcance={t.alcance} ciudad={t.ciudad} km={t.km} onChange={(p) => setT({ ...t, ...p })} />
        {error && <p role="alert" className="mt-3 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
        <Btn type="submit" className="mt-4 w-full">Guardar</Btn>
      </form>
    </Modal>
  )
}
