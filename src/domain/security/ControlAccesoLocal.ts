import type { CategoriaReporte, Respuesta, User } from '../../data'
import { calcularEdad } from '../profiles/edad'
import { puedeActivarPatita } from '../profiles/modoPatita'
import { fallo, type DatosAlerta, type DatosPresencial, type DatosSala, type DatosVirtual, type IRepositorioDB, type IServicioComunidad, type Permisos, type Resultado } from '../tipos'

const SOLO_THERIANS = 'Los encuentros virtuales y de manada son solo para therians.'
const SOLO_THERIANS_SALAS = 'Las salas y encuentros de manada son exclusivos para therians. Tu chat 1 a 1 sigue disponible.'
const SOLO_ADMIN = 'Esta acción es exclusiva del rol Administrador.'

/**
 * Control de acceso local: guardia simple del modo demo/offline (no es un patrón Proxy).
 * Envuelve al servicio real y valida las reglas de negocio antes de delegar, con mensajes claros y sin red.
 * **En producción (modo Supabase) la seguridad la ejercen RLS y las RPC de PostgreSQL** (`es_therian`, `es_admin`,
 * `patita_activa`); acá solo vive la copia local de esas reglas para el modo Local.
 * - REQ-06: bloquea encuentros therian (y salas de manada) a No-Therian; el chat 1 a 1 queda libre.
 * - REQ-11: bloquea el modo Patita a menores de 18.
 * - REQ-09 / #2: solo ADMIN quita «Therianfóbico» o edita el diccionario.
 */
export class ControlAccesoLocal implements IServicioComunidad {
  private readonly real: IServicioComunidad
  private readonly repo: IRepositorioDB

  constructor(real: IServicioComunidad, repo: IRepositorioDB) {
    this.real = real
    this.repo = repo
  }

  /** Relee al usuario desde el repositorio: no se confía en una copia vieja del cliente. La edad sale de la fecha de nacimiento. */
  private fresco(u: User): User {
    const x = this.repo.leer().users.find((y) => y.id === u.id) ?? u
    const edad = x.birthDate ? calcularEdad(x.birthDate) : x.edad
    return edad === x.edad ? x : { ...x, edad }
  }

  permisos(u: User): Permisos {
    const x = this.fresco(u)
    return { encuentros: x.esTherian, chatGrupal: x.esTherian, patita: puedeActivarPatita(x), admin: x.rol === 'admin' }
  }

  crearEncuentroVirtual(u: User, d: DatosVirtual): Resultado<string> {
    const x = this.fresco(u)
    return x.esTherian ? this.real.crearEncuentroVirtual(x, d) : fallo(SOLO_THERIANS)
  }
  crearEncuentroPresencial(u: User, d: DatosPresencial): Resultado<string> {
    const x = this.fresco(u)
    return x.esTherian ? this.real.crearEncuentroPresencial(x, d) : fallo(SOLO_THERIANS)
  }
  crearSala(u: User, d: DatosSala): Resultado<string> {
    const x = this.fresco(u)
    return x.esTherian ? this.real.crearSala(x, d) : fallo(SOLO_THERIANS_SALAS)
  }
  alternarSala(u: User, salaId: string): Resultado {
    const x = this.fresco(u)
    return x.esTherian ? this.real.alternarSala(x, salaId) : fallo(SOLO_THERIANS_SALAS)
  }
  reportarProblema(u: User, c: CategoriaReporte, d: string): Resultado { return this.real.reportarProblema(this.fresco(u), c, d) }
  alternarVirtual(u: User, id: string): Resultado {
    const x = this.fresco(u)
    return x.esTherian ? this.real.alternarVirtual(x, id) : fallo(SOLO_THERIANS)
  }
  responderRSVP(u: User, id: string, r: Respuesta): Resultado {
    const x = this.fresco(u)
    return x.esTherian ? this.real.responderRSVP(x, id, r) : fallo(SOLO_THERIANS)
  }
  enviarMensaje(u: User, salaId: string, texto: string): Resultado {
    const x = this.fresco(u)
    const sala = this.repo.leer().salas.find((s) => s.id === salaId)
    if (sala?.tipo === 'grupo' && !x.esTherian) return fallo(SOLO_THERIANS_SALAS)
    return this.real.enviarMensaje(x, salaId, texto)
  }
  activarPatita(u: User, activo: boolean): Resultado {
    const x = this.fresco(u)
    if (activo && !puedeActivarPatita(x)) return fallo('Bloqueado: tenés que ser mayor de 18 años para usar el modo Patita.')
    return this.real.activarPatita(x, activo)
  }
  quitarEtiquetaTherianfobico(admin: User, id: string): Resultado {
    const x = this.fresco(admin)
    return x.rol === 'admin' ? this.real.quitarEtiquetaTherianfobico(x, id) : fallo(SOLO_ADMIN)
  }
  actualizarDiccionario(admin: User, palabras: string[]): Resultado {
    const x = this.fresco(admin)
    return x.rol === 'admin' ? this.real.actualizarDiccionario(x, palabras) : fallo(SOLO_ADMIN)
  }

  // Acciones sin barreras adicionales (el chat 1 a 1 es libre para todos).
  publicarAlerta(u: User, d: DatosAlerta): Resultado<string> { return this.real.publicarAlerta(this.fresco(u), d) }
  cambiarEstadoAlerta(u: User, id: string, e: DatosAlerta['estado']): Resultado { return this.real.cambiarEstadoAlerta(this.fresco(u), id, e) }
  comentarAlerta(u: User, id: string, t: string): Resultado { return this.real.comentarAlerta(this.fresco(u), id, t) }
  contactarAlerta(u: User, id: string): Resultado<string> { return this.real.contactarAlerta(this.fresco(u), id) }
  hacerMatch(u: User, perfilId: string): Resultado<string> { return this.real.hacerMatch(this.fresco(u), perfilId) }
  descartarPerfil(u: User, perfilId: string): Resultado { return this.real.descartarPerfil(this.fresco(u), perfilId) }
  marcarNotificacionesLeidas(u: User): void { this.real.marcarNotificacionesLeidas(this.fresco(u)) }
}
