import { useState, type FormEvent } from 'react'
import { LogOut } from 'lucide-react'
import { evaluarNacimiento } from '../domain/profiles/edad'
import { useStore } from '../store'
import { Aviso, Btn } from '../ui'
import { BotonCTA } from './BotonCTA'
import { BrandLogo } from './BrandLogo'
import { CampoFlotante } from './CampoFlotante'

const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/**
 * Pantalla obligatoria tras un acceso social: Google no informa la fecha de nacimiento ni si sos therian, y la edad
 * decide qué se puede usar (Modo Patita +18). Se completa una sola vez; la fecha no se puede cambiar después.
 */
export function CompletarCuenta() {
  const { me, completarCuenta, logout } = useStore()
  const [nacimiento, setNacimiento] = useState('')
  const [esTherian, setEsTherian] = useState<boolean | null>(null)
  const [intento, setIntento] = useState(0)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const nac = evaluarNacimiento(nacimiento)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setIntento((i) => i + 1)
    if (!nac.valida || esTherian === null) return
    setError('')
    setCargando(true)
    const r = await completarCuenta(nacimiento, esTherian)
    setCargando(false)
    if (r) setError(r)
  }

  return (
    <main className="grid min-h-[100dvh] place-items-center p-4">
      <form onSubmit={enviar} noValidate className="surface-glass w-full max-w-sm space-y-4 p-6">
        <div className="flex justify-center"><BrandLogo tamano="sm" /></div>
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-ink">¡Hola{me ? `, ${me.nombre}` : ''}! Falta un paso</h1>
          <p className="mt-1 text-sm text-ink-muted">Necesitamos dos datos para armar tu perfil.</p>
        </div>
        <CampoFlotante label="Fecha de nacimiento" tipo="date" valor={nacimiento} onChange={setNacimiento} max={hoy()} autoComplete="bday"
          error={intento > 0 && !nac.valida ? nac.mensaje : ''} valido={nac.valida} forzar={intento > 0} sacudir={intento}
          ayuda={nac.valida ? nac.mensaje : 'Mínimo 13 años. No se puede cambiar después.'} />
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-ink">¿Sos therian?</legend>
          <div className="grid grid-cols-2 gap-2">
            <Btn type="button" variante={esTherian === true ? 'primario' : 'secundario'} aria-pressed={esTherian === true} onClick={() => setEsTherian(true)}>Sí</Btn>
            <Btn type="button" variante={esTherian === false ? 'primario' : 'secundario'} aria-pressed={esTherian === false} onClick={() => setEsTherian(false)}>No</Btn>
          </div>
          {intento > 0 && esTherian === null && <p className="campo-msg" role="alert">Elegí una opción.</p>}
        </fieldset>
        {error && <Aviso>{error}</Aviso>}
        <BotonCTA type="submit" cargando={cargando} textoCargando="Guardando...">Continuar</BotonCTA>
        <Btn type="button" variante="secundario" className="w-full" onClick={logout}><LogOut size={16} aria-hidden /> Cerrar sesión</Btn>
      </form>
    </main>
  )
}
