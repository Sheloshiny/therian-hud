import type { IGatewayPersistencia } from '../tipos'

/**
 * Singleton: único punto de acceso a `localStorage` (lectura, escritura y borrado con manejo de errores).
 * Persiste la caché local de la app y, en modo Local, la sesión. NO es el puente a Supabase: en modo Supabase
 * los datos remotos entran por los puertos `IServicio*` (ver `supabase/contratos.ts`), no por este gateway.
 */
export class LocalStorageGateway implements IGatewayPersistencia {
  private static instancia: LocalStorageGateway | null = null

  private constructor() {}

  static obtenerInstancia(): LocalStorageGateway {
    if (!LocalStorageGateway.instancia) LocalStorageGateway.instancia = new LocalStorageGateway()
    return LocalStorageGateway.instancia
  }

  leer<T>(clave: string): T | null {
    try {
      const raw = localStorage.getItem(clave)
      return raw === null ? null : (JSON.parse(raw) as T)
    } catch {
      return null // datos corruptos o almacenamiento bloqueado: el llamador regenera el mock
    }
  }

  guardar<T>(clave: string, valor: T): void {
    try {
      localStorage.setItem(clave, JSON.stringify(valor))
    } catch {
      /* cuota llena o modo privado: la app sigue funcionando en memoria */
    }
  }

  borrar(clave: string): void {
    try {
      localStorage.removeItem(clave)
    } catch {
      /* sin acceso a almacenamiento */
    }
  }
}
