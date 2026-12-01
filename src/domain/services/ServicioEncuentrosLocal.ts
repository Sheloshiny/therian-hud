import type { Presencial, Respuesta, User, Virtual } from '../../data'
import type { IServicioEncuentros } from '../supabase/contratos'
import { ok, type DatosPresencial, type DatosVirtual, type IServicioComunidad, type Resultado } from '../tipos'

/** Encuentros en modo local: delega en el servicio de comunidad (con su `ControlAccesoLocal`) y `localStorage`. */
export class ServicioEncuentrosLocal implements IServicioEncuentros {
  private readonly comunidad: IServicioComunidad

  constructor(comunidad: IServicioComunidad) {
    this.comunidad = comunidad
  }

  listar(): Promise<Resultado<{ virtuales: Virtual[]; presenciales: Presencial[] }>> { return Promise.resolve(ok({ virtuales: [], presenciales: [] })) }
  crearVirtual(u: User, d: DatosVirtual): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.crearEncuentroVirtual(u, d)) }
  crearPresencial(u: User, d: DatosPresencial): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.crearEncuentroPresencial(u, d)) }
  alternarVirtual(u: User, id: string): Promise<Resultado> { return Promise.resolve(this.comunidad.alternarVirtual(u, id)) }
  responderRSVP(u: User, id: string, r: Respuesta): Promise<Resultado> { return Promise.resolve(this.comunidad.responderRSVP(u, id, r)) }
  suscribir(): () => void { return () => {} }
}
