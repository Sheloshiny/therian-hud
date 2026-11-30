import type { Respuesta, User } from '../../data'
import type { MotorEventosComunidad } from '../events/MotorEventosComunidad'
import type { CreadorAlertaPerdido, CreadorEncuentro } from '../publications/CreadorPublicacion'
import { fallo, ok, type DatosAlerta, type DatosPresencial, type DatosVirtual, type IFiltroLenguaje, type IRepositorioDB, type Resultado } from '../tipos'
import type { ServicioChat } from './ServicioChat'
import type { ServicioModeracion } from './ServicioModeracion'

const nuevoId = () => Math.random().toString(36).slice(2, 9)

export class ServicioPublicaciones {
  private readonly repo: IRepositorioDB
  private readonly motor: MotorEventosComunidad
  private readonly filtro: IFiltroLenguaje
  private readonly moderacion: ServicioModeracion
  private readonly chat: ServicioChat
  private readonly creadorEncuentro: CreadorEncuentro
  private readonly creadorAlerta: CreadorAlertaPerdido

  constructor(repo: IRepositorioDB, motor: MotorEventosComunidad, filtro: IFiltroLenguaje, moderacion: ServicioModeracion, chat: ServicioChat, creadorEncuentro: CreadorEncuentro, creadorAlerta: CreadorAlertaPerdido) {
    this.repo = repo
    this.motor = motor
    this.filtro = filtro
    this.moderacion = moderacion
    this.chat = chat
    this.creadorEncuentro = creadorEncuentro
    this.creadorAlerta = creadorAlerta
  }

  crearVirtual(u: User, d: DatosVirtual): Resultado<string> {
    if (!d.titulo.trim() || !d.cuando.trim()) return fallo('Poné un título y cuándo es.')
    if (d.privado && u.edad < 18) return fallo('Los encuentros privados del Modo Patita son solo para mayores de 18.')
    if (d.actividades.length === 0) return fallo('Elegí al menos una actividad.')
    const r = this.creadorEncuentro.procesarYPublicar({ tipo: 'virtual', ...d }, u, this.filtro)
    if (!r.ok) return this.moderacion.reportar(u, `${d.titulo} ${d.cuando}`, 'publicacion') as Resultado<string>
    const p = r.publicacion
    if (p.tipo !== 'virtual') return fallo('Tipo de encuentro inesperado.')
    this.repo.mutar((db) => ({ ...db, virtuales: [p, ...db.virtuales] }))
    this.motor.emitir({ tipo: 'encuentro-creado', titulo: p.titulo, creadorId: u.id, privado: p.privado })
    return ok(p.id)
  }

  crearPresencial(u: User, d: DatosPresencial): Resultado<string> {
    if (!d.titulo.trim() || !d.lugar.trim() || !d.fecha || !d.hora) return fallo('Completá título, lugar, fecha y hora.')
    if (d.privado && u.edad < 18) return fallo('Los encuentros privados del Modo Patita son solo para mayores de 18.')
    const r = this.creadorEncuentro.procesarYPublicar({ tipo: 'presencial', ...d }, u, this.filtro)
    if (!r.ok) return this.moderacion.reportar(u, `${d.titulo} ${d.lugar}`, 'publicacion') as Resultado<string>
    const p = r.publicacion
    if (p.tipo !== 'presencial') return fallo('Tipo de encuentro inesperado.')
    this.repo.mutar((db) => ({ ...db, presenciales: [p, ...db.presenciales] }))
    if (d.salaId) this.chat.agregarMensaje(d.salaId, { id: nuevoId(), autor: u.nombre, autorId: u.id, texto: '', presencialId: p.id })
    this.motor.emitir({ tipo: 'encuentro-creado', titulo: p.titulo, creadorId: u.id, privado: p.privado })
    return ok(p.id)
  }

  alternarVirtual(u: User, id: string): Resultado {
    const v = this.repo.leer().virtuales.find((x) => x.id === id)
    if (v && !v.miembros.includes(u.nombre)) {
      if (v.especies?.length && !u.therians.some((t) => t.especies.some((e) => v.especies?.includes(e)))) return fallo(`Este encuentro es para: ${v.especies.join(', ')}.`)
      if (v.capacidad && v.miembros.length >= v.capacidad) return fallo('El encuentro está completo.')
    }
    this.repo.mutar((db) => ({
      ...db,
      virtuales: db.virtuales.map((v) =>
        v.id !== id ? v : { ...v, miembros: v.miembros.includes(u.nombre) ? v.miembros.filter((m) => m !== u.nombre) : [...v.miembros, u.nombre] },
      ),
    }))
    return ok()
  }

  responderRSVP(u: User, presencialId: string, resp: Respuesta): Resultado {
    const p = this.repo.leer().presenciales.find((x) => x.id === presencialId)
    if (!p) return fallo('El encuentro ya no existe.')
    this.repo.mutar((db) => ({
      ...db,
      presenciales: db.presenciales.map((x) => (x.id === presencialId ? { ...x, rsvp: { ...x.rsvp, [u.id]: { nombre: u.nombre, resp } } } : x)),
    }))
    if (p.creadorId !== u.id) this.motor.emitir({ tipo: 'rsvp', titulo: p.titulo, autor: u.nombre, resp, destinatarioId: p.creadorId })
    return ok()
  }

  publicarAlerta(u: User, d: DatosAlerta): Resultado<string> {
    if (!d.nombre.trim() || !d.descripcion.trim() || !d.zona.trim()) return fallo('Completá nombre, descripción y última zona vista.')
    const r = this.creadorAlerta.procesarYPublicar(d, u, this.filtro)
    if (!r.ok) return this.moderacion.reportar(u, `${d.nombre} ${d.descripcion}`, 'perdido') as Resultado<string>
    this.repo.mutar((db) => ({ ...db, perdidos: [r.publicacion, ...db.perdidos] }))
    return ok(r.publicacion.id)
  }

  cambiarEstadoAlerta(u: User, id: string, estado: DatosAlerta['estado']): Resultado {
    const a = this.repo.leer().perdidos.find((x) => x.id === id)
    if (!a) return fallo('La alerta ya no existe.')
    if (a.creadorId !== u.id && u.rol !== 'admin') return fallo('Solo quien publicó la alerta puede cambiar su estado.')
    this.repo.mutar((db) => ({ ...db, perdidos: db.perdidos.map((x) => (x.id === id ? { ...x, estado } : x)) }))
    return ok()
  }

  comentarAlerta(u: User, id: string, texto: string): Resultado {
    const t = texto.trim()
    if (!t) return fallo('Escribí un comentario.')
    const a = this.repo.leer().perdidos.find((x) => x.id === id)
    if (!a) return fallo('La alerta ya no existe.')
    const m = this.moderacion.verificar(u, t, 'perdido')
    if (!m.ok) return m
    this.repo.mutar((db) => ({
      ...db,
      perdidos: db.perdidos.map((x) => (x.id === id ? { ...x, comentarios: [...x.comentarios, { id: nuevoId(), autorId: u.id, autor: u.nombre, texto: t, createdAt: new Date().toISOString() }] } : x)),
    }))
    if (a.creadorId !== u.id) this.motor.emitir({ tipo: 'perdido-comentario', alertaNombre: a.nombre, autor: u.nombre, destinatarioId: a.creadorId })
    return ok()
  }
}
