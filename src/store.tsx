import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { seedDB, type DB, type User } from './data'

const KEY = 'therianhub-lite-v1'
const KEY_SESION = 'therianhub-lite-sesion'

function cargar(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* datos corruptos: se regenera el mock */
  }
  return seedDB()
}

export type DemoKind = 'therian' | 'no-therian' | 'menor' | 'admin'
const DEMO_IDS: Record<DemoKind, string> = {
  therian: 'u-ther', 'no-therian': 'u-no', menor: 'u-menor', admin: 'u-admin',
}

interface Store {
  db: DB
  setDb: (fn: (d: DB) => DB) => void
  me: User | null
  login: (email: string, pass: string) => string | null
  loginDemo: (k: DemoKind) => void
  loginId: (id: string) => void
  registrar: (u: User) => void
  logout: () => void
  updateMe: (patch: Partial<User>) => void
  reiniciar: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDbState] = useState<DB>(cargar)
  const [sesion, setSesion] = useState<string | null>(() => localStorage.getItem(KEY_SESION))

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(db))
  }, [db])
  useEffect(() => {
    if (sesion) localStorage.setItem(KEY_SESION, sesion)
    else localStorage.removeItem(KEY_SESION)
  }, [sesion])

  const me = useMemo(() => db.users.find((u) => u.id === sesion) ?? null, [db.users, sesion])

  // Modo Patita: cambia el acento visual de toda la app
  useEffect(() => {
    document.documentElement.dataset.modo = me?.patita ? 'patita' : 'normal'
  }, [me?.patita])

  const setDb = useCallback((fn: (d: DB) => DB) => setDbState(fn), [])

  const login = useCallback(
    (email: string, pass: string) => {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u || u.pass !== pass) return 'Correo o contraseña incorrectos. Probá con un acceso rápido de demostración.'
      setSesion(u.id)
      return null
    },
    [db.users],
  )

  const store: Store = {
    db,
    setDb,
    me,
    login,
    loginDemo: (k) => setSesion(DEMO_IDS[k]),
    loginId: (id) => setSesion(id),
    registrar: (u) => {
      setDbState((d) => ({ ...d, users: [...d.users, u] }))
      setSesion(u.id)
    },
    logout: () => setSesion(null),
    updateMe: (patch) => {
      if (!sesion) return
      setDbState((d) => ({ ...d, users: d.users.map((u) => (u.id === sesion ? { ...u, ...patch } : u)) }))
    },
    reiniciar: () => {
      setDbState(seedDB())
      setSesion(null)
    },
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore fuera de StoreProvider')
  return c
}

export const uid = () => Math.random().toString(36).slice(2, 9)

/** Usuario activo; solo se usa en pantallas que se montan con sesión iniciada. */
export function useMe(): User {
  const { me } = useStore()
  if (!me) throw new Error('Sin sesión')
  return me
}
