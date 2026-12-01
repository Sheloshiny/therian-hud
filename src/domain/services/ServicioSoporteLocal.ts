import type { CategoriaReporte, Notificacion, User } from '../../data'
import type { DatosAdmin, IServicioNotificaciones, IServicioSoporte } from '../supabase/contratos'
import { ok, type IServicioComunidad, type Resultado } from '../tipos'

/** Campana en modo local: lee `db.notificaciones` y delega en el servicio de comunidad. */
export class ServicioNotificacionesLocal implements IServicioNotificaciones {
  private readonly comunidad: IServicioComunidad

  constructor(comunidad: IServicioComunidad) {
    this.comunidad = comunidad
  }

  listar(): Promise<Resultado<Notificacion[]>> { return Promise.resolve(ok<Notificacion[]>([])) }
  marcarLeidas(u: User): Promise<Resultado> { this.comunidad.marcarNotificacionesLeidas(u); return Promise.resolve(ok()) }
  suscribir(): () => void { return () => {} }
}

/** Moderación, soporte y Patita en modo local: delega en el servicio de comunidad (con su `ControlAccesoLocal`). */
export class ServicioSoporteLocal implements IServicioSoporte {
  private readonly comunidad: IServicioComunidad

  constructor(comunidad: IServicioComunidad) {
    this.comunidad = comunidad
  }

  cargarAdmin(): Promise<Resultado<DatosAdmin | null>> { return Promise.resolve(ok<DatosAdmin | null>(null)) }
  reportarProblema(u: User, c: CategoriaReporte, d: string): Promise<Resultado> { return Promise.resolve(this.comunidad.reportarProblema(u, c, d)) }
  actualizarDiccionario(a: User, p: string[]): Promise<Resultado> { return Promise.resolve(this.comunidad.actualizarDiccionario(a, p)) }
  quitarEtiquetaTherianfobico(a: User, id: string): Promise<Resultado> { return Promise.resolve(this.comunidad.quitarEtiquetaTherianfobico(a, id)) }
  activarPatita(u: User, activo: boolean): Promise<Resultado> { return Promise.resolve(this.comunidad.activarPatita(u, activo)) }
  suscribirAdmin(): () => void { return () => {} }
}
