import type { AlertaTherianPerdido, Presencial, Respuesta, Sala, User, Virtual } from '../../data'
import type { DatosAlerta, DatosPresencial, DatosSala, DatosVirtual, Resultado } from '../tipos'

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

/** Salas y mensajes (chat 1 a 1 y grupal). Local o remoto (RPC de Supabase). */
export interface IServicioChat {
  /** `uid` es quien mira: los 1 a 1 se le muestran como propios. */
  listar(uid: string): Promise<Resultado<Sala[]>>
  crearSala(u: User, d: DatosSala): Promise<Resultado<string>>
  alternarSala(u: User, salaId: string): Promise<Resultado>
  enviarMensaje(u: User, salaId: string, texto: string): Promise<Resultado>
  /** Abre (o reutiliza) el 1 a 1 de un match; devuelve el id de la sala. */
  hacerMatch(u: User, perfilId: string): Promise<Resultado<string>>
  /** Abre (o reutiliza) el 1 a 1 con quien publicó una alerta; devuelve el id de la sala. */
  contactarAlerta(u: User, alertaId: string): Promise<Resultado<string>>
  suscribir(alCambiar: () => void): () => void
}
