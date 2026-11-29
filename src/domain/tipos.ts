import type { DB, Respuesta, User } from '../data'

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

export interface DatosVirtual {
  titulo: string
  cuando: string
  modalidad: 'Amoroso' | 'Manada / Amigos'
  actividades: string[]
}
export interface DatosPresencial {
  titulo: string
  lugar: string
  ciudad: string
  fecha: string
  hora: string
  salaId?: string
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
  hacerMatch(u: User, perfilId: string): Resultado<string>
  descartarPerfil(u: User, perfilId: string): Resultado
  enviarMensaje(u: User, salaId: string, texto: string): Resultado
  activarPatita(u: User, activo: boolean): Resultado
  quitarEtiquetaTherianfobico(admin: User, objetivoId: string): Resultado
  actualizarDiccionario(admin: User, palabras: string[]): Resultado
  marcarNotificacionesLeidas(u: User): void
}
