import type { AlertaTherianPerdido, Presencial, Respuesta, User, Virtual } from '../../data'
import type { DatosAlerta, DatosPresencial, DatosVirtual, Resultado } from '../tipos'

export interface ResultadoRegistro {
  /** `null` cuando el proyecto exige confirmar el correo antes de iniciar sesión. */
  usuario: User | null
  /** Mensaje para mostrar (confirmación pendiente o pasos del perfil que no se pudieron guardar). */
  aviso?: string
}

/** Autenticación real contra `supabase.auth`. Solo existe en modo Supabase. */
export interface IServicioAuth {
  restaurar(): Promise<Resultado<User | null>>
  iniciarSesion(email: string, clave: string): Promise<Resultado<User>>
  registrar(u: User): Promise<Resultado<ResultadoRegistro>>
  cerrarSesion(): Promise<Resultado>
  refrescarUsuario(id: string, email: string): Promise<Resultado<User>>
  /** Avisa cuando la sesión de Supabase se cierra o vence. Devuelve la baja de la suscripción. */
  alCerrarSesion(cb: () => void): () => void
}

/** Alertas de therians perdidos. Local (localStorage) o remoto (RPC de Supabase). */
export interface IServicioAlertas {
  listar(): Promise<Resultado<AlertaTherianPerdido[]>>
  publicar(u: User, d: DatosAlerta): Promise<Resultado<string>>
  cambiarEstado(u: User, id: string, estado: DatosAlerta['estado']): Promise<Resultado>
  comentar(u: User, id: string, texto: string): Promise<Resultado>
  /** Tiempo real: avisa cuando cambia algo. Devuelve la baja de la suscripción. */
  suscribir(alCambiar: () => void): () => void
}

/** Encuentros virtuales y presenciales (con RSVP). Local o remoto (RPC de Supabase). */
export interface IServicioEncuentros {
  listar(): Promise<Resultado<{ virtuales: Virtual[]; presenciales: Presencial[] }>>
  crearVirtual(u: User, d: DatosVirtual): Promise<Resultado<string>>
  crearPresencial(u: User, d: DatosPresencial): Promise<Resultado<string>>
  alternarVirtual(u: User, id: string): Promise<Resultado>
  responderRSVP(u: User, id: string, r: Respuesta): Promise<Resultado>
  /** Tiempo real: avisa cuando cambia algo. Devuelve la baja de la suscripción. */
  suscribir(alCambiar: () => void): () => void
}
