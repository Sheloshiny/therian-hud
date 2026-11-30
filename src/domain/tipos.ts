import type { CategoriaReporte, DB, Respuesta, User } from '../data'

/** Resultado explícito de una operación de dominio (sin excepciones para flujos esperables). */
export type Resultado<T = void> = { ok: true; valor: T } | { ok: false; motivo: string }
export const ok = <T = void>(valor?: T): Resultado<T> => ({ ok: true, valor: valor as T })
export const fallo = <T = void>(motivo: string): Resultado<T> => ({ ok: false, motivo })

export interface ResultadoFiltro {
  permitido: boolean
  palabra?: string
}

export interface IFiltroLenguaje {
  evaluar(texto: string): ResultadoFiltro
}

export interface IGatewayPersistencia {
  leer<T>(clave: string): T | null
  guardar<T>(clave: string, valor: T): void
  borrar(clave: string): void
}

export interface IRepositorioDB {
  leer(): DB
  mutar(fn: (d: DB) => DB): void
  reemplazar(d: DB): void
  suscribir(cb: () => void): () => void
}

export interface IRepositorioDiccionario {
  palabras(): string[]
  guardar(palabras: string[]): void
}

export interface IServicioMapa {
  /** URL embebible de OpenStreetMap (sin API keys) centrada en la ciudad. */
  urlEmbed(ciudad: string): string | null
  /** Enlace para abrir el mapa completo. */
  urlEnlace(ciudad: string): string | null
}

export interface Permisos {
  encuentros: boolean
  chatGrupal: boolean
  patita: boolean
  admin: boolean
}

export type ContextoModeracion = 'chat' | 'perdido' | 'publicacion'

/** Campos opcionales que comparten salas, encuentros virtuales y presenciales creados desde Social. */
export interface DatosComunes {
  descripcion?: string
  /** Vacío = abierta a todas las especies. */
  especies?: string[]
  etiqueta?: string
  capacidad?: number
  /** Privada del Modo Patita +18 (solo mayores de 18). Si no se indica, la define el Modo Patita del autor. */
  privado?: boolean
}
export interface DatosVirtual extends DatosComunes {
  titulo: string
  cuando: string
  modalidad: 'Amoroso' | 'Manada / Amigos'
  actividades: string[]
}
export interface DatosPresencial extends DatosComunes {
  titulo: string
  lugar: string
  ciudad: string
  fecha: string
  hora: string
  salaId?: string
}
export interface DatosSala extends DatosComunes {
  nombre: string
}
export interface DatosAlerta {
  nombre: string
  descripcion: string
  zona: string
  recompensa: string
  reportaRol: 'Dueño' | 'Amigo'
  estado: 'Perdido' | 'Avistado' | 'Encontrado'
}

/** Contrato que implementan el servicio real y su Proxy de seguridad. */
export interface IServicioComunidad {
  permisos(u: User): Permisos
  crearEncuentroVirtual(u: User, d: DatosVirtual): Resultado<string>
  crearEncuentroPresencial(u: User, d: DatosPresencial): Resultado<string>
  alternarVirtual(u: User, id: string): Resultado
  responderRSVP(u: User, presencialId: string, r: Respuesta): Resultado
  publicarAlerta(u: User, d: DatosAlerta): Resultado<string>
  cambiarEstadoAlerta(u: User, id: string, estado: DatosAlerta['estado']): Resultado
  comentarAlerta(u: User, id: string, texto: string): Resultado
  contactarAlerta(u: User, id: string): Resultado<string>
  crearSala(u: User, d: DatosSala): Resultado<string>
  /** Une o saca al usuario de una sala compartida. */
  alternarSala(u: User, salaId: string): Resultado
  reportarProblema(u: User, categoria: CategoriaReporte, detalle: string): Resultado
  hacerMatch(u: User, perfilId: string): Resultado<string>
  descartarPerfil(u: User, perfilId: string): Resultado
  enviarMensaje(u: User, salaId: string, texto: string): Resultado
  activarPatita(u: User, activo: boolean): Resultado
  quitarEtiquetaTherianfobico(admin: User, objetivoId: string): Resultado
  actualizarDiccionario(admin: User, palabras: string[]): Resultado
  marcarNotificacionesLeidas(u: User): void
}
