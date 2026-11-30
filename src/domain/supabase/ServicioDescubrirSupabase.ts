import type { Perfil, User } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import { fallo, ok, type Resultado } from '../tipos'
import type { IServicioDescubrir } from './contratos'
import { describirError, llamarRpc } from './errores'

interface FilaPerfil {
  id: string; nombre: string; edad: number; es_therian: boolean; vestuario: string; gustos: string; ciudad: string
  privado: boolean; fobico: boolean; color: string
  perfil_descubrir_especies: { especies: { nombre: string } | null }[]
}

/**
 * Descubrir contra Supabase. Se LEEN `perfiles_descubrir` (RLS aísla el Modo Patita) y las acciones propias;
 * se ESCRIBE por RPC (`descartar_perfil`; el match lo hace `hacer_match` desde el chat).
 */
export class ServicioDescubrirSupabase implements IServicioDescubrir {
  async listar(): Promise<Resultado<{ perfiles: Perfil[]; vistos: string[] } | null>> {
    try {
      const sb = obtenerSupabase()
      const [p, a] = await Promise.all([
        sb.from('perfiles_descubrir').select('*, perfil_descubrir_especies(especies(nombre))').order('id'),
        sb.from('descubrir_acciones').select('perfil_id'),
      ])
      if (p.error) return fallo(describirError('No se pudieron leer los perfiles de Descubrir', p.error))
      if (a.error) return fallo(describirError('No se pudieron leer tus acciones de Descubrir', a.error))
      const perfiles = (p.data as unknown as FilaPerfil[]).map((r): Perfil => ({
        id: r.id,
        nombre: r.nombre,
        edad: r.edad,
        esTherian: r.es_therian,
        especies: r.perfil_descubrir_especies.flatMap((x) => (x.especies ? [x.especies.nombre] : [])),
        vestuario: r.vestuario,
        gustos: r.gustos,
        ciudad: r.ciudad,
        privado: r.privado,
        ...(r.fobico ? { fobico: true } : {}),
        color: r.color,
      }))
      return ok({ perfiles, vistos: (a.data as { perfil_id: string }[]).map((x) => x.perfil_id) })
    } catch (e) {
      return fallo(describirError('No se pudo leer Descubrir', e))
    }
  }

  descartar(_u: User, perfilId: string): Promise<Resultado> {
    return llamarRpc('No se pudo descartar el perfil', () => obtenerSupabase().rpc('descartar_perfil', { p_perfil: perfilId }))
  }

  reiniciar(): Promise<Resultado> {
    return llamarRpc('No se pudieron reiniciar los perfiles vistos', () => obtenerSupabase().rpc('reiniciar_descubrir'))
  }

  suscribir(): () => void { return () => {} }
}
