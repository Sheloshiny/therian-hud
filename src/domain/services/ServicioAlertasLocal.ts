import type { AlertaTherianPerdido, User } from '../../data'
import type { IServicioAlertas } from '../supabase/contratos'
import { ok, type DatosAlerta, type IServicioComunidad, type Resultado } from '../tipos'

/** Alertas en modo local: delega en el servicio de comunidad (con su `ControlAccesoLocal`) y `localStorage`. */
export class ServicioAlertasLocal implements IServicioAlertas {
  private readonly comunidad: IServicioComunidad

  constructor(comunidad: IServicioComunidad) {
    this.comunidad = comunidad
  }

  listar(): Promise<Resultado<AlertaTherianPerdido[]>> { return Promise.resolve(ok<AlertaTherianPerdido[]>([])) }
  publicar(u: User, d: DatosAlerta): Promise<Resultado<string>> { return Promise.resolve(this.comunidad.publicarAlerta(u, d)) }
  cambiarEstado(u: User, id: string, estado: DatosAlerta['estado']): Promise<Resultado> { return Promise.resolve(this.comunidad.cambiarEstadoAlerta(u, id, estado)) }
  comentar(u: User, id: string, texto: string): Promise<Resultado> { return Promise.resolve(this.comunidad.comentarAlerta(u, id, texto)) }
  suscribir(): () => void { return () => {} }
}
