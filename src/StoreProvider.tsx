import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { User } from './data'
import { servicios } from './domain/container'
import { fallo, type Resultado } from './domain/tipos'
import { modoSupabase } from './supabaseClient'
import { DEMO_IDS, StoreContext, type Store } from './store'

const CLAVE_SESION = 'therianhub-v2-sesion'
const { repo, gateway, auth, alertas, encuentros, salas, notificaciones, soporte } = servicios
const DEMO_CLAVE = import.meta.env.VITE_DEMO_PASSWORD as string | undefined

export function StoreProvider({ children }: { children: ReactNode }) {
  const db = useSyncExternalStore(repo.suscribir, repo.leer)
  // En modo Supabase la sesión la guarda `supabase.auth` (no localStorage): se recupera al abrir.
  const [sesion, setSesion] = useState<string | null>(() => (modoSupabase ? null : gateway.leer<string>(CLAVE_SESION)))
  const [recordar, setRecordar] = useState(true)
  const [cargandoSesion, setCargandoSesion] = useState(modoSupabase)
  const [errorRemoto, setErrorRemoto] = useState<string | null>(null)
  const [fobicosRemotos, setFobicosRemotos] = useState<{ id: string; nombre: string }[] | null>(null)

  // «Recordarme»: si está apagado, la sesión vive solo mientras la pestaña esté abierta.
  useEffect(() => {
    if (modoSupabase) return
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

  /** Pone al usuario de Supabase en el estado de la app (la UI sigue leyendo `db.users`). */
  const entrar = useCallback((u: User) => {
    repo.mutar((d) => ({ ...d, users: [...d.users.filter((x) => x.id !== u.id), u], perdidos: [], virtuales: [], presenciales: [], salas: [], notificaciones: [], reportes: [], auditoria: [] }))
    setErrorRemoto(null)
    setSesion(u.id)
  }, [])

  const refrescarAlertas = useCallback(async () => {
    const r = await alertas.listar()
    if (r.ok) { repo.mutar((d) => ({ ...d, perdidos: r.valor })); setErrorRemoto(null) }
    else setErrorRemoto(r.motivo)
  }, [])

  const refrescarEncuentros = useCallback(async () => {
    const r = await encuentros.listar()
    if (r.ok) { repo.mutar((d) => ({ ...d, ...r.valor })); setErrorRemoto(null) }
    else setErrorRemoto(r.motivo)
  }, [])

  const refrescarSalas = useCallback(async (uid: string) => {
    const r = await salas.listar(uid)
    if (r.ok) { repo.mutar((d) => ({ ...d, salas: r.valor })); setErrorRemoto(null) }
    else setErrorRemoto(r.motivo)
  }, [])

  const refrescarNotificaciones = useCallback(async (uid: string) => {
    const r = await notificaciones.listar(uid)
    if (r.ok) { repo.mutar((d) => ({ ...d, notificaciones: r.valor })); setErrorRemoto(null) }
    else setErrorRemoto(r.motivo)
  }, [])

  const refrescarAdmin = useCallback(async () => {
    const r = await soporte.cargarAdmin()
    if (!r.ok) { setErrorRemoto(r.motivo); return }
    if (!r.valor) return
    const a = r.valor
    repo.mutar((d) => ({ ...d, palabrasProhibidas: a.palabras, auditoria: a.auditoria, reportes: a.reportes }))
    setFobicosRemotos(a.fobicos)
    setErrorRemoto(null)
  }, [])

  const sincronizarUsuario = useCallback(async () => {
    if (!auth || !me) return
    const r = await auth.refrescarUsuario(me.id, me.email)
    if (r.ok) repo.mutar((d) => ({ ...d, users: d.users.map((x) => (x.id === r.valor.id ? r.valor : x)) }))
    else setErrorRemoto(r.motivo)
  }, [me])

  // Modo Supabase: recuperar sesión al abrir y reaccionar si se cierra o vence.
  useEffect(() => {
    if (!auth) return
    let vivo = true
    void auth.restaurar().then((r) => {
      if (!vivo) return
      if (!r.ok) setErrorRemoto(r.motivo)
      else if (r.valor) entrar(r.valor)
      setCargandoSesion(false)
    })
    const baja = auth.alCerrarSesion(() => { setSesion(null); setFobicosRemotos(null); repo.mutar((d) => ({ ...d, perdidos: [], virtuales: [], presenciales: [], salas: [], notificaciones: [], reportes: [], auditoria: [] })) })
    return () => { vivo = false; baja() }
  }, [entrar])

  // Modo Supabase: alertas reales + tiempo real mientras haya sesión.
  useEffect(() => {
    if (!auth || !sesion) return
    void refrescarAlertas()
    void refrescarEncuentros()
    void refrescarSalas(sesion)
    const bajaAlertas = alertas.suscribir(() => { void refrescarAlertas() })
    const bajaEncuentros = encuentros.suscribir(() => { void refrescarEncuentros() })
    const bajaSalas = salas.suscribir(() => { void refrescarSalas(sesion) })
    void refrescarNotificaciones(sesion)
    const bajaNotif = notificaciones.suscribir(() => { void refrescarNotificaciones(sesion) })
    return () => { bajaAlertas(); bajaEncuentros(); bajaSalas(); bajaNotif() }
  }, [sesion, refrescarAlertas, refrescarEncuentros, refrescarSalas, refrescarNotificaciones])

  // Panel de administración (solo rol Administrador).
  const esAdmin = me?.rol === 'admin'
  useEffect(() => {
    if (!auth || !sesion || !esAdmin) return
    void refrescarAdmin()
    return soporte.suscribirAdmin(() => { void refrescarAdmin() })
  }, [sesion, esAdmin, refrescarAdmin])

  const loginRemoto = useCallback(async (email: string, clave: string): Promise<string | null> => {
    if (!auth) return null
    const r = await auth.iniciarSesion(email.trim(), clave)
    if (!r.ok) return r.motivo
    entrar(r.valor)
    return null
  }, [entrar])

  const login = useCallback(
    async (email: string, pass: string, recordarme = true): Promise<string | null> => {
      if (auth) return loginRemoto(email, pass)
      const u = db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase())
      if (!u || u.pass !== pass) return 'Correo o contraseña incorrectos. Probá con un acceso rápido de demostración.'
      setRecordar(recordarme)
      setSesion(u.id)
      return null
    },
    [db.users, loginRemoto],
  )

  const loginId = useCallback(
    async (id: string): Promise<string | null> => {
      if (!auth) { setRecordar(true); setSesion(id); return null }
      // Con Supabase los accesos rápidos son cuentas REALES de Auth (ver supabase/README.md §5).
      const demo = Object.values(DEMO_IDS).includes(id) ? db.users.find((x) => x.id === id) : undefined
      if (!demo) return 'Con Supabase no se puede cambiar de cuenta desde acá: cerrá sesión y entrá con la otra cuenta.'
      if (!DEMO_CLAVE) return 'Falta VITE_DEMO_PASSWORD en .env.local para usar los accesos rápidos con Supabase.'
      return loginRemoto(demo.email, DEMO_CLAVE)
    },
    [db.users, loginRemoto],
  )

  const registrar = useCallback(async (u: User): Promise<string | null> => {
    if (!auth) {
      repo.mutar((d) => ({ ...d, users: [...d.users, u] }))
      setRecordar(true)
      setSesion(u.id)
      return null
    }
    const r = await auth.registrar(u)
    if (!r.ok) return r.motivo
    if (!r.valor.usuario) return r.valor.aviso ?? 'Cuenta creada. Confirmá tu correo para entrar.'
    entrar(r.valor.usuario)
    if (r.valor.aviso) setErrorRemoto(r.valor.aviso)
    return null
  }, [entrar])

  /** Tras escribir en Supabase se relee todo: lo que se ve es lo que quedó guardado en la base. */
  const tras = useCallback(async <T,>(r: Resultado<T>): Promise<Resultado<T>> => {
    if (auth) await Promise.all([refrescarAlertas(), refrescarEncuentros(), me ? refrescarSalas(me.id) : null, me ? refrescarNotificaciones(me.id) : null, me?.rol === 'admin' ? refrescarAdmin() : null, sincronizarUsuario()])
    return r
  }, [refrescarAlertas, refrescarEncuentros, refrescarSalas, refrescarNotificaciones, refrescarAdmin, sincronizarUsuario, me])

  const store: Store = {
    db,
    me,
    modoRemoto: modoSupabase,
    cargandoSesion,
    errorRemoto,
    login,
    loginId,
    registrar,
    publicarAlerta: async (d) => (me ? tras(await alertas.publicar(me, d)) : fallo('Tenés que iniciar sesión.')),
    cambiarEstadoAlerta: async (id, estado) => (me ? tras(await alertas.cambiarEstado(me, id, estado)) : fallo('Tenés que iniciar sesión.')),
    comentarAlerta: async (id, texto) => (me ? tras(await alertas.comentar(me, id, texto)) : fallo('Tenés que iniciar sesión.')),
    crearEncuentroVirtual: async (d) => (me ? tras(await encuentros.crearVirtual(me, d)) : fallo('Tenés que iniciar sesión.')),
    crearEncuentroPresencial: async (d) => (me ? tras(await encuentros.crearPresencial(me, d)) : fallo('Tenés que iniciar sesión.')),
    alternarVirtual: async (id) => (me ? tras(await encuentros.alternarVirtual(me, id)) : fallo('Tenés que iniciar sesión.')),
    responderRSVP: async (id, r) => (me ? tras(await encuentros.responderRSVP(me, id, r)) : fallo('Tenés que iniciar sesión.')),
    crearSala: async (d) => (me ? tras(await salas.crearSala(me, d)) : fallo('Tenés que iniciar sesión.')),
    alternarSala: async (id) => (me ? tras(await salas.alternarSala(me, id)) : fallo('Tenés que iniciar sesión.')),
    enviarMensaje: async (id, texto) => (me ? tras(await salas.enviarMensaje(me, id, texto)) : fallo('Tenés que iniciar sesión.')),
    hacerMatch: async (id) => (me ? tras(await salas.hacerMatch(me, id)) : fallo('Tenés que iniciar sesión.')),
    contactarAlerta: async (id) => (me ? tras(await salas.contactarAlerta(me, id)) : fallo('Tenés que iniciar sesión.')),
    fobicosRemotos,
    marcarNotificacionesLeidas: async () => { if (me) await tras(await notificaciones.marcarLeidas(me)) },
    reportarProblema: async (c, d) => (me ? tras(await soporte.reportarProblema(me, c, d)) : fallo('Tenés que iniciar sesión.')),
    actualizarDiccionario: async (p) => (me ? tras(await soporte.actualizarDiccionario(me, p)) : fallo('Tenés que iniciar sesión.')),
    quitarEtiquetaTherianfobico: async (id) => (me ? tras(await soporte.quitarEtiquetaTherianfobico(me, id)) : fallo('Tenés que iniciar sesión.')),
    activarPatita: async (a) => (me ? tras(await soporte.activarPatita(me, a)) : fallo('Tenés que iniciar sesión.')),
    logout: () => {
      if (auth) {
        void auth.cerrarSesion().then((r) => { if (!r.ok) setErrorRemoto(r.motivo) })
        repo.mutar((d) => ({ ...d, perdidos: [], virtuales: [], presenciales: [], salas: [], notificaciones: [], reportes: [], auditoria: [] }))
        setFobicosRemotos(null)
      }
      setSesion(null)
    },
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
