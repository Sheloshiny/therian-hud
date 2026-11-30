import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Modo Supabase: se activa con `VITE_USE_SUPABASE=true` en `.env.local`.
 * Apagado (por defecto), la app funciona 100 % local con `localStorage`, igual que antes.
 * Encendido NO hay fallback silencioso: si algo falla, se muestra el error exacto.
 */
export const modoSupabase = import.meta.env.VITE_USE_SUPABASE === 'true'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

// Deja a la vista en qué modo está corriendo la app (si no ves «SUPABASE», NO se está guardando en la base).
console.info(
  modoSupabase
    ? `[Therian Hub] Modo SUPABASE · ${url ?? 'sin VITE_SUPABASE_URL'}`
    : '[Therian Hub] Modo LOCAL (localStorage): nada se guarda en Supabase. Para usarlo, creá .env.local con VITE_USE_SUPABASE=true y reiniciá `npm run dev`.',
)

let cliente: SupabaseClient | null = null

/** Cliente único. Lanza un error claro (no un `undefined` misterioso) si falta configurar el entorno. */
export function obtenerSupabase(): SupabaseClient {
  if (cliente) return cliente
  if (!url || !clave) {
    throw new Error('Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.local (reiniciá `npm run dev` después de editarlo).')
  }
  cliente = createClient(url, clave)
  return cliente
}
