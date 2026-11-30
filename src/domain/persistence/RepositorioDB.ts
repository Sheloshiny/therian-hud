import { formatearNombre } from '../profiles/nombres'
import { seedDB, seedSalasAbiertas, type DB } from '../../data'
import type { IGatewayPersistencia, IRepositorioDB, IRepositorioDiccionario } from '../tipos'

export const CLAVE_DB = 'therianhub-v2'

/** Fuente de verdad en memoria + persistencia; la UI se suscribe con useSyncExternalStore. */
export class RepositorioDB implements IRepositorioDB, IRepositorioDiccionario {
  private estado: DB
  private readonly oyentes = new Set<() => void>()

  private readonly gateway: IGatewayPersistencia

  constructor(gateway: IGatewayPersistencia) {
    this.gateway = gateway
    this.estado = this.cargar()
  }

  private cargar(): DB {
    const guardado = this.gateway.leer<DB>(CLAVE_DB)
    // Completa campos que falten si el dato viene de una versión anterior.
    if (!guardado || !Array.isArray(guardado.users)) return seedDB()
    const salas = guardado.salas ?? []
    // Datos de una versión anterior: se suman las salas abiertas de ejemplo y el listado de reportes.
    const users = guardado.users.map((u) => ({ ...u, nombre: formatearNombre(u.nombre), therians: (u.therians ?? []).map((t) => ({ ...t, nombre: formatearNombre(t.nombre) })) }))
    return { ...seedDB(), ...guardado, users, salas: salas.some((s) => s.compartida) ? salas : [...salas, ...seedSalasAbiertas(Date.now())], reportes: guardado.reportes ?? [] }
  }

  leer = (): DB => this.estado

  mutar(fn: (d: DB) => DB): void {
    this.reemplazar(fn(this.estado))
  }

  reemplazar(d: DB): void {
    this.estado = d
    this.gateway.guardar(CLAVE_DB, d)
    this.oyentes.forEach((cb) => cb())
  }

  suscribir = (cb: () => void): (() => void) => {
    this.oyentes.add(cb)
    return () => this.oyentes.delete(cb)
  }

  // IRepositorioDiccionario: el diccionario del Administrador vive dentro de la DB persistida.
  palabras(): string[] {
    return this.estado.palabrasProhibidas
  }

  guardar(palabras: string[]): void {
    this.mutar((d) => ({ ...d, palabrasProhibidas: palabras }))
  }
}
