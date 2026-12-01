import type { AlertaTherianPerdido, CategoriaReporte, Notificacion, Perfil, Presencial, RegistroAuditoria, ReporteProblema, Respuesta, Sala, User, Virtual } from '../../data'
import type { ProveedorOAuth } from '../adapters/OAuthProviderAdapter'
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
  /**
   * Acceso social real: redirige al proveedor y vuelve a la app con la sesión (la recupera `restaurar`).
   * Resuelve con error si el proveedor no está habilitado; si todo sale bien, la página se va antes de resolver.
   */
  iniciarConProveedor(proveedor: ProveedorOAuth): Promise<Resultado>
  /** Cuentas creadas por OAuth llegan sin fecha de nacimiento: se completa una sola vez (y si es therian). */
  completarCuenta(birthDate: string, esTherian: boolean): Promise<Resultado>
  refrescarUsuario(id: string, email: string): Promise<Resultado<User>>
  /** Guarda en la base los campos cambiados del perfil (`actual` ya trae el patch aplicado). */
  guardarPerfil(actual: User, patch: Partial<User>): Promise<Resultado>
  /** Verifica la clave actual y la reemplaza. */
  cambiarClave(email: string, actual: string, nueva: string): Promise<Resultado>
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

/** La Campana. Local (`db.notificaciones`) o remota (`v_notificaciones`). */
export interface IServicioNotificaciones {
  listar(uid: string): Promise<Resultado<Notificacion[]>>
  marcarLeidas(u: User): Promise<Resultado>
  suscribir(alCambiar: () => void): () => void
}

/** Datos de administración que solo lee el rol Administrador. */
export interface DatosAdmin {
  palabras: string[]
  auditoria: RegistroAuditoria[]
  reportes: ReporteProblema[]
  /** Usuarios con el cartel «Therianfóbico». */
  fobicos: { id: string; nombre: string }[]
}

/** Moderación, soporte y Modo Patita. Local (`ControlAccesoLocal`) o remoto (RPC de Supabase). */
export interface IServicioSoporte {
  /** Solo para Administrador; en local devuelve `null` (la UI lee `db`). */
  cargarAdmin(): Promise<Resultado<DatosAdmin | null>>
  reportarProblema(u: User, categoria: CategoriaReporte, detalle: string): Promise<Resultado>
  actualizarDiccionario(admin: User, palabras: string[]): Promise<Resultado>
  quitarEtiquetaTherianfobico(admin: User, objetivoId: string): Promise<Resultado>
  activarPatita(u: User, activo: boolean): Promise<Resultado>
  suscribirAdmin(alCambiar: () => void): () => void
}

/** Mazo de Descubrir. Local (`PERFILES` + `db.vistos`) o remoto (`perfiles_descubrir` + `descubrir_acciones`). */
export interface IServicioDescubrir {
  /** `null` en modo local (la pantalla usa los perfiles mock y `db.vistos`). */
  listar(): Promise<Resultado<{ perfiles: Perfil[]; vistos: string[] } | null>>
  descartar(u: User, perfilId: string): Promise<Resultado>
  /** Vuelve a mostrar los perfiles ya vistos. */
  reiniciar(u: User): Promise<Resultado>
  suscribir(alCambiar: () => void): () => void
}
