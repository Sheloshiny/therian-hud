import { useState, type FormEvent } from 'react'
import { CheckCircle2, Shield, UserRound } from 'lucide-react'
import type { CategoriaReporte } from '../data'
import { validarCambioClave } from '../domain/profiles/credenciales'
import { Aviso, Btn, Chip, Modal, inputCls } from '../ui'
import { useMe, useStore } from '../store'
import { BotonCTA } from './BotonCTA'
import { CampoFlotante } from './CampoFlotante'

/** Cambio de contraseña: clave actual, nueva y confirmación; actualiza la cuenta activa. */
export function CambioClave({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { cambiarClave, modoRemoto } = useStore()
  const [error, setError] = useState('')
  const [v, setV] = useState({ actual: '', nueva: '', confirmar: '' })
  const [intento, setIntento] = useState(0)
  const [hecho, setHecho] = useState(false)
  const e = validarCambioClave(modoRemoto ? v.actual : me.pass, v.actual, v.nueva, v.confirmar)
  const set = (k: keyof typeof v) => (x: string) => setV({ ...v, [k]: x })
  const enviar = async (ev: FormEvent) => {
    ev.preventDefault()
    setIntento((i) => i + 1)
    setError('')
    if (e.actual || e.nueva || e.confirmar) return
    const r = await cambiarClave(v.actual, v.nueva)
    if (r.ok) setHecho(true)
    else setError(r.motivo)
  }
  return (
    <Modal titulo="Cambio de contraseña" onClose={onClose} ancho="max-w-sm">
      {hecho ? (
        <div className="space-y-2 py-2 text-center">
          <CheckCircle2 size={40} className="mx-auto text-success" aria-hidden />
          <p className="text-base font-bold text-ink">¡Listo! Cambiaste tu contraseña.</p>
          <p className="pb-2 text-sm text-ink-muted">La próxima vez que entres, usá la clave nueva.</p>
          <Btn className="w-full" onClick={onClose}>Cerrar</Btn>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate className="[&_.campo-flot>input]:min-h-12 [&_.campo-flot>input]:pt-5 [&_.campo-flot>input]:pb-1">
          <p className="mb-3 text-sm text-ink-muted">Ingresá tu clave actual y elegí una nueva.</p>
          <div className="[&>div]:mb-2.5">
            <CampoFlotante label="Clave actual" tipo="password" valor={v.actual} onChange={set('actual')} autoComplete="current-password" error={e.actual} valido={!e.actual} forzar={intento > 0} sacudir={intento} />
            <CampoFlotante label="Clave nueva" tipo="password" valor={v.nueva} onChange={set('nueva')} autoComplete="new-password" error={e.nueva} valido={!e.nueva} forzar={intento > 0} sacudir={intento} />
            <CampoFlotante label="Confirmar clave nueva" tipo="password" valor={v.confirmar} onChange={set('confirmar')} autoComplete="new-password" error={e.confirmar} valido={!e.confirmar} forzar={intento > 0} sacudir={intento} />
          </div>
          {error && <Aviso>{error}</Aviso>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Btn variante="secundario" type="button" onClick={onClose}>Cancelar</Btn>
            <BotonCTA type="submit">Guardar</BotonCTA>
          </div>
        </form>
      )}
    </Modal>
  )
}

/** Selector rápido para alternar entre las cuentas registradas y de demostración sin perder datos. */
export function CambioCuenta({ onClose }: { onClose: () => void }) {
  const me = useMe()
  const { db, loginId, modoRemoto } = useStore()
  if (modoRemoto) {
    return (
      <Modal titulo="Cambio de cuenta" onClose={onClose}>
        <p className="text-ink-soft">Estás usando <b>{me.email}</b> con Supabase. Para entrar con otra cuenta, cerrá sesión y volvé a ingresar.</p>
        <Btn className="mt-4 w-full" onClick={onClose}>Entendido</Btn>
      </Modal>
    )
  }
  return (
    <Modal titulo="Cambio de cuenta" onClose={onClose}>
      <p className="mb-3 text-sm text-ink-muted">Tus datos quedan guardados en cada cuenta. Elegí con cuál seguir.</p>
      <ul className="grid gap-2" aria-label="Cuentas disponibles">
        {db.users.map((u) => {
          const actual = u.id === me.id
          return (
            <li key={u.id}>
              <button type="button" disabled={actual} aria-current={actual} onClick={() => { void loginId(u.id); onClose() }}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${actual ? 'border-brand bg-brand/10' : 'border-edge/15 bg-surface-field/60 hover:bg-surface-field'}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/15 font-bold text-brand" aria-hidden>{u.nombre.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 font-bold text-ink">{u.nombre}{u.rol === 'admin' && <Shield size={14} className="text-warn" aria-label="Administrador" />}</span>
                  <span className="block truncate text-xs text-ink-muted">{u.email} · {u.rol === 'admin' ? 'Administrador' : u.esTherian ? 'Therian' : 'No-Therian'} · {u.edad} años</span>
                </span>
                {actual ? <Chip tono="marca"><UserRound size={11} aria-hidden /> Actual</Chip> : null}
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}

const CATEGORIAS: { id: CategoriaReporte; label: string }[] = [
  { id: 'bug-visual', label: 'Bug visual' },
  { id: 'abuso', label: 'Abuso / seguridad' },
  { id: 'error-tecnico', label: 'Error técnico' },
  { id: 'sugerencia', label: 'Sugerencia' },
]

/** Reporte de problemas: se guarda de forma persistente y avisa al Administrador. */
export function ReportarProblema({ onClose }: { onClose: () => void }) {
  const { reportarProblema } = useStore()
  const [cat, setCat] = useState<CategoriaReporte>('bug-visual')
  const [detalle, setDetalle] = useState('')
  const [error, setError] = useState('')
  const [hecho, setHecho] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    const r = await reportarProblema(cat, detalle)
    if (r.ok) setHecho(true)
    else setError(r.motivo)
  }
  return (
    <Modal titulo="Reportar un problema" onClose={onClose}>
      {hecho ? (
        <div className="space-y-3 text-center">
          <CheckCircle2 size={44} className="mx-auto text-success" aria-hidden />
          <p className="text-lg font-bold text-ink">¡Gracias por avisarnos!</p>
          <p className="text-sm text-ink-muted">Guardamos tu reporte y le avisamos al equipo de administración.</p>
          <Btn className="w-full" onClick={onClose}>Cerrar</Btn>
        </div>
      ) : (
        <form onSubmit={enviar}>
          <p className="mb-1 text-sm font-semibold text-ink">Categoría</p>
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Categoría del reporte">
            {CATEGORIAS.map((c) => <Chip key={c.id} activo={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</Chip>)}
          </div>
          <label className="mb-1 block text-sm font-semibold text-ink" htmlFor="reporte-detalle">Detalle</label>
          <textarea id="reporte-detalle" className={`${inputCls} min-h-28 py-2`} value={detalle} maxLength={600} onChange={(e) => { setDetalle(e.target.value); setError('') }} placeholder="Contanos qué pasó y dónde" />
          <p className="mb-3 mt-1 text-xs text-ink-muted">{detalle.length}/600</p>
          {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
          <BotonCTA type="submit">Enviar reporte</BotonCTA>
        </form>
      )}
    </Modal>
  )
}
