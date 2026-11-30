export type ProveedorOAuth = 'google' | 'x' | 'facebook' | 'bluesky'

export const PROVEEDORES: { id: ProveedorOAuth; nombre: string }[] = [
  { id: 'google', nombre: 'Google' },
  { id: 'x', nombre: 'X' },
  { id: 'facebook', nombre: 'Facebook' },
  { id: 'bluesky', nombre: 'Bluesky' },
]

export interface IdentidadSocial {
  proveedor: ProveedorOAuth
  nombreProveedor: string
  /** Cuenta de demostración a la que entra el flujo simulado. */
  cuentaDemoId: string
}

/** Contrato para iniciar sesión con un proveedor externo. */
export interface IOAuthProviderAdapter {
  autenticar(proveedor: ProveedorOAuth): Promise<IdentidadSocial>
}

/**
 * Adapter de acceso social. Hoy simula el flujo (sin servidor): espera un instante y devuelve una
 * cuenta de demostración indicando el proveedor.
 *
 * ── PUNTO DE ENCHUFE PARA EL BACKEND REAL ──
 * Reemplazá `autenticar` por el redirect/popup OAuth del proveedor (o la llamada a tu API) y mapeá la
 * respuesta a una cuenta. La pantalla de ingreso solo depende de esta interfaz.
 */
export class OAuthProviderAdapter implements IOAuthProviderAdapter {
  private readonly cuentaDemoId: string

  constructor(cuentaDemoId: string) {
    this.cuentaDemoId = cuentaDemoId
  }

  autenticar(proveedor: ProveedorOAuth): Promise<IdentidadSocial> {
    const nombreProveedor = PROVEEDORES.find((p) => p.id === proveedor)?.nombre ?? proveedor
    return new Promise((resolve) => setTimeout(() => resolve({ proveedor, nombreProveedor, cuentaDemoId: this.cuentaDemoId }), 700))
  }
}
