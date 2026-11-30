import { fallo, ok, type Resultado } from '../tipos'

interface ErrorLike {
  message?: string
  code?: string
  details?: string
  hint?: string
  status?: number
}

/**
 * Registra el error EXACTO de Supabase en consola (mensaje, código, detalles, hint) y devuelve
 * el texto para mostrar en la UI. Nunca se traga un error: si algo falla, se ve.
 */
export function describirError(contexto: string, e: unknown): string {
  const x: ErrorLike = typeof e === 'object' && e !== null ? (e as ErrorLike) : { message: String(e) }
  console.error(`[Supabase] ${contexto}`, { message: x.message, code: x.code, details: x.details, hint: x.hint, status: x.status, original: e })
  const partes = [x.message || 'Error desconocido']
  if (x.code) partes.push(`código ${x.code}`)
  if (x.details) partes.push(x.details)
  if (x.hint) partes.push(`pista: ${x.hint}`)
  return `${contexto}: ${partes.join(' · ')}`
}

/**
 * Llama a un RPC de la base. Distingue dos tipos de fallo, ambos visibles:
 *  - error de red/permisos/SQL (`error`): se muestra el error exacto de Supabase;
 *  - rechazo de negocio (`{ ok: false, motivo }`): se muestra el motivo tal cual lo devuelve la función.
 */
export async function llamarRpc<T = null>(
  contexto: string,
  invocar: () => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<Resultado<T>> {
  try {
    const { data, error } = await invocar()
    if (error) return fallo<T>(describirError(contexto, error))
    const r = data as { ok?: boolean; valor?: T; motivo?: string } | null
    if (!r || typeof r.ok !== 'boolean') return fallo<T>(describirError(contexto, { message: 'La función devolvió una respuesta inesperada.', details: JSON.stringify(data) }))
    if (!r.ok) {
      console.warn(`[Supabase] ${contexto}: rechazado por la base →`, r.motivo)
      return fallo<T>(r.motivo ?? 'La operación fue rechazada.')
    }
    return ok<T>(r.valor as T)
  } catch (e) {
    return fallo<T>(describirError(contexto, e))
  }
}
