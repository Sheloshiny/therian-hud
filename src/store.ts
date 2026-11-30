import { createContext, useContext } from 'react'
import type { DB, User } from './data'
import { servicios } from './domain/container'
import { PerfilTherianBuilder } from './domain/profiles/PerfilTherianBuilder'

export type DemoKind = 'therian' | 'no-therian' | 'menor' | 'admin'
export const DEMO_IDS: Record<DemoKind, string> = { therian: 'u-ther', 'no-therian': 'u-no', menor: 'u-menor', admin: 'u-admin' }

export interface Store {
  db: DB
  me: User | null
  login: (email: string, pass: string, recordar?: boolean) => string | null
  loginId: (id: string) => void
  registrar: (u: User) => void
  logout: () => void
  updateMe: (patch: Partial<User>) => void
  alternarOscuro: () => void
  reiniciar: () => void
}

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const c = useContext(StoreContext)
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
export const { comunidad, mapa, media, oauth } = servicios
