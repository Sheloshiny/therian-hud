import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { DB, User } from './data'
import { servicios } from './domain/container'
import { PerfilTherianBuilder } from './domain/profiles/PerfilTherianBuilder'

const CLAVE_SESION = 'therianhub-v2-sesion'

export type DemoKind = 'therian' | 'no-therian' | 'menor' | 'admin'
export const DEMO_IDS: Record<DemoKind, string> = { therian: 'u-ther', 'no-therian': 'u-no', menor: 'u-menor', admin: 'u-admin' }

interface Store {
  db: DB
  me: User | null
  login: (email: string, pass: string) => string | null
  loginId: (id: string) => void
  registrar: (u: User) => void
  logout: () => void
  updateMe: (patch: Partial<User>) => void
  alternarOscuro: () => void
  reiniciar: () => void
}

const Ctx = createContext<Store | null>(null)
const { repo, gateway } = servicios

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useSyncExternalStore(repo.suscribir, repo.leer)
  const [sesion, setSesion] = useState<string | null>(() => gateway.leer<string>(CLAVE_SESION))

  useEffect(() => {
    if (sesion) gateway.guardar(CLAVE_SESION, sesion)
    else gateway.borrar(CLAVE_SESION)
  }, [sesion])

  const me = useMemo(() => db.users.find((u) => u.id === sesion) ?? null, [db.users, sesion])

  // Tema: Claro (:root), Oscuro (dark) para todos, Patita +18 (fetish) aislado.
  const patitaActiva = !!me && me.patita && me.edad >= 18
  useEffect(() => {
    const el = document.documentElement
    if (patitaActiva) el.dataset.theme = 'fetish'
    else if (db.oscuro) el.dataset.theme = 'dark'
    else delete el.dataset.theme
  }, [patitaActiva, db.oscuro])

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
    me,
    login,
    loginId: setSesion,
    registrar: (u) => {
      repo.mutar((d) => ({ ...d, users: [...d.users, u] }))
      setSesion(u.id)
    },
    logout: () => setSesion(null),
    updateMe: (patch) => {
      if (!sesion) return
      repo.mutar((d) => ({ ...d, users: d.users.map((u) => (u.id === sesion ? { ...u, ...patch } : u)) }))
    },
    alternarOscuro: () => repo.mutar((d) => ({ ...d, oscuro: !d.oscuro })),
    reiniciar: () => {
      localStorage.clear()
      location.reload()
    },
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const c = useContext(Ctx)
  if (!c) throw new Error('useStore fuera de StoreProvider')
  return c
}

/** Usuario activo; solo se usa en pantallas que se montan con sesión iniciada. */
export function useMe(): User {
  const { me } = useStore()
  if (!me) throw new Error('Sin sesión')
  return me
}

export { servicios, PerfilTherianBuilder }
export const { comunidad, mapa } = servicios
