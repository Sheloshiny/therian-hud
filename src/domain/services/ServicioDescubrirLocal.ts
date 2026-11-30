import type { User } from '../../data'
import type { IServicioDescubrir } from '../supabase/contratos'
import { ok, type IServicioComunidad, type Resultado } from '../tipos'

/** Descubrir en modo local: los perfiles son los mock y lo visto vive en `db.vistos`. */
export class ServicioDescubrirLocal implements IServicioDescubrir {
  private readonly comunidad: IServicioComunidad
  private readonly limpiarVistos: (uid: string) => void

  constructor(comunidad: IServicioComunidad, limpiarVistos: (uid: string) => void) {
    this.comunidad = comunidad
    this.limpiarVistos = limpiarVistos
  }

  listar(): Promise<Resultado<null>> { return Promise.resolve(ok(null)) }
  descartar(u: User, perfilId: string): Promise<Resultado> { return Promise.resolve(this.comunidad.descartarPerfil(u, perfilId)) }
  reiniciar(u: User): Promise<Resultado> { this.limpiarVistos(u.id); return Promise.resolve(ok()) }
  suscribir(): () => void { return () => {} }
}
