import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, ChevronDown, KeyRound, LifeBuoy, LogOut, MoreVertical, Moon, PawPrint, ShieldCheck, Sun, UserRound } from 'lucide-react'
import { Aviso, Btn, Modal } from '../ui'
import { esPatitaActiva } from '../domain/profiles/modoPatita'
import { useMe, useStore } from '../store'
import { TEXTO_PATITA, useAlternarPatita } from '../patita'
import { CambioClave, CambioCuenta, ReportarProblema } from './ModalesCuenta'
import { Notificaciones } from './Notificaciones'

const CIRCULO = 'grid size-11 place-items-center rounded-full border border-edge/20 bg-surface/80 text-ink transition hover:bg-surface-field'

/** Único botón de Patita de la app (REQ-11): bloqueado para menores de 18. */
export function PatitaSwitch() {
  const me = useMe()
  const { error, alternar, limpiar } = useAlternarPatita()
  const activo = esPatitaActiva(me)
  return (
    <>
      <button onClick={alternar} aria-pressed={activo} aria-label="Modo Patita +18" title={TEXTO_PATITA}
        className={`patita-btn grid size-11 place-items-center rounded-full border transition ${activo ? 'border-brand bg-brand text-on-brand' : 'border-edge/20 bg-surface/80 text-ink hover:bg-surface-field'}`}>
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

/** Único botón de Modo Oscuro de la app (también se usa en la barra del login web). */
export function BotonTema() {
  const { db, alternarOscuro } = useStore()
  return (
    <button onClick={alternarOscuro} aria-label={db.oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} className={CIRCULO}>
      {db.oscuro ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  )
}

type Dialogo = 'clave' | 'cuenta' | 'reporte' | null

/** Menú de cuenta: capsula `Inicial + Nombre ⌄` en web, `⋮` en celular. */
export function MenuCuenta({ irPerfil, irAdmin }: { irPerfil: () => void; irAdmin: () => void }) {
  const me = useMe()
  const { logout } = useStore()
  const [abierto, setAbierto] = useState(false)
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', esc) }
  }, [abierto])

  const item = 'flex min-h-11 w-full items-center gap-3 px-4 text-left text-sm font-semibold text-ink transition-colors hover:bg-surface-field'
  const abrir = (d: Dialogo) => { setAbierto(false); setDialogo(d) }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAbierto(!abierto)} aria-label="Menú de cuenta" aria-haspopup="menu" aria-expanded={abierto}
        className={`${CIRCULO} md:flex md:w-auto md:gap-2 md:py-0 md:pl-1.5 md:pr-3`}>
        <MoreVertical size={20} aria-hidden className="md:hidden" />
        <span className="hidden size-8 place-items-center rounded-full bg-brand/20 text-sm font-bold text-brand md:grid" aria-hidden>{me.nombre.charAt(0).toUpperCase()}</span>
        <span className="hidden max-w-28 truncate text-sm font-semibold md:block">{me.nombre}</span>
        <ChevronDown size={16} aria-hidden className={`hidden transition-transform duration-200 md:block ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <div role="menu" className="menu-dark anim-pop absolute right-0 top-12 z-40 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden">
          <div className="border-b border-edge/10 px-4 py-3"><p className="font-bold text-ink">{me.nombre}</p><p className="text-xs text-ink-muted">{me.rol === 'admin' ? 'Administrador' : me.esTherian ? 'Therian' : 'No-Therian'} · {me.edad} años</p></div>
          <button role="menuitem" className={item} onClick={() => { setAbierto(false); irPerfil() }}><UserRound size={18} aria-hidden /> Mi perfil</button>
          <button role="menuitem" className={item} onClick={() => abrir('clave')}><KeyRound size={18} aria-hidden /> Cambio de contraseña</button>
          <button role="menuitem" className={item} onClick={() => abrir('cuenta')}><ArrowLeftRight size={18} aria-hidden /> Cambio de cuenta</button>
          <button role="menuitem" className={item} onClick={() => abrir('reporte')}><LifeBuoy size={18} aria-hidden /> Reportar un problema</button>
          {me.rol === 'admin' && <button role="menuitem" className={item} onClick={() => { setAbierto(false); irAdmin() }}><ShieldCheck size={18} aria-hidden /> Panel Admin</button>}
          <button role="menuitem" className={`${item} border-t border-edge/10 !text-danger`} onClick={() => { setAbierto(false); logout() }}><LogOut size={18} aria-hidden /> Cerrar sesión</button>
        </div>
      )}
      {dialogo === 'clave' && <CambioClave onClose={() => setDialogo(null)} />}
      {dialogo === 'cuenta' && <CambioCuenta onClose={() => setDialogo(null)} />}
      {dialogo === 'reporte' && <ReportarProblema onClose={() => setDialogo(null)} />}
    </div>
  )
}

export function ControlesHeader({ irPerfil, irAdmin }: { irPerfil: () => void; irAdmin: () => void }) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <Notificaciones />
      <BotonTema />
      <PatitaSwitch />
      <MenuCuenta irPerfil={irPerfil} irAdmin={irAdmin} />
    </div>
  )
}
