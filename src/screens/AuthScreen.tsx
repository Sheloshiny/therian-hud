import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, PawPrint, Shield, Sparkles } from 'lucide-react'
import { Aviso, Btn, Campo, Chip, Modal, SelectorAlcance, SelectorEspecies, inputCls } from '../ui'
import { CIUDADES, type Alcance } from '../data'
import { ErrorPerfil, PerfilTherianBuilder } from '../domain/profiles/PerfilTherianBuilder'
import { DEMO_IDS, useStore, type DemoKind } from '../store'

const DEMOS: { k: DemoKind; label: string }[] = [
  { k: 'therian', label: 'Therian (+18)' },
  { k: 'no-therian', label: 'No-Therian (+18)' },
  { k: 'menor', label: 'Therian menor de 18' },
  { k: 'admin', label: 'Administrador' },
]

const PILARES = [
  { t: 'Respeto primero', d: 'Un filtro de lenguaje cuida el chat y las publicaciones. Quien insulta recibe el cartel público «Therianfóbico».' },
  { t: 'Encuentros con la manada', d: 'Virtuales y presenciales, con mapa y confirmación de asistencia.' },
  { t: 'Nadie se pierde solo', d: 'Alertas de therians perdidos con recompensa, avistamientos y contacto directo.' },
  { t: 'Tu privacidad, tu elección', d: 'El modo Patita +18 aísla el contenido privado y es solo para mayores.' },
]

const PREGUNTAS = [
  { p: '¿Tengo que ser therian para usar Therian Hub?', r: 'No. Podés chatear 1 a 1, ayudar con alertas de perdidos y conocer gente. Los encuentros entre therians son solo para therians.' },
  { p: '¿Qué es el modo Patita?', r: 'Un modo privado solo para mayores de 18, con su propio tema visual y contenido aislado del resto.' },
  { p: '¿Cómo pruebo la app rápido?', r: 'Usá los accesos de demostración debajo del formulario de ingreso.' },
]

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="btn-cta-gradient grid size-10 place-items-center rounded-xl"><PawPrint size={22} aria-hidden /></span>
      <span className="text-xl font-extrabold tracking-tight text-ink">Therian Hub</span>
    </div>
  )
}

export function AuthScreen() {
  const [modo, setModo] = useState<'login' | 'registro'>('login')
  const [info, setInfo] = useState<'pilares' | 'preguntas' | null>(null)

  return (
    <div className="min-h-[100dvh]">
      {/* Navbar minimalista solo en web: únicamente Pilares y Preguntas */}
      <header className="hidden items-center justify-between px-8 py-4 md:flex">
        <Logo />
        <nav aria-label="Información" className="flex items-center gap-6 text-sm font-semibold text-ink-soft">
          <button className="hover:text-brand" onClick={() => setInfo('pilares')}>Pilares</button>
          <button className="hover:text-brand" onClick={() => setInfo('preguntas')}>Preguntas</button>
          <button className={modo === 'login' ? 'text-brand' : 'hover:text-brand'} onClick={() => setModo('login')}>Iniciar sesión</button>
          <Btn pildora onClick={() => setModo('registro')}>Sumarse a la manada</Btn>
        </nav>
      </header>

      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-4 py-6 md:min-h-[calc(100dvh-5rem)]">
        <div className="mb-5 md:hidden"><Logo /></div>
        <div className="surface-card p-5 md:p-6">
          {modo === 'login' ? <Login irRegistro={() => setModo('registro')} /> : <Registro volver={() => setModo('login')} />}
        </div>
      </main>

      {info === 'pilares' && (
        <Modal titulo="Pilares" onClose={() => setInfo(null)}>
          <ul className="space-y-3">{PILARES.map((x) => <li key={x.t}><p className="font-bold text-ink">{x.t}</p><p className="text-sm text-ink-muted">{x.d}</p></li>)}</ul>
        </Modal>
      )}
      {info === 'preguntas' && (
        <Modal titulo="Preguntas" onClose={() => setInfo(null)}>
          <ul className="space-y-3">{PREGUNTAS.map((x) => <li key={x.p}><p className="font-bold text-ink">{x.p}</p><p className="text-sm text-ink-muted">{x.r}</p></li>)}</ul>
        </Modal>
      )}
    </div>
  )
}

function Login({ irRegistro }: { irRegistro: () => void }) {
  const { login, loginId } = useStore()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setError(login(email, pass) ?? '')
  }

  return (
    <form onSubmit={enviar}>
      <h1 className="text-2xl font-extrabold text-ink">Iniciar sesión</h1>
      <p className="mb-4 text-sm text-ink-muted">Volvé con tu manada.</p>
      <input className={`${inputCls} mb-3`} type="email" placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Correo electrónico" autoComplete="email" required />
      <input className={`${inputCls} mb-3`} type="password" placeholder="Contraseña" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Contraseña" autoComplete="current-password" required />
      {error && <div className="mb-3"><Aviso>{error}</Aviso></div>}
      <Btn type="submit" className="w-full">Iniciar sesión</Btn>
      <p className="mt-3 text-center text-sm text-ink-muted">
        ¿Primera vez? <button type="button" onClick={irRegistro} className="font-bold text-brand">Sumarse a la manada</button>
      </p>

      <div className="mt-5 border-t border-edge/10 pt-4">
        <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-ink-muted"><Sparkles size={13} aria-hidden /> Accesos rápidos de prueba</p>
        <div className="grid grid-cols-2 gap-2">
          {DEMOS.map((d) => (
            <button key={d.k} type="button" onClick={() => loginId(DEMO_IDS[d.k])}
              className="flex min-h-11 items-center justify-center gap-1 rounded-full border border-edge/20 bg-surface-field px-2 text-xs font-semibold text-ink-soft hover:border-brand hover:text-brand">
              {d.k === 'admin' && <Shield size={13} aria-hidden />}{d.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-faint">O entrá con luna@therianhub.app / 1234</p>
      </div>
    </form>
  )
}

function Registro({ volver }: { volver: () => void }) {
  const { db, registrar } = useStore()
  const [paso, setPaso] = useState<1 | 2>(1)
  const [f, setF] = useState({ nombre: '', email: '', pass: '', edad: '', vestuario: '', gustos: '' })
  const [esTherian, setEsTherian] = useState<boolean | null>(null)
  const [especies, setEspecies] = useState<string[]>([])
  const [excluidas, setExcluidas] = useState<string[]>([])
  const [alc, setAlc] = useState<{ alcance: Alcance; ciudad: string; km: number }>({ alcance: 'global', ciudad: Object.keys(CIUDADES)[0], km: 100 })
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const siguiente = (e: FormEvent) => {
    e.preventDefault()
    const edad = Number(f.edad)
    if (!f.nombre.trim()) return setError('Poné tu alias.')
    if (!Number.isInteger(edad) || edad < 13 || edad > 99) return setError('Ingresá una edad válida (13 a 99).')
    if (f.pass.length < 4) return setError('La contraseña necesita al menos 4 caracteres.')
    if (db.users.some((u) => u.email.toLowerCase() === f.email.trim().toLowerCase())) return setError('Ese correo ya está registrado.')
    setError('')
    setPaso(2)
  }

  const crear = (e: FormEvent) => {
    e.preventDefault()
    if (esTherian === null) return setError('Elegí si sos therian o no.')
    try {
      const b = PerfilTherianBuilder.nuevo()
        .datosBasicos({ nombre: f.nombre, email: f.email, pass: f.pass, edad: Number(f.edad) })
        .esTherian(esTherian)
        .rasgos({ vestuario: f.vestuario, gustos: f.gustos })
        .alcance(alc)
        .exclusiones(excluidas)
      if (esTherian) b.guardarTherian(PerfilTherianBuilder.therian({ nombre: f.nombre, edad: Number(f.edad), especies, vestuario: f.vestuario, gustos: f.gustos, ...alc }))
      registrar(b.build())
    } catch (err) {
      setError(err instanceof ErrorPerfil ? err.message : 'No se pudo crear la cuenta.')
    }
  }

  return (
    <form onSubmit={paso === 1 ? siguiente : crear}>
      <p className="text-xs font-bold uppercase tracking-wide text-brand">Paso {paso} de 2</p>
      <h1 className="mb-3 text-2xl font-extrabold text-ink">Sumarse a la manada</h1>
      {paso === 1 ? (
        <>
          <Campo label="Alias"><input className={inputCls} value={f.nombre} onChange={set('nombre')} autoComplete="nickname" /></Campo>
          <Campo label="Correo"><input className={inputCls} type="email" value={f.email} onChange={set('email')} autoComplete="email" required /></Campo>
          <Campo label="Contraseña"><input className={inputCls} type="password" value={f.pass} onChange={set('pass')} autoComplete="new-password" required /></Campo>
          <Campo label="Edad"><input className={inputCls} inputMode="numeric" value={f.edad} onChange={set('edad')} /></Campo>
        </>
      ) : (
        <>
          <p className="mb-1 text-sm font-semibold text-ink">¿Sos therian? <span className="text-danger">*</span></p>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Btn type="button" variante={esTherian === true ? 'primario' : 'secundario'} aria-pressed={esTherian === true} onClick={() => setEsTherian(true)}>Sí</Btn>
            <Btn type="button" variante={esTherian === false ? 'primario' : 'secundario'} aria-pressed={esTherian === false} onClick={() => setEsTherian(false)}>No</Btn>
          </div>
          {esTherian && (
            <div className="mb-3">
              <p className="mb-1 text-sm font-semibold text-ink">Especies (podés elegir varias)</p>
              <SelectorEspecies valor={especies} onChange={setEspecies} />
            </div>
          )}
          <Campo label="Vestuario"><input className={inputCls} value={f.vestuario} onChange={set('vestuario')} placeholder="Ej: cola de peluche y orejas" /></Campo>
          <Campo label="Qué te gusta"><input className={inputCls} value={f.gustos} onChange={set('gustos')} placeholder="Ej: caminatas, mate y dormir" /></Campo>
          <p className="mb-1 text-sm font-semibold text-ink">Alcance</p>
          <SelectorAlcance {...alc} onChange={setAlc} />
          <p className="mb-1 mt-3 text-sm font-semibold text-ink">Especies que no querés ver</p>
          <SelectorEspecies valor={excluidas} onChange={setExcluidas} />
        </>
      )}
      {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
      <div className="mt-4 flex gap-2">
        {paso === 2 ? (
          <Btn type="button" variante="secundario" onClick={() => { setError(''); setPaso(1) }}><ArrowLeft size={16} aria-hidden /> Atrás</Btn>
        ) : (
          <Btn type="button" variante="secundario" onClick={volver}>Ya tengo cuenta</Btn>
        )}
        <Btn type="submit" className="flex-1">{paso === 1 ? <>Siguiente <ArrowRight size={16} aria-hidden /></> : 'Crear cuenta'}</Btn>
      </div>
      {paso === 2 && <p className="mt-2 text-center text-xs text-ink-faint"><Chip>Podés cambiar todo después desde Perfil</Chip></p>}
    </form>
  )
}
