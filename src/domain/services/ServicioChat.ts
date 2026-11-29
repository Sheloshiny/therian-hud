import { PERFILES, type Mensaje, type Sala, type User } from '../../data'
import type { MotorEventosComunidad } from '../events/MotorEventosComunidad'
import { fallo, ok, type IRepositorioDB, type Resultado } from '../tipos'
import type { ServicioModeracion } from './ServicioModeracion'

const RESPUESTAS = ['¡Me encanta la idea!', 'Jajaja dale, contá más.', 'Yo me sumo seguro.', '¿Y si nos juntamos este finde?']
const nuevoId = () => Math.random().toString(36).slice(2, 9)

export class ServicioChat {
  private readonly repo: IRepositorioDB
  private readonly motor: MotorEventosComunidad
  private readonly moderacion: ServicioModeracion

  constructor(repo: IRepositorioDB, motor: MotorEventosComunidad, moderacion: ServicioModeracion) {
    this.repo = repo
    this.motor = motor
    this.moderacion = moderacion
  }

  agregarMensaje(salaId: string, m: Mensaje): void {
    this.repo.mutar((d) => ({ ...d, salas: d.salas.map((s) => (s.id === salaId ? { ...s, mensajes: [...s.mensajes, m] } : s)) }))
  }

  enviarMensaje(u: User, salaId: string, texto: string): Resultado {
    const t = texto.trim()
    if (!t) return fallo('Escribí un mensaje.')
    const sala = this.repo.leer().salas.find((s) => s.id === salaId && s.owner === u.id)
    if (!sala) return fallo('La conversación no existe.')
    const r = this.moderacion.verificar(u, t, 'chat')
    if (!r.ok) return r
    this.agregarMensaje(salaId, { id: nuevoId(), autor: u.nombre, autorId: u.id, texto: t })
    if (sala.tipo === '1a1') this.simularRespuesta(u, sala)
    return ok()
  }

  private simularRespuesta(u: User, sala: Sala): void {
    setTimeout(() => {
      this.agregarMensaje(sala.id, { id: nuevoId(), autor: sala.nombre, texto: RESPUESTAS[Math.floor(Math.random() * RESPUESTAS.length)] })
      this.motor.emitir({ tipo: 'mensaje', para: u.id, deNombre: sala.nombre })
    }, 900)
  }

  /** Abre (o reutiliza) un chat 1 a 1 y devuelve su id. Disponible para todos, también No-Therian. */
  abrir1a1(u: User, salaId: string, nombre: string, sub: string, saludo: string): string {
    this.repo.mutar((d) =>
      d.salas.some((s) => s.id === salaId)
        ? d
        : { ...d, salas: [...d.salas, { id: salaId, owner: u.id, tipo: '1a1', nombre, sub, mensajes: [{ id: nuevoId(), autor: nombre, texto: saludo }] }] },
    )
    return salaId
  }

  hacerMatch(u: User, perfilId: string): Resultado<string> {
    const p = PERFILES.find((x) => x.id === perfilId)
    if (!p) return fallo('Ese perfil ya no está disponible.')
    const salaId = this.abrir1a1(u, `${u.id}-m-${p.id}`, p.nombre, `Match · ${p.esTherian ? p.especies.join(' + ') : 'No-Therian'}`, '¡Hicimos match! Contame un poco de vos.')
    this.marcarVisto(u, perfilId)
    this.motor.emitir({ tipo: 'match', usuarioId: u.id, perfilNombre: p.nombre })
    return ok(salaId)
  }

  marcarVisto(u: User, perfilId: string): void {
    this.repo.mutar((d) => ({ ...d, vistos: { ...d.vistos, [u.id]: [...(d.vistos[u.id] ?? []), perfilId] } }))
  }

  /** «Contactar» en una alerta de Perdidos: chat 1 a 1 con quien publicó. */
  contactarAlerta(u: User, alertaId: string): Resultado<string> {
    const a = this.repo.leer().perdidos.find((x) => x.id === alertaId)
    if (!a) return fallo('La alerta ya no existe.')
    if (a.creadorId === u.id) return fallo('Es tu propia alerta.')
    const salaId = this.abrir1a1(u, `${u.id}-p-${a.id}`, a.creador, `Alerta · ${a.nombre}`, `Hola, te escribo por la alerta de ${a.nombre}. ¿Necesitás ayuda?`)
    this.motor.emitir({ tipo: 'perdido-contacto', alertaNombre: a.nombre, autor: u.nombre, destinatarioId: a.creadorId })
    return ok(salaId)
  }
}
