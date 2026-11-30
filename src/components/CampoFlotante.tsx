import { useId, useState, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/** Tilde circular verde cuyo trazo se dibuja con CSS puro (stroke-dashoffset). */
function TildeOk() {
  return (
    <svg className="tilde-ok" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle className="tilde-aro" cx="12" cy="12" r="10" />
      <path className="tilde-trazo" d="M7.5 12.5l3 3L16.5 9" />
    </svg>
  )
}

export interface PropsCampo {
  label: string
  valor: string
  onChange: (v: string) => void
  tipo?: 'text' | 'email' | 'password' | 'date'
  autoComplete?: string
  /** Mensaje de error (se muestra tras salir del campo o al intentar enviar). */
  error?: string
  valido?: boolean
  /** Fuerza mostrar errores (el usuario intentó enviar). */
  forzar?: boolean
  /** Cambia en cada intento fallido para repetir el temblor. */
  sacudir?: number
  ayuda?: ReactNode
  max?: string
  inputMode?: 'numeric' | 'text' | 'email'
  maxLength?: number
  onFocusCampo?: () => void
  onBlurCampo?: () => void
}

/**
 * Campo con etiqueta flotante: sube y se achica al enfocar o tener texto.
 * Estados: default / focus (CSS) / error (borde rojo, pulso, temblor, mensaje) / success (borde verde + tilde).
 */
export function CampoFlotante({ label, valor, onChange, tipo = 'text', autoComplete, error, valido, forzar, sacudir = 0, ayuda, max, inputMode, maxLength, onFocusCampo, onBlurCampo }: PropsCampo) {
  const id = useId()
  const [ver, setVer] = useState(false)
  const [tocado, setTocado] = useState(false)
  const esClave = tipo === 'password'
  const mostrarError = !!error && (tocado || !!forzar)
  const ok = !!valido && !error && valor !== ''
  const lados = esClave ? 2 : ok ? 1 : 0

  return (
    <div className="mb-3.5">
      <div className="campo-flot !mb-0" data-estado={mostrarError ? 'error' : ok ? 'ok' : undefined} data-lado={lados || undefined}
        data-shake={mostrarError && sacudir ? (sacudir % 2 ? 'a' : 'b') : undefined}>
        <input id={id} type={esClave && ver ? 'text' : tipo} value={valor} placeholder=" " autoComplete={autoComplete} max={max} inputMode={inputMode} maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)} onFocus={onFocusCampo} onBlur={() => { setTocado(true); onBlurCampo?.() }}
          aria-invalid={mostrarError} aria-describedby={mostrarError ? `${id}-msg` : undefined} />
        <label htmlFor={id}>{label}</label>
        {ok && <TildeOk />}
        {esClave && (
          <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-ink-muted transition hover:text-ink">
            {ver ? <EyeOff size={19} aria-hidden /> : <Eye size={19} aria-hidden />}
          </button>
        )}
      </div>
      {mostrarError ? <p id={`${id}-msg`} className="campo-msg" role="alert">{error}</p> : ayuda ? <p className="campo-ayuda">{ayuda}</p> : null}
    </div>
  )
}
