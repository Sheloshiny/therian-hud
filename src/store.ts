import { createContext, useContext } from 'react'
import type { CategoriaReporte, DB, EstadoPerdido, Perfil, Respuesta, User } from './data'
import type { ProveedorOAuth } from './domain/adapters/OAuthProviderAdapter'
import { servicios } from './domain/container'
import { PerfilTherianBuilder } from './domain/profiles/PerfilTherianBuilder'
import type { DatosAlerta, DatosPresencial, DatosSala, DatosVirtual, Resultado } from './domain/tipos'

export type DemoKind = 'therian' | 'no-therian' | 'menor' | 'admin'
export const DEMO_IDS: Record<DemoKind, string> = { therian: 'u-ther', 'no-therian': 'u-no', menor: 'u-menor', admin: 'u-admin' }

/** Correos de las 4 cuentas reales de Supabase Auth detrás de los accesos rápidos (no dependen de lo que haya en localStorage). */
export const DEMO_EMAILS: Record<DemoKind, string> = {
  therian: 'luna@therianhub.app',
  'no-therian': 'mateo@therianhub.app',
  menor: 'tomi@therianhub.app',
  admin: 'admin@therianhub.app',
}

export interface Store {
  db: DB
  me: User | null
  /** `true` con `VITE_USE_SUPABASE=true`: la cuenta y las alertas viven en Supabase. */
  modoRemoto: boolean
  /** Mientras se recupera la sesión de Supabase al abrir la app. */
  cargandoSesion: boolean
  /** Último error exacto de Supabase (lectura de alertas, sesión, pasos del registro). */
  errorRemoto: string | null
  /** Devuelven el texto del error (o aviso) a mostrar, o `null` si todo salió bien. */
  login: (email: string, pass: string, recordar?: boolean) => Promise<string | null>
  loginId: (id: string) => Promise<string | null>
  registrar: (u: User) => Promise<string | null>
  publicarAlerta: (d: DatosAlerta) => Promise<Resultado<string>>
  cambiarEstadoAlerta: (id: string, estado: EstadoPerdido) => Promise<Resultado>
  comentarAlerta: (id: string, texto: string) => Promise<Resultado>
  crearEncuentroVirtual: (d: DatosVirtual) => Promise<Resultado<string>>
  crearEncuentroPresencial: (d: DatosPresencial) => Promise<Resultado<string>>
  alternarVirtual: (id: string) => Promise<Resultado>
  responderRSVP: (id: string, r: Respuesta) => Promise<Resultado>
  crearSala: (d: DatosSala) => Promise<Resultado<string>>
  alternarSala: (salaId: string) => Promise<Resultado>
  enviarMensaje: (salaId: string, texto: string) => Promise<Resultado>
  hacerMatch: (perfilId: string) => Promise<Resultado<string>>
  contactarAlerta: (alertaId: string) => Promise<Resultado<string>>
  /** Usuarios con cartel «Therianfóbico» leídos de la base (solo Administrador, modo Supabase); `null` en local. */
  fobicosRemotos: { id: string; nombre: string }[] | null
  marcarNotificacionesLeidas: () => Promise<void>
  reportarProblema: (categoria: CategoriaReporte, detalle: string) => Promise<Resultado>
  actualizarDiccionario: (palabras: string[]) => Promise<Resultado>
  quitarEtiquetaTherianfobico: (objetivoId: string) => Promise<Resultado>
  activarPatita: (activo: boolean) => Promise<Resultado>
  /** Perfiles de Descubrir leídos de la base (modo Supabase); `null` en local (se usan los mock). */
  perfilesRemotos: Perfil[] | null
  descartarPerfil: (perfilId: string) => Promise<Resultado>
  reiniciarDescubrir: () => Promise<Resultado>
  cambiarClave: (actual: string, nueva: string) => Promise<Resultado>
  /** Acceso social real (modo Supabase): redirige al proveedor. Devuelve el error, o `null` si se está redirigiendo. */
  loginSocial: (proveedor: ProveedorOAuth) => Promise<string | null>
  /** Cuenta creada por OAuth sin fecha de nacimiento: hay que completarla antes de usar la app. */
  requiereCompletarCuenta: boolean
  completarCuenta: (birthDate: string, esTherian: boolean) => Promise<string | null>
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
