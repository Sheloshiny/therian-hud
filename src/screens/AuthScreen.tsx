import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, Compass, PawPrint, Shield, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { Aviso, Btn, Modal, Segmentado, SelectorAlcance, SelectorEspecies, inputCls, Campo } from '../ui'
import { CIUDADES, ESPECIES, type Alcance } from '../data'
import { PROVEEDORES, type ProveedorOAuth } from '../domain/adapters/OAuthProviderAdapter'
import { calcularEdad, evaluarNacimiento } from '../domain/profiles/edad'
import { ErrorPerfil, PerfilTherianBuilder } from '../domain/profiles/PerfilTherianBuilder'
import { DEMO_EMAILS, DEMO_IDS, oauth, useStore, type DemoKind } from '../store'
import { BotonCTA } from '../components/BotonCTA'
import { BrandLogo } from '../components/BrandLogo'
import { BotonTema } from '../components/Cabecera'
import { CampoFlotante } from '../components/CampoFlotante'
import { LogoProveedor } from '../components/IconosSociales'

const DEMOS: { k: DemoKind; label: string }[] = [
  { k: 'therian', label: 'Therian (+18)' },
  { k: 'no-therian', label: 'No-Therian (+18)' },
  { k: 'menor', label: 'Therian menor de 18' },
  { k: 'admin', label: 'Administrador' },
]

const esperar = (ms: number) => new Promise<void>((res) => window.setTimeout(res, ms))

const PILARES = [
  { t: 'Respeto primero', d: 'Un filtro de lenguaje cuida el chat y las publicaciones. Quien insulta recibe el cartel público «Therianfóbico».', Icono: ShieldCheck },
  { t: 'Encuentros con la manada', d: 'Virtuales y presenciales, con mapa, confirmación de asistencia y salas de chat para organizarse.', Icono: Users },
  { t: 'Nadie se pierde solo', d: 'Alertas de therians perdidos con recompensa, avistamientos y contacto directo con quien publicó.', Icono: Compass },
]

const PREGUNTAS = [
  { p: '¿Tengo que ser therian para usar Therian Hub?', r: 'No. Podés chatear 1 a 1, ayudar con alertas de perdidos y conocer gente. Los encuentros y las salas de manada son solo para therians.' },
  { p: '¿Qué es el modo Patita?', r: 'Un modo privado solo para mayores de 18, con su propio tema visual y contenido aislado del resto. Se activa con el botón de la patita arriba a la derecha.' },
  { p: '¿Cómo se calcula mi edad?', r: 'Desde tu fecha de nacimiento. Hace falta tener 13 años o más, y el modo Patita +18 se habilita solo si ya cumpliste 18.' },
  { p: '¿Cómo pruebo la app rápido?', r: 'Usá los accesos de demostración debajo del formulario de ingreso, o entrá con luna@therianhub.app y la clave 1234.' },
]

type Modo = 'login' | 'registro'
type EstadoForm = 'default' | 'focus' | 'error' | 'success' | 'loading'
const MODOS: { id: Modo; label: string }[] = [
  { id: 'login', label: 'Iniciar sesión' },
  { id: 'registro', label: 'Registro' },
]

const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const hoyLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Baja suavemente a una sección compensando la barra fija de 64 px. */
function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'smooth' })
}

export function AuthScreen() {
  const { cargandoSesion, errorRemoto, modoRemoto } = useStore()
  const [modo, setModo] = useState<Modo>('login')
  const [precarga, setPrecarga] = useState<{ email: string; n: number } | null>(null)
  const irAcceso = (m: Modo) => { setModo(m); scrollToSection('acceso') }
  const enlace = 'group relative inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-semibold text-ink-soft transition-colors hover:text-brand focus-visible:text-brand'

  if (cargandoSesion) {
    return <div className="grid min-h-[100dvh] place-items-center p-6"><p className="font-semibold text-ink-soft" role="status">Conectando con Supabase…</p></div>
  }

  return (
    <div className="min-h-[100dvh]">
      {/* Barra cristalina: solo web (md+) y fuera de la PWA instalada */}
      <header className="auth-nav surface-glass fixed inset-x-0 top-0 z-50 h-16 !rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Volver arriba" className="grid min-h-11 shrink-0 place-items-center rounded-full"><BrandLogo /></button>
          <nav aria-label="Secciones de la portada" className="flex shrink-0 items-center gap-2">
            {['pilares', 'preguntas'].map((id) => (
              <button key={id} type="button" onClick={() => scrollToSection(id)} className={enlace}>
                {id === 'pilares' ? 'Pilares' : 'Preguntas'}
                <span className="absolute inset-x-3 bottom-1.5 h-0.5 w-0 rounded-full bg-brand transition-all duration-300 group-hover:inset-x-3 group-hover:w-[calc(100%-1.5rem)] group-focus-visible:w-[calc(100%-1.5rem)]" aria-hidden />
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <BotonTema />
            <button type="button" onClick={() => irAcceso('login')} className="min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-ink-soft transition hover:bg-surface-field hover:text-brand lg:px-4">Iniciar sesión</button>
            <Btn pildora className="btn-cta-gradient shrink-0 whitespace-nowrap px-4 lg:px-5" onClick={() => irAcceso('registro')}>Sumate a la manada</Btn>
          </div>
        </div>
      </header>

      {/* Portada Hero: solo web */}
      <section className="auth-web px-4 pb-6 pt-24" aria-labelledby="hero-titulo">
        <div className="surface-glass glass-specular glass-halo mx-auto max-w-4xl !rounded-3xl p-10 text-center lg:p-14">
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-edge/15 bg-surface px-4 text-sm font-medium text-ink-soft"><Sparkles size={16} className="text-brand" aria-hidden /> Comunidad para therians y furries</span>
          <h1 id="hero-titulo" className="font-brand mt-6 text-balance text-5xl font-extrabold leading-[1.05] tracking-tight text-ink lg:text-6xl">
            Tu fursona brilla<br />
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg, var(--brand), var(--brand-2))' }}>en tu manada.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-ink-soft">La comunidad social más inclusiva para therians y furries. Hacé amistades, encontrá tu manada, descubrí encuentros y expresate sin juicios.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Btn pildora className="btn-cta-gradient !min-h-12 px-6 text-base" onClick={() => irAcceso('registro')}>Sumate a la manada <ArrowRight size={18} aria-hidden /></Btn>
            <Btn pildora variante="secundario" className="!min-h-12 px-6 text-base" onClick={() => irAcceso('login')}><PawPrint size={18} aria-hidden /> Probar con cuenta demo</Btn>
          </div>
          <div className="mt-10 grid grid-cols-3 gap-4 text-center">
            {[
              [String(ESPECIES.length), 'especies para elegir'],
              ['13+', 'modo estándar para todas las edades'],
              ['+18', 'modo Patita opcional y aislado'],
            ].map(([n, t]) => (
              <div key={n} className="surface-card px-3 py-5">
                <p className="font-brand text-3xl font-extrabold text-ink">{n}</p>
                <p className="mt-1 text-sm text-ink-soft">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Acceso: en celular y PWA es lo único que se ve, centrado en la pantalla */}
      <section id="acceso" className="grid min-h-[100dvh] scroll-mt-16 place-items-center overflow-x-clip px-4 py-8 md:min-h-0 md:py-14" aria-label="Ingreso y registro">
        <div className="flex w-full max-w-[27.5rem] flex-col items-center">
          <BrandLogo tamano="lg" className="auth-app-logo mb-5" />
          {modoRemoto && <p className="mb-3 text-center text-xs font-semibold text-ink-muted">Modo Supabase: las cuentas y alertas son reales</p>}
          {errorRemoto && <div className="mb-3 w-full"><Aviso>{errorRemoto}</Aviso></div>}
          {modo === 'login' ? <Login modo={modo} setModo={setModo} precarga={precarga} /> : <Registro modo={modo} setModo={setModo} />}
          <AccesosDemo alPrecargar={(email) => { setModo('login'); setPrecarga((p) => ({ email, n: (p?.n ?? 0) + 1 })) }} />
        </div>
      </section>

      <div className="auth-web">
        <section id="pilares" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16" aria-labelledby="pilares-titulo">
          <h2 id="pilares-titulo" className="font-brand text-center text-3xl font-extrabold tracking-tight text-ink">Pilares</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-ink-soft">Lo que cuidamos para que toda la manada se sienta cómoda.</p>
          <div className="mt-8 grid grid-cols-3 gap-5">
            {PILARES.map(({ t, d, Icono }) => (
              <article key={t} className="surface-card group relative overflow-hidden p-6 transition-transform duration-300 hover:-translate-y-1">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand/12 text-brand ring-1 ring-brand/20"><Icono size={22} aria-hidden /></span>
                <h3 className="font-brand mt-4 text-lg font-bold text-ink">{t}</h3>
                <p className="mt-1 text-sm text-ink-soft">{d}</p>
                <span className="absolute bottom-0 left-0 h-1 w-0 rounded-r-full bg-gradient-to-r from-brand to-brand-2 transition-all duration-300 group-hover:w-full" aria-hidden />
              </article>
            ))}
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-16 px-4 pb-20 pt-6" aria-labelledby="preguntas-titulo">
          <h2 id="preguntas-titulo" className="font-brand text-center text-3xl font-extrabold tracking-tight text-ink">Preguntas</h2>
          <Acordeon items={PREGUNTAS} />
          <p className="mt-10 text-center text-sm text-ink-muted">Therian Hub · versión de demostración, tus datos se guardan solo en este dispositivo.</p>
        </section>
      </div>
    </div>
  )
}

function Acordeon({ items }: { items: { p: string; r: string }[] }) {
  const [abierta, setAbierta] = useState<number | null>(0)
  return (
    <div className="mt-8 grid gap-3">
      {items.map((x, i) => {
        const on = abierta === i
        return (
          <div key={x.p} className="surface-card overflow-hidden">
            <h3>
              <button type="button" aria-expanded={on} aria-controls={`pregunta-${i}`} onClick={() => setAbierta(on ? null : i)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-5 text-left font-semibold text-ink">
                {x.p}
                <ChevronDown size={20} aria-hidden className={`shrink-0 text-brand transition-transform duration-200 ${on ? 'rotate-180' : ''}`} />
              </button>
            </h3>
            <div id={`pregunta-${i}`} role="region" className={`grid transition-[grid-template-rows] duration-200 ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden"><p className="px-5 pb-4 text-ink-soft">{x.r}</p></div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Tarjeta de acceso con halo ambiental reactivo (una sola capa liviana) y selector Iniciar sesión / Registro. */
function TarjetaAcceso({ estado, modo, setModo, children }: { estado: EstadoForm; modo: Modo; setModo: (m: Modo) => void; children: ReactNode }) {
  return (
    <div className="acceso-wrap w-full" data-estado={estado}>
      <span className="acceso-halo" aria-hidden />
      <div className="surface-glass glass-specular !rounded-[22px] p-5 md:p-8">
        <Segmentado opciones={MODOS} valor={modo} onChange={setModo} label="Ingresar o registrarse" className="mb-6" />
        {children}
      </div>
    </div>
  )
}

function estadoDe(p: { cargando: boolean; hayError: boolean; completo: boolean; enfoque: boolean }): EstadoForm {
  if (p.cargando) return 'loading'
  if (p.hayError) return 'error'
  if (p.completo) return 'success'
  return p.enfoque ? 'focus' : 'default'
}

/** Acceso social (Google, X, Facebook, Bluesky) detrás de OAuthProviderAdapter: por ahora flujo simulado. */
function AccesoSocial() {
  const { loginId, loginSocial, modoRemoto } = useStore()
  const [pendiente, setPendiente] = useState<string | null>(null)
  const [error, setError] = useState('')
  const entrar = (id: ProveedorOAuth, nombre: string) => {
    if (pendiente) return
    setPendiente(nombre)
    setError('')
    // Modo Supabase: redirección real al proveedor (la página se va). Modo local: flujo simulado con la cuenta demo.
    const flujo = modoRemoto ? loginSocial(id) : oauth.autenticar(id).then((i) => loginId(i.cuentaDemoId))
    void flujo.then((e) => { if (e) { setError(e); setPendiente(null) } else if (!modoRemoto) setPendiente(null) })
  }
  return (
    <div className="mt-5">
      <div className="mb-3 flex items-center gap-3 text-xs font-semibold text-ink-muted" role="separator" aria-label="o continuá con">
        <span className="h-px flex-1 bg-edge/15" /> o continuá con <span className="h-px flex-1 bg-edge/15" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        {PROVEEDORES.map((p) => (
          <button key={p.id} type="button" disabled={!!pendiente || (modoRemoto && p.id !== 'google')} onClick={() => entrar(p.id, p.nombre)} aria-label={`Continuar con ${p.nombre}`} title={modoRemoto && p.id !== 'google' ? `${p.nombre}: próximamente` : p.nombre}
            className="grid min-h-12 place-items-center rounded-2xl border border-edge/20 bg-surface/80 text-ink transition hover:-translate-y-0.5 hover:bg-surface-field active:scale-95 disabled:opacity-60">
            <LogoProveedor id={p.id} />
          </button>
        ))}
      </div>
      {modoRemoto && <p className="mt-2 text-center text-xs text-ink-muted">Por ahora el acceso social real es solo con Google; el resto se habilita pronto.</p>}
      {pendiente && <p className="mt-3 text-center text-sm font-semibold text-ink-soft" role="status">Conectando con {pendiente}…{!modoRemoto && ' (simulación de acceso, sin servidor)'}</p>}
      {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
    </div>
  )
}

function AccesosDemo({ alPrecargar }: { alPrecargar: (email: string) => void }) {
  const { loginId, modoRemoto } = useStore()
  const [error, setError] = useState('')
  // En modo Supabase los chips entran con cuentas reales usando VITE_DEMO_PASSWORD, que queda dentro del paquete público.
  // Sin esa variable (producción/Netlify) no hay clave que enviar: el chip carga el correo en el formulario y se escribe la clave.
  const sinClave = modoRemoto && !import.meta.env.VITE_DEMO_PASSWORD
  const pulsar = (k: DemoKind) => {
    setError('')
    if (sinClave) { alPrecargar(DEMO_EMAILS[k]); return }
    void loginId(DEMO_IDS[k]).then((e) => { if (e) setError(e) })
  }
  return (
    <div className="mt-5 w-full rounded-2xl border border-edge/10 bg-surface/50 px-3 py-3">
      <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-ink-muted"><Sparkles size={13} aria-hidden /> Accesos rápidos de prueba</p>
      {sinClave && <p className="mb-2 text-xs text-ink-muted">Tocá una cuenta: se carga su correo y solo escribís la clave de prueba.</p>}
      <div className="grid grid-cols-2 gap-2">
        {DEMOS.map((d) => (
          <button key={d.k} type="button" onClick={() => pulsar(d.k)}
            className="flex min-h-11 items-center justify-center gap-1 rounded-full border border-edge/20 bg-surface-field/80 px-2 text-xs font-semibold text-ink-soft transition hover:border-brand hover:text-brand">
            {d.k === 'admin' && <Shield size={13} aria-hidden />}{d.label}
          </button>
        ))}
      </div>
      {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
    </div>
  )
}

function Login({ modo, setModo, precarga }: { modo: Modo; setModo: (m: Modo) => void; precarga: { email: string; n: number } | null }) {
  const { login } = useStore()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [recordar, setRecordar] = useState(true)
  const [olvido, setOlvido] = useState(false)
  const [intento, setIntento] = useState(0)
  const [enfoque, setEnfoque] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [errorCred, setErrorCred] = useState('')

  useEffect(() => { if (precarga) { setEmail(precarga.email); setPass(''); setErrorCred('') } }, [precarga])

  const emailOk = EMAIL_OK.test(email.trim())
  const passOk = pass.length >= 4
  const errEmail = email.trim() === '' ? 'Ingresá tu correo.' : emailOk ? '' : 'Ese correo no parece válido.'
  const errPass = errorCred || (pass === '' ? 'Ingresá tu contraseña.' : passOk ? '' : 'Al menos 4 caracteres.')
  const estado = estadoDe({ cargando, hayError: !!errorCred || (intento > 0 && (!!errEmail || !!errPass)), completo: emailOk && passOk, enfoque })

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setIntento((i) => i + 1)
    if (errEmail || !passOk) return
    setCargando(true)
    void Promise.all([login(email, pass, recordar), esperar(500)]).then(([r]) => {
      if (r) { setErrorCred(r); setCargando(false) }
    })
  }

  return (
    <TarjetaAcceso estado={estado} modo={modo} setModo={setModo}>
      <form onSubmit={enviar} noValidate>
        <span className="mb-4 grid size-12 place-items-center rounded-full border border-edge/15 bg-surface text-brand shadow-sm"><PawPrint size={22} aria-hidden /></span>
        <h2 className="font-brand text-balance text-3xl font-bold tracking-tight text-ink">Tu manada te esperaba</h2>
        <p className="mb-6 mt-1 text-ink-muted">Entrá para volver con tu gente.</p>
        <CampoFlotante label="Email" tipo="email" valor={email} onChange={(v) => { setEmail(v); setErrorCred('') }} autoComplete="email" error={errEmail} valido={emailOk} forzar={intento > 0} sacudir={intento}
          onFocusCampo={() => setEnfoque(true)} onBlurCampo={() => setEnfoque(false)} />
        <CampoFlotante label="Clave" tipo="password" valor={pass} onChange={(v) => { setPass(v); setErrorCred('') }} autoComplete="current-password" error={errPass} valido={passOk && !errorCred} forzar={intento > 0 || !!errorCred} sacudir={intento}
          onFocusCampo={() => setEnfoque(true)} onBlurCampo={() => setEnfoque(false)} />
        <div className="-mt-1 mb-4 flex flex-wrap items-center justify-between gap-x-4">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="size-5 rounded accent-brand" /> Recordarme
          </label>
          <button type="button" onClick={() => setOlvido(true)} className="min-h-11 text-sm font-bold text-brand underline underline-offset-4">¿Olvidaste tu clave?</button>
        </div>
        <BotonCTA type="submit" cargando={cargando}>Entrar a la manada</BotonCTA>
        <p className="mt-3 text-center text-sm text-ink-muted">
          ¿Sin cuenta? <button type="button" onClick={() => setModo('registro')} className="min-h-11 font-bold text-brand underline underline-offset-4">Registrate</button>
        </p>
        <AccesoSocial />
        {olvido && (
          <Modal titulo="¿Olvidaste tu clave?" onClose={() => setOlvido(false)}>
            <p className="text-ink-soft">Esta versión guarda las cuentas solo en este dispositivo, así que no hay correo de recuperación. Para entrar rápido usá un acceso de prueba o la cuenta <b>luna@therianhub.app</b> con clave <b>1234</b>.</p>
            <Btn className="mt-4 w-full" onClick={() => setOlvido(false)}>Entendido</Btn>
          </Modal>
        )}
      </form>
    </TarjetaAcceso>
  )
}

function Registro({ modo, setModo }: { modo: Modo; setModo: (m: Modo) => void }) {
  const { db, registrar, modoRemoto } = useStore()
  const minClave = modoRemoto ? 6 : 4
  const [paso, setPaso] = useState<1 | 2>(1)
  const [f, setF] = useState({ nombre: '', email: '', pass: '', confirmar: '', birthDate: '', vestuario: '', gustos: '' })
  const [esTherian, setEsTherian] = useState<boolean | null>(null)
  const [terminos, setTerminos] = useState(false)
  const [novedades, setNovedades] = useState(false)
  const [verTerminos, setVerTerminos] = useState(false)
  const [especies, setEspecies] = useState<string[]>([])
  const [excluidas, setExcluidas] = useState<string[]>([])
  const [alc, setAlc] = useState<{ alcance: Alcance; ciudad: string; km: number }>({ alcance: 'global', ciudad: Object.keys(CIUDADES)[0], km: 100 })
  const [intento, setIntento] = useState(0)
  const [enfoque, setEnfoque] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })

  const nac = evaluarNacimiento(f.birthDate)
  const nombreOk = f.nombre.trim().length >= 2 && f.nombre.trim().length <= 24
  const emailOk = EMAIL_OK.test(f.email.trim())
  const repetido = emailOk && db.users.some((u) => u.email.toLowerCase() === f.email.trim().toLowerCase())
  const passOk = f.pass.length >= minClave
  const confirmOk = f.confirmar !== '' && f.confirmar === f.pass
  const errores = {
    nombre: nombreOk ? '' : 'Poné tu alias (2 a 24 caracteres).',
    email: !emailOk ? 'Ingresá un correo válido.' : repetido ? 'Ese correo ya está registrado.' : '',
    pass: passOk ? '' : `La clave necesita al menos ${minClave} caracteres.`,
    confirmar: confirmOk ? '' : 'Las claves no coinciden.',
    nacimiento: nac.valida ? '' : nac.mensaje,
    therian: esTherian === null ? 'Elegí si sos therian o no.' : '',
    terminos: terminos ? '' : 'Tenés que aceptar los Términos y Condiciones.',
  }
  const paso1Ok = Object.values(errores).every((e) => !e)
  const estado = estadoDe({ cargando, hayError: intento > 0 && (paso === 1 ? !paso1Ok : !!error), completo: paso === 1 ? paso1Ok : true, enfoque })
  const foco = { onFocusCampo: () => setEnfoque(true), onBlurCampo: () => setEnfoque(false) }
  const comun = { forzar: intento > 0, sacudir: intento }

  const siguiente = (e: FormEvent) => {
    e.preventDefault()
    setIntento((i) => i + 1)
    if (!paso1Ok) return
    setError('')
    setCargando(true)
    window.setTimeout(() => { setCargando(false); setPaso(2); setIntento(0) }, 250)
  }

  const crear = (e: FormEvent) => {
    e.preventDefault()
    setIntento((i) => i + 1)
    try {
      const edad = calcularEdad(f.birthDate)
      const b = PerfilTherianBuilder.nuevo()
        .datosBasicos({ nombre: f.nombre, email: f.email, pass: f.pass, birthDate: f.birthDate })
        .esTherian(!!esTherian)
        .rasgos({ vestuario: f.vestuario, gustos: f.gustos })
        .alcance(alc)
        .exclusiones(excluidas)
      if (esTherian) b.guardarTherian(PerfilTherianBuilder.therian({ nombre: f.nombre, edad, especies, vestuario: f.vestuario, gustos: f.gustos, ...alc }))
      const usuario = { ...b.build(), novedades }
      setError('')
      setCargando(true)
      void Promise.all([registrar(usuario), esperar(500)]).then(([r]) => {
        if (r) { setError(r); setCargando(false) }
      })
    } catch (err) {
      setError(err instanceof ErrorPerfil ? err.message : 'No se pudo crear la cuenta.')
    }
  }

  return (
    <TarjetaAcceso estado={estado} modo={modo} setModo={setModo}>
      <form onSubmit={paso === 1 ? siguiente : crear} noValidate>
        <h2 className="font-brand text-balance text-3xl font-bold tracking-tight text-ink">Sumate a la manada</h2>
        <div className="mb-5 mt-3" role="progressbar" aria-valuemin={1} aria-valuemax={2} aria-valuenow={paso} aria-label={`Paso ${paso} de 2`}>
          <div className="grid grid-cols-2 gap-1.5"><span className="h-1.5 rounded-full bg-brand" /><span className={`h-1.5 rounded-full transition-colors duration-200 ${paso === 2 ? 'bg-brand' : 'bg-edge/15'}`} /></div>
          <p className="mt-1.5 text-sm text-ink-muted">Paso {paso} de 2</p>
        </div>

        {paso === 1 ? (
          <>
            <CampoFlotante label="Alias" valor={f.nombre} onChange={set('nombre')} autoComplete="nickname" maxLength={24} error={errores.nombre} valido={nombreOk} {...comun} {...foco} />
            <CampoFlotante label="Email" tipo="email" valor={f.email} onChange={set('email')} autoComplete="email" error={errores.email} valido={emailOk && !repetido} {...comun} {...foco} />
            <CampoFlotante label="Clave" tipo="password" valor={f.pass} onChange={set('pass')} autoComplete="new-password" error={errores.pass} valido={passOk} {...comun} {...foco} />
            <CampoFlotante label="Confirmar clave" tipo="password" valor={f.confirmar} onChange={set('confirmar')} autoComplete="new-password" error={errores.confirmar} valido={confirmOk} {...comun} {...foco} />
            <CampoFlotante label="Fecha de nacimiento" tipo="date" valor={f.birthDate} onChange={set('birthDate')} max={hoyLocal()} autoComplete="bday" error={errores.nacimiento} valido={nac.valida}
              ayuda={nac.valida ? nac.mensaje : 'Se usa para calcular tu edad. Mínimo 13 años.'} {...comun} {...foco} />

            <fieldset className="mb-3">
              <legend className="mb-1 text-sm font-semibold text-ink">¿Sos therian? <span className="text-danger" aria-hidden>*</span></legend>
              <div className="grid grid-cols-2 gap-2">
                <Btn type="button" variante={esTherian === true ? 'primario' : 'secundario'} aria-pressed={esTherian === true} onClick={() => setEsTherian(true)}>Sí</Btn>
                <Btn type="button" variante={esTherian === false ? 'primario' : 'secundario'} aria-pressed={esTherian === false} onClick={() => setEsTherian(false)}>No</Btn>
              </div>
              {intento > 0 && errores.therian && <p className="campo-msg" role="alert">{errores.therian}</p>}
            </fieldset>

            <div className="mb-3">
              <div className="flex items-center gap-1">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-soft">
                  <input type="checkbox" checked={terminos} onChange={(e) => setTerminos(e.target.checked)} className="size-5 rounded accent-brand" aria-invalid={intento > 0 && !terminos} /> Acepto los
                </label>
                <button type="button" onClick={() => setVerTerminos(true)} className="min-h-11 text-sm font-bold text-brand underline underline-offset-4">Términos y Condiciones</button>
              </div>
              {intento > 0 && errores.terminos && <p className="campo-msg" role="alert">{errores.terminos}</p>}
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" checked={novedades} onChange={(e) => setNovedades(e.target.checked)} className="size-5 rounded accent-brand" /> Quiero recibir novedades de la comunidad (opcional)
              </label>
            </div>
          </>
        ) : (
          <>
            {esTherian && (
              <div className="mb-3">
                <p className="mb-1 text-sm font-semibold text-ink">Especies (podés elegir varias)</p>
                <SelectorEspecies valor={especies} onChange={setEspecies} />
              </div>
            )}
            <Campo label="Vestuario"><input className={inputCls} value={f.vestuario} onChange={(e) => set('vestuario')(e.target.value)} placeholder="Ej: cola de peluche y orejas" /></Campo>
            <Campo label="Qué te gusta"><input className={inputCls} value={f.gustos} onChange={(e) => set('gustos')(e.target.value)} placeholder="Ej: caminatas, mate y dormir" /></Campo>
            <p className="mb-1 text-sm font-semibold text-ink">Alcance</p>
            <SelectorAlcance {...alc} onChange={setAlc} />
            <p className="mb-1 mt-3 text-sm font-semibold text-ink">Especies que no querés ver</p>
            <SelectorEspecies valor={excluidas} onChange={setExcluidas} />
            {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
          </>
        )}

        <div className="mt-4 flex gap-2">
          {paso === 2 && <Btn type="button" variante="secundario" className="!min-h-12 !rounded-full" onClick={() => { setError(''); setPaso(1); setIntento(0) }}><ArrowLeft size={16} aria-hidden /> Atrás</Btn>}
          <BotonCTA type="submit" cargando={cargando} textoCargando={paso === 1 ? 'Un momento...' : 'Conectando...'}>
            {paso === 1 ? <>Siguiente <ArrowRight size={17} aria-hidden /></> : 'Únete a la Manada'}
          </BotonCTA>
        </div>
        {paso === 1 && <p className="mt-3 text-center text-sm text-ink-muted">¿Ya tenés cuenta? <button type="button" onClick={() => setModo('login')} className="min-h-11 font-bold text-brand underline underline-offset-4">Iniciá sesión</button></p>}
        {paso === 1 && <AccesoSocial />}
        {verTerminos && (
          <Modal titulo="Términos y Condiciones" onClose={() => setVerTerminos(false)}>
            <ul className="list-disc space-y-2 pl-5 text-ink-soft">
              <li>Tenés que tener 13 años o más. El modo Patita +18 es solo para mayores de 18.</li>
              <li>Tratamos bien a la manada: el filtro de lenguaje bloquea insultos y marca públicamente a quien los usa.</li>
              <li>Los encuentros y las salas de manada son solo para therians; el chat 1 a 1 es para todos.</li>
              <li>Esta es una versión de demostración: tus datos se guardan solo en este dispositivo.</li>
            </ul>
            <Btn className="mt-4 w-full" onClick={() => { setTerminos(true); setVerTerminos(false) }}>Aceptar y cerrar</Btn>
          </Modal>
        )}
      </form>
    </TarjetaAcceso>
  )
}
