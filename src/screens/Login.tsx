import { useState, type FormEvent } from 'react'
import { Check, PawPrint, Shield, Sparkles, X } from 'lucide-react'
import { Avatar, Btn, Campo, Chip, Modal, SelectorAlcance, SelectorEspecies, inputCls } from '../ui'
import { CIUDADES, type Alcance, type User } from '../data'
import { uid, useStore, type DemoKind } from '../store'

const DEMOS: { k: DemoKind; label: string }[] = [
  { k: 'therian', label: 'Therian (+18)' },
  { k: 'no-therian', label: 'No-Therian (+18)' },
  { k: 'menor', label: 'Therian menor de 18' },
  { k: 'admin', label: 'Administrador' },
]

function Muestra() {
  return (
    <div className="relative mx-auto hidden h-72 w-full max-w-md md:block" aria-hidden>
      <div className="absolute left-0 top-6 w-44 -rotate-6 rounded-xl border-2 border-black bg-white p-3 shadow-nb-lg">
        <Avatar especies={['Zorro']} color="#fb923c" size={56} />
        <p className="mt-2 font-bold">Aldana, 22</p>
        <Chip color="#fb923c">Zorro</Chip>
      </div>
      <div className="absolute right-2 top-0 w-48 rotate-3 rounded-xl border-2 border-black bg-white p-3 shadow-nb-lg">
        <Avatar especies={['Lobo', 'Perro']} color="#c084fc" size={64} />
        <p className="mt-2 font-bold">Nahuel, 19</p>
        <div className="flex gap-1"><Chip color="#c084fc">Lobo</Chip><Chip color="#c084fc">Perro</Chip></div>
        <div className="mt-2 flex justify-between">
          <span className="grid size-9 place-items-center rounded-full border-2 border-black bg-white"><X size={16} /></span>
          <span className="grid size-9 place-items-center rounded-full border-2 border-black bg-accent text-white"><Check size={16} /></span>
        </div>
      </div>
      <div className="absolute bottom-0 left-16 w-52 -rotate-2 rounded-xl border-2 border-black bg-lima p-3 shadow-nb-lg">
        <div className="flex items-center gap-2"><Avatar especies={['Gato']} color="#f472b6" size={44} /><p className="font-bold">Cami, 25</p></div>
        <p className="mt-1 text-sm font-medium">Dormir siestas largas y comer helado</p>
      </div>
    </div>
  )
}

export function Login() {
  const { login, loginDemo } = useStore()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [error, setError] = useState('')
  const [crear, setCrear] = useState(false)

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setError(login(email, pass) ?? '')
  }

  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <section className="flex flex-col justify-center gap-4 px-5 pb-2 pt-6 md:px-12 md:py-10">
        <div className="flex items-center gap-2">
          <span className="grid size-12 place-items-center rounded-xl border-2 border-black bg-accent text-white shadow-nb"><PawPrint size={26} /></span>
          <span className="text-2xl font-black tracking-tight">Therian Hub</span>
        </div>
        <h1 className="text-4xl font-black leading-[1.05] tracking-tight md:text-6xl">
          Encontrá a<br />tu <span className="text-accent">manada</span>,<br />
          <span className="inline-block -skew-x-3 border-2 border-black bg-white px-2 shadow-nb">sin filtros.</span>
        </h1>
        <Muestra />
      </section>

      <section className="flex flex-col justify-center border-black bg-white px-5 py-5 md:border-l-2 md:px-12">
        <form onSubmit={enviar} className="mx-auto w-full max-w-sm">
          <h2 className="mb-3 text-xl font-bold">Iniciar sesión</h2>
          <input className={`${inputCls} mb-3 rounded-full px-5`} type="email" placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Correo electrónico" autoComplete="email" required />
          <input className={`${inputCls} mb-3 rounded-full px-5`} type="password" placeholder="Contraseña" value={pass} onChange={(e) => setPass(e.target.value)} aria-label="Contraseña" autoComplete="current-password" required />
          {error && <p role="alert" className="mb-3 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
          <Btn type="submit" pildora className="w-full">Iniciar sesión</Btn>
          <div className="my-3 border-t-2 border-dashed border-black/30" />
          <Btn type="button" variante="contorno" pildora className="w-full" onClick={() => setCrear(true)}>Crear cuenta nueva</Btn>

          <div className="mt-4 rounded-xl border-2 border-dashed border-black/60 p-3">
            <p className="mb-2 flex items-center gap-1 text-sm font-bold text-soft"><Sparkles size={14} aria-hidden /> Acceso rápido de demostración</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMOS.map((d) => (
                <button key={d.k} type="button" onClick={() => loginDemo(d.k)}
                  className="flex min-h-12 items-center justify-center gap-1 rounded-lg border-2 border-black bg-paper px-2 text-sm font-bold shadow-[2px_2px_0_0_#000] active:translate-y-0.5 active:shadow-none">
                  {d.k === 'admin' && <Shield size={14} aria-hidden />}{d.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-soft">O entrá con luna@therianhub.app / 1234</p>
          </div>
        </form>
      </section>

      {crear && <CrearCuenta onClose={() => setCrear(false)} />}
    </main>
  )
}

function CrearCuenta({ onClose }: { onClose: () => void }) {
  const { db, registrar } = useStore()
  const [f, setF] = useState({ nombre: '', edad: '', email: '', pass: '', vestuario: '', gustos: '' })
  const [esTherian, setEsTherian] = useState<boolean | null>(null)
  const [especies, setEspecies] = useState<string[]>([])
  const [alc, setAlc] = useState<{ alcance: Alcance; ciudad: string; km: number }>({ alcance: 'global', ciudad: Object.keys(CIUDADES)[0], km: 100 })
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const edad = Number(f.edad)
    if (!f.nombre.trim()) return setError('Poné tu nombre.')
    if (!Number.isInteger(edad) || edad < 13 || edad > 99) return setError('Ingresá una edad válida (13 a 99).')
    if (esTherian === null) return setError('Elegí si sos therian o no.')
    if (esTherian && especies.length === 0) return setError('Elegí al menos una especie.')
    if (db.users.some((u) => u.email.toLowerCase() === f.email.trim().toLowerCase())) return setError('Ese correo ya está registrado.')
    const id = uid()
    const therians = esTherian
      ? [{ id: `t-${id}`, nombre: f.nombre.trim(), edad, especies, vestuario: f.vestuario, gustos: f.gustos, ...alc }]
      : []
    const u: User = {
      id: `u-${id}`, email: f.email.trim(), pass: f.pass, nombre: f.nombre.trim(), edad, esTherian, rol: 'user', fobico: false, patita: false,
      ...alc, vestuario: f.vestuario, gustos: f.gustos, gustanEspecies: [], excluidas: [], therians, activoId: therians[0]?.id ?? null,
    }
    registrar(u)
  }

  return (
    <Modal titulo="Crear cuenta nueva" onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <Campo label="Nombre"><input className={inputCls} value={f.nombre} onChange={set('nombre')} /></Campo>
          <Campo label="Edad"><input className={inputCls} inputMode="numeric" value={f.edad} onChange={set('edad')} /></Campo>
        </div>
        <Campo label="Correo"><input className={inputCls} type="email" value={f.email} onChange={set('email')} required /></Campo>
        <Campo label="Contraseña"><input className={inputCls} type="password" value={f.pass} onChange={set('pass')} required minLength={4} /></Campo>
        <p className="mb-1 text-sm font-bold">¿Sos therian? <span className="text-peligro">*</span></p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Btn type="button" variante={esTherian === true ? 'primario' : 'secundario'} aria-pressed={esTherian === true} onClick={() => setEsTherian(true)}>Sí</Btn>
          <Btn type="button" variante={esTherian === false ? 'primario' : 'secundario'} aria-pressed={esTherian === false} onClick={() => setEsTherian(false)}>No</Btn>
        </div>
        {esTherian && (
          <div className="mb-3">
            <p className="mb-1 text-sm font-bold">Especies (podés elegir varias)</p>
            <SelectorEspecies valor={especies} onChange={setEspecies} />
          </div>
        )}
        <Campo label="Vestuario"><input className={inputCls} value={f.vestuario} onChange={set('vestuario')} placeholder="Ej: cola de peluche y orejas" /></Campo>
        <Campo label="Qué te gusta"><input className={inputCls} value={f.gustos} onChange={set('gustos')} placeholder="Ej: caminatas, mate y dormir" /></Campo>
        <p className="mb-1 text-sm font-bold">Alcance inicial</p>
        <SelectorAlcance {...alc} onChange={setAlc} />
        {error && <p role="alert" className="mt-3 rounded-lg border-2 border-black bg-peligro p-2 text-sm font-bold text-white">{error}</p>}
        <Btn type="submit" pildora className="mt-4 w-full">Crear cuenta</Btn>
      </form>
    </Modal>
  )
}
