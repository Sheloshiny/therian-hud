import type { Sala, User } from '../../data'
import type { IServicioChat } from '../supabase/contratos'
import { ok, type DatosSala, type IServicioComunidad, type Resultado } from '../tipos'

/** Chat en modo local: delega en el servicio de comunidad (con su `ControlAccesoLocal`) y `localStorage`. */
export class ServicioChatLocal implements IServicioChat {
  private readonly comunidad: IServicioComunidad

  constructor(comunidad: IServicioComunidad) {
    this.comunidad = comunidad
  }

  listar(): Promise<Resultado<Sala[]>> { return Promise.resolve(ok<Sala[]>([])) }
  crearSala(u: User, d: DatosSala): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.crearSala(u, d)) }
  alternarSala(u: User, salaId: string): Promise<Resultado> { return Promise.resolve(this.comunidad.alternarSala(u, salaId)) }
  enviarMensaje(u: User, salaId: string, texto: string): Promise<Resultado> { return Promise.resolve(this.comunidad.enviarMensaje(u, salaId, texto)) }
  hacerMatch(u: User, perfilId: string): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.hacerMatch(u, perfilId)) }
  contactarAlerta(u: User, alertaId: string): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.contactarAlerta(u, alertaId)) }
  suscribir(): () => void { return () => {} }
}
