import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, LogOut, MoreVertical, Moon, PawPrint, Sun, UserRound } from 'lucide-react'
import { Aviso, Btn, Interruptor, Modal } from '../ui'
import { comunidad, useMe, useStore } from '../store'
import { Notificaciones } from './Notificaciones'

export const TEXTO_PATITA = 'Si sos fetichista y no querés que se enteren de tus actos, cliqueá aquí'

const ROLES = [
  { id: 'u-ther', label: 'Therian (+18)' },
  { id: 'u-no', label: 'No-Therian (+18)' },
  { id: 'u-menor', label: 'Therian menor de 18' },
  { id: 'u-admin', label: 'Administrador' },
]

export function useAlternarPatita() {
  const me = useMe()
  const [error, setError] = useState('')
  const alternar = () => {
    const r = comunidad.activarPatita(me, !me.patita)
    setError(r.ok ? '' : r.motivo)
    return r
  }
  return { error, alternar, limpiar: () => setError('') }
}

/** Interruptor Patita del header (REQ-11): bloqueado para menores de 18. */
export function PatitaSwitch() {
  const me = useMe()
  const { error, alternar, limpiar } = useAlternarPatita()
  const activo = me.patita && me.edad >= 18
  return (
    <>
      <button onClick={alternar} aria-pressed={activo} aria-label="Modo Patita +18"
        className={`grid size-11 place-items-center rounded-full border transition ${activo ? 'border-brand bg-brand text-on-brand' : 'border-edge/20 bg-surface text-ink hover:bg-surface-field'}`}>
        <PawPrint size={20} aria-hidden />
      </button>
      {error && (
        <Modal titulo="Modo Patita" onClose={limpiar}>
          <Aviso>{error}</Aviso>
          <Btn className="mt-4 w-full" onClick={limpiar}>Entendido</Btn>
        </Modal>
      )}
    </>
  )
}

export function BotonTema() {
  const { db, alternarOscuro } = useStore()
  return (
    <button onClick={alternarOscuro} aria-label={db.oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      className="grid size-11 place-items-center rounded-full border border-edge/20 bg-surface text-ink hover:bg-surface-field">
      {db.oscuro ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  )
}

/** Menú de cuenta `⋮`. */
export function MenuCuenta({ irPerfil }: { irPerfil: () => void }) {
  const me = useMe()
  const { db, logout, loginId, alternarOscuro } = useStore()
  const { error, alternar } = useAlternarPatita()
  const [abierto, setAbierto] = useState(false)
  const [rol, setRol] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const menor = me.edad < 18

  useEffect(() => {
    if (!abierto) return
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [abierto])

  const item = 'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm font-semibold text-ink hover:bg-surface-field'

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAbierto(!abierto)} aria-label="Menú de cuenta" aria-haspopup="menu" aria-expanded={abierto}
        className="grid size-11 place-items-center rounded-full border border-edge/20 bg-surface text-ink hover:bg-surface-field"><MoreVertical size={20} /></button>
      {abierto && (
        <div role="menu" className="surface-popover absolute right-0 top-12 z-40 w-72 overflow-hidden">
          <div className="border-b border-edge/10 px-4 py-3"><p className="font-bold text-ink">{me.nombre}</p><p className="text-xs text-ink-muted">{me.rol === 'admin' ? 'Administrador' : me.esTherian ? 'Therian' : 'No-Therian'} · {me.edad} años</p></div>
          <button role="menuitem" className={item} onClick={() => { setAbierto(false); irPerfil() }}><UserRound size={18} aria-hidden /> Mi perfil</button>
          <button role="menuitem" className={item} onClick={alternarOscuro}>{db.oscuro ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />} Tema {db.oscuro ? 'claro' : 'oscuro'}</button>
          <div className="border-y border-edge/10 bg-brand/5 p-3">
            <div className="flex items-start gap-3">
              <PawPrint size={20} className="mt-1 shrink-0 text-brand" aria-hidden />
              <p className="flex-1 text-sm font-semibold text-ink">{TEXTO_PATITA}</p>
              <Interruptor label="Modo Patita +18" activo={me.patita && !menor} disabled={menor} onChange={alternar} />
            </div>
            {(menor || error) && <p className="mt-2 text-xs font-semibold text-danger">Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.</p>}
          </div>
          <button role="menuitem" className={item} onClick={() => { setAbierto(false); setRol(true) }}><ArrowLeftRight size={18} aria-hidden /> Cambiar rol de prueba</button>
          <button role="menuitem" className={`${item} !text-danger`} onClick={() => { setAbierto(false); logout() }}><LogOut size={18} aria-hidden /> Cerrar sesión</button>
        </div>
      )}
      {rol && (
        <Modal titulo="Cambiar rol de prueba" onClose={() => setRol(false)}>
          <div className="grid gap-2">
            {ROLES.map((r) => <Btn key={r.id} variante={me.id === r.id ? 'primario' : 'secundario'} onClick={() => { loginId(r.id); setRol(false) }}>{r.label}</Btn>)}
          </div>
        </Modal>
      )}
    </div>
  )
}

export function ControlesHeader({ irPerfil }: { irPerfil: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Notificaciones />
      <span className="hidden md:block"><BotonTema /></span>
      <PatitaSwitch />
      <MenuCuenta irPerfil={irPerfil} />
    </div>
  )
}
