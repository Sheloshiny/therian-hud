import type { CategoriaReporte, Respuesta, User } from '../../data'
import { ErrorPerfil, PerfilTherianBuilder } from '../profiles/PerfilTherianBuilder'
import { fallo, ok, type DatosAlerta, type DatosPresencial, type DatosSala, type DatosVirtual, type IRepositorioDB, type IServicioComunidad, type Permisos, type Resultado } from '../tipos'
import type { ServicioChat } from './ServicioChat'
import type { ServicioModeracion } from './ServicioModeracion'
import type { ServicioPublicaciones } from './ServicioPublicaciones'

/** Servicio real (sin barreras de seguridad: esas las aplica ProxySeguridadComunidad). */
export class ServicioComunidad implements IServicioComunidad {
  private readonly repo: IRepositorioDB
  private readonly publicaciones: ServicioPublicaciones
  private readonly chat: ServicioChat
  private readonly moderacion: ServicioModeracion

  constructor(repo: IRepositorioDB, publicaciones: ServicioPublicaciones, chat: ServicioChat, moderacion: ServicioModeracion) {
    this.repo = repo
    this.publicaciones = publicaciones
    this.chat = chat
    this.moderacion = moderacion
  }

  permisos(): Permisos {
    return { encuentros: true, chatGrupal: true, patita: true, admin: true }
  }
  crearEncuentroVirtual(u: User, d: DatosVirtual): Resultado<string> { return this.publicaciones.crearVirtual(u, d) }
  crearEncuentroPresencial(u: User, d: DatosPresencial): Resultado<string> { return this.publicaciones.crearPresencial(u, d) }
  alternarVirtual(u: User, id: string): Resultado { return this.publicaciones.alternarVirtual(u, id) }
  responderRSVP(u: User, id: string, r: Respuesta): Resultado { return this.publicaciones.responderRSVP(u, id, r) }
  publicarAlerta(u: User, d: DatosAlerta): Resultado<string> { return this.publicaciones.publicarAlerta(u, d) }
  cambiarEstadoAlerta(u: User, id: string, e: DatosAlerta['estado']): Resultado { return this.publicaciones.cambiarEstadoAlerta(u, id, e) }
  comentarAlerta(u: User, id: string, t: string): Resultado { return this.publicaciones.comentarAlerta(u, id, t) }
  contactarAlerta(u: User, id: string): Resultado<string> { return this.chat.contactarAlerta(u, id) }
  crearSala(u: User, d: DatosSala): Resultado<string> { return this.chat.crearSala(u, d) }
  alternarSala(u: User, salaId: string): Resultado { return this.chat.alternarSala(u, salaId) }
  reportarProblema(u: User, c: CategoriaReporte, d: string): Resultado { return this.moderacion.reportarProblema(u, c, d) }
  hacerMatch(u: User, perfilId: string): Resultado<string> { return this.chat.hacerMatch(u, perfilId) }
  descartarPerfil(u: User, perfilId: string): Resultado { this.chat.marcarVisto(u, perfilId); return ok() }
  enviarMensaje(u: User, salaId: string, t: string): Resultado { return this.chat.enviarMensaje(u, salaId, t) }
  quitarEtiquetaTherianfobico(admin: User, id: string): Resultado { return this.moderacion.quitarEtiqueta(admin, id) }
  actualizarDiccionario(admin: User, p: string[]): Resultado { return this.moderacion.actualizarDiccionario(admin, p) }

  activarPatita(u: User, activo: boolean): Resultado {
    try {
      const actualizado = PerfilTherianBuilder.desde(u).patita(activo).build()
      this.repo.mutar((d) => ({ ...d, users: d.users.map((x) => (x.id === u.id ? actualizado : x)) }))
      return ok()
    } catch (e) {
      return fallo(e instanceof ErrorPerfil ? e.message : 'No se pudo cambiar el modo Patita.')
    }
  }

  marcarNotificacionesLeidas(u: User): void {
    this.repo.mutar((d) => ({
      ...d,
      notificaciones: d.notificaciones.map((n) => (n.leidaPor.includes(u.id) ? n : { ...n, leidaPor: [...n.leidaPor, u.id] })),
    }))
  }
}
