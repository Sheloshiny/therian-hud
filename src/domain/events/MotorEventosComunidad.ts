import type { Notificacion, RegistroAuditoria, Respuesta } from '../../data'
import type { IRepositorioDB } from '../tipos'

export type EventoComunidad =
  | { tipo: 'insulto-detectado'; autorId: string; autor: string; contexto: string; extracto: string }
  | { tipo: 'encuentro-creado'; titulo: string; creadorId: string; privado: boolean }
  | { tipo: 'match'; usuarioId: string; perfilNombre: string }
  | { tipo: 'mensaje'; para: string; deNombre: string }
  | { tipo: 'perdido-comentario'; alertaNombre: string; autor: string; destinatarioId: string }
  | { tipo: 'perdido-contacto'; alertaNombre: string; autor: string; destinatarioId: string }
  | { tipo: 'rsvp'; titulo: string; autor: string; resp: Respuesta; destinatarioId: string }
  | { tipo: 'etiqueta-quitada'; usuarioId: string; adminNombre: string }
  | { tipo: 'diccionario-actualizado'; adminNombre: string }
  | { tipo: 'sala-creada'; nombre: string; creadorId: string; privado: boolean }
  | { tipo: 'problema-reportado'; autor: string; categoria: string }

export interface ISuscriptorComunidad {
  alRecibirEvento(evento: EventoComunidad): void
}

/** Observer: emite eventos de comunidad a quienes se suscriben, sin acoplar los servicios. */
export class MotorEventosComunidad {
  private readonly suscriptores: ISuscriptorComunidad[] = []

  suscribir(s: ISuscriptorComunidad): void {
    this.suscriptores.push(s)
  }

  emitir(evento: EventoComunidad): void {
    this.suscriptores.forEach((s) => s.alRecibirEvento(evento))
  }
}

const id = () => Math.random().toString(36).slice(2, 10)

const RSVP_TXT: Record<Respuesta, string> = { asistire: 'va a asistir', 'tal-vez': 'quizás asista', 'no-puedo': 'no puede asistir' }

/** Alimenta la Campana de Notificaciones (sin sonido). */
export class SuscriptorNotificaciones implements ISuscriptorComunidad {
  private readonly repo: IRepositorioDB

  constructor(repo: IRepositorioDB) {
    this.repo = repo
  }

  private agregar(n: Omit<Notificacion, 'id' | 'ts' | 'leidaPor'>): void {
    const nueva: Notificacion = { ...n, id: id(), ts: Date.now(), leidaPor: [] }
    this.repo.mutar((d) => ({ ...d, notificaciones: [nueva, ...d.notificaciones].slice(0, 80) }))
  }

  alRecibirEvento(e: EventoComunidad): void {
    switch (e.tipo) {
      case 'encuentro-creado':
        this.agregar({ para: '*', excluirId: e.creadorId, soloTherian: true, soloPrivado: e.privado, tipo: 'encuentro', texto: `Nuevo encuentro disponible: ${e.titulo}` })
        break
      case 'match':
        this.agregar({ para: e.usuarioId, tipo: 'match', texto: `¡Hiciste match con ${e.perfilNombre}!` })
        break
      case 'mensaje':
        this.agregar({ para: e.para, tipo: 'mensaje', texto: `${e.deNombre} te escribió un mensaje` })
        break
      case 'perdido-comentario':
        this.agregar({ para: e.destinatarioId, tipo: 'perdido', texto: `${e.autor} comentó en la alerta de ${e.alertaNombre}` })
        break
      case 'perdido-contacto':
        this.agregar({ para: e.destinatarioId, tipo: 'perdido', texto: `${e.autor} quiere contactarte por ${e.alertaNombre}` })
        break
      case 'rsvp':
        this.agregar({ para: e.destinatarioId, tipo: 'rsvp', texto: `${e.autor} ${RSVP_TXT[e.resp]} a «${e.titulo}»` })
        break
      case 'insulto-detectado':
        this.agregar({ para: e.autorId, tipo: 'moderacion', texto: 'Tu mensaje fue bloqueado y se te asignó el cartel «Therianfóbico»' })
        this.agregar({ para: 'admins', tipo: 'moderacion', texto: `${e.autor} fue marcado como Therianfóbico (${e.contexto})` })
        break
      case 'etiqueta-quitada':
        this.agregar({ para: e.usuarioId, tipo: 'moderacion', texto: `${e.adminNombre} te quitó el cartel «Therianfóbico»` })
        break
      case 'sala-creada':
        this.agregar({ para: '*', excluirId: e.creadorId, soloTherian: true, soloPrivado: e.privado, tipo: 'encuentro', texto: `Nueva sala disponible: ${e.nombre}` })
        break
      case 'problema-reportado':
        this.agregar({ para: 'admins', tipo: 'moderacion', texto: `${e.autor} reportó un problema (${e.categoria})` })
        break
      case 'diccionario-actualizado':
        this.agregar({ para: 'admins', tipo: 'moderacion', texto: `${e.adminNombre} actualizó el diccionario de palabras prohibidas` })
        break
    }
  }
}

/** Marca públicamente con el cartel «Therianfóbico» al autor del insulto. */
export class SuscriptorBadgeTherianfobico implements ISuscriptorComunidad {
  private readonly repo: IRepositorioDB

  constructor(repo: IRepositorioDB) {
    this.repo = repo
  }

  alRecibirEvento(e: EventoComunidad): void {
    if (e.tipo === 'insulto-detectado') {
      this.repo.mutar((d) => ({ ...d, users: d.users.map((u) => (u.id === e.autorId ? { ...u, fobico: true } : u)) }))
    } else if (e.tipo === 'etiqueta-quitada') {
      this.repo.mutar((d) => ({ ...d, users: d.users.map((u) => (u.id === e.usuarioId ? { ...u, fobico: false } : u)) }))
    }
  }
}

/** Deja un registro de auditoría visible solo para el Administrador. */
export class SuscriptorAuditoriaAdmin implements ISuscriptorComunidad {
  private readonly repo: IRepositorioDB

  constructor(repo: IRepositorioDB) {
    this.repo = repo
  }

  alRecibirEvento(e: EventoComunidad): void {
    if (e.tipo !== 'insulto-detectado') return
    const reg: RegistroAuditoria = { id: id(), ts: Date.now(), autorId: e.autorId, autor: e.autor, contexto: e.contexto, extracto: e.extracto.slice(0, 80) }
    this.repo.mutar((d) => ({ ...d, auditoria: [reg, ...d.auditoria].slice(0, 50) }))
  }
}
