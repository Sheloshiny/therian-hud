import { PERFILES, type Mensaje, type Sala, type User } from '../../data'
import type { MotorEventosComunidad } from '../events/MotorEventosComunidad'
import type { CreadorSala } from '../publications/CreadorPublicacion'
import { fallo, ok, type DatosSala, type IFiltroLenguaje, type IRepositorioDB, type Resultado } from '../tipos'
import type { ServicioModeracion } from './ServicioModeracion'

const RESPUESTAS = ['¡Me encanta la idea!', 'Jajaja dale, contá más.', 'Yo me sumo seguro.', '¿Y si nos juntamos este finde?']
const nuevoId = () => Math.random().toString(36).slice(2, 9)

export class ServicioChat {
  private readonly repo: IRepositorioDB
  private readonly motor: MotorEventosComunidad
  private readonly moderacion: ServicioModeracion
  private readonly creadorSala: CreadorSala
  private readonly filtro: IFiltroLenguaje

  constructor(repo: IRepositorioDB, motor: MotorEventosComunidad, moderacion: ServicioModeracion, creadorSala: CreadorSala, filtro: IFiltroLenguaje) {
    this.repo = repo
    this.motor = motor
    this.moderacion = moderacion
    this.creadorSala = creadorSala
    this.filtro = filtro
  }

  /** Crea una sala grupal compartida (Factory Method + Observer) y avisa a los demás therians. */
  crearSala(u: User, d: DatosSala): Resultado<string> {
    if (!d.nombre.trim()) return fallo('Poné un nombre para la sala.')
    if (d.nombre.trim().length > 40) return fallo('El nombre puede tener hasta 40 caracteres.')
    if (d.privado && u.edad < 18) return fallo('Las salas privadas del Modo Patita son solo para mayores de 18.')
    const r = this.creadorSala.procesarYPublicar(d, u, this.filtro)
    if (!r.ok) return this.moderacion.reportar(u, `${d.nombre} ${d.descripcion ?? ''}`, 'publicacion') as Resultado<string>
    const s = r.publicacion
    this.repo.mutar((db) => ({ ...db, salas: [s, ...db.salas] }))
    this.motor.emitir({ tipo: 'sala-creada', nombre: s.nombre, creadorId: u.id, privado: !!s.privado })
    return ok(s.id)
  }

  /** Unirse o salir de una sala compartida (respeta especies y capacidad). */
  alternarSala(u: User, salaId: string): Resultado {
    const s = this.repo.leer().salas.find((x) => x.id === salaId && x.compartida)
    if (!s) return fallo('La sala ya no existe.')
    const miembros = s.miembros ?? []
    const dentro = miembros.includes(u.id)
    if (!dentro) {
      if (s.especies?.length && !u.therians.some((t) => t.especies.some((e) => s.especies?.includes(e)))) return fallo(`Esta sala es para: ${s.especies.join(', ')}.`)
      if (s.capacidad && miembros.length >= s.capacidad) return fallo('La sala está completa.')
      if (s.privado && u.edad < 18) return fallo('Bloqueado: tenés que ser mayor de 18 años para entrar a salas del Modo Patita.')
    }
    this.repo.mutar((db) => ({
      ...db,
      salas: db.salas.map((x) => (x.id === salaId ? { ...x, miembros: dentro ? miembros.filter((m) => m !== u.id) : [...miembros, u.id] } : x)),
    }))
    return ok()
  }

  agregarMensaje(salaId: string, m: Mensaje): void {
    this.repo.mutar((d) => ({ ...d, salas: d.salas.map((s) => (s.id === salaId ? { ...s, mensajes: [...s.mensajes, m] } : s)) }))
  }

  enviarMensaje(u: User, salaId: string, texto: string): Resultado {
    const t = texto.trim()
    if (!t) return fallo('Escribí un mensaje.')
    const sala = this.repo.leer().salas.find((s) => s.id === salaId && (s.compartida ? !!s.miembros?.includes(u.id) : s.owner === u.id))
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
