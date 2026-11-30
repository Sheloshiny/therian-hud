import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { servicios } from './domain/container'
import { StoreContext, type Store } from './store'

const CLAVE_SESION = 'therianhub-v2-sesion'
const { repo, gateway } = servicios

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useSyncExternalStore(repo.suscribir, repo.leer)
  const [sesion, setSesion] = useState<string | null>(() => gateway.leer<string>(CLAVE_SESION))
  const [recordar, setRecordar] = useState(true)

  // «Recordarme»: si está apagado, la sesión vive solo mientras la pestaña esté abierta.
  useEffect(() => {
    if (sesion && recordar) gateway.guardar(CLAVE_SESION, sesion)
    else gateway.borrar(CLAVE_SESION)
  }, [sesion, recordar])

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
    (email: string, pass: string, recordarme = true) => {
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u || u.pass !== pass) return 'Correo o contraseña incorrectos. Probá con un acceso rápido de demostración.'
      setRecordar(recordarme)
      setSesion(u.id)
      return null
    },
    [db.users],
  )

  const store: Store = {
    db,
    me,
    login,
    loginId: (id) => { setRecordar(true); setSesion(id) },
    registrar: (u) => {
      repo.mutar((d) => ({ ...d, users: [...d.users, u] }))
      setRecordar(true)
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
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}
