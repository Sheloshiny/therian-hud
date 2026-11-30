import type { AlertaTherianPerdido, EstadoPerdido, User } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import { fallo, ok, type DatosAlerta, type Resultado } from '../tipos'
import type { IServicioAlertas } from './contratos'
import { describirError, llamarRpc } from './errores'

interface FilaComentario { id: string; alerta_id: string; autor_id: string | null; autor_nombre: string; texto: string; created_at: string }
interface FilaAlerta {
  id: string; creador_id: string | null; creador_nombre: string; nombre: string; descripcion: string; zona: string
  recompensa: string; estado: EstadoPerdido; reporta_rol: 'Dueño' | 'Amigo'; privado: boolean; created_at: string
  alerta_comentarios?: FilaComentario[]
}

const aAlerta = (r: FilaAlerta): AlertaTherianPerdido => ({
  id: r.id,
  tipo: 'perdido',
  creadorId: r.creador_id ?? '',
  creador: r.creador_nombre,
  privado: r.privado,
  ts: Date.parse(r.created_at),
  createdAt: r.created_at,
  nombre: r.nombre,
  descripcion: r.descripcion,
  zona: r.zona,
  recompensa: r.recompensa,
  estado: r.estado,
  reportaRol: r.reporta_rol,
  comentarios: [...(r.alerta_comentarios ?? [])]
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    .map((c) => ({ id: c.id, autorId: c.autor_id ?? '', autor: c.autor_nombre, texto: c.texto, createdAt: c.created_at })),
})

/**
 * Alertas de perdidos contra Supabase. Se LEE la tabla (RLS filtra lo privado) y se ESCRIBE solo por RPC
 * (`publicar_alerta`, `cambiar_estado_alerta`, `comentar_alerta`): la tabla no tiene permiso de INSERT directo.
 */
export class ServicioAlertasSupabase implements IServicioAlertas {
  async listar(): Promise<Resultado<AlertaTherianPerdido[]>> {
    try {
      const { data, error } = await obtenerSupabase().from('alertas_perdidos').select('*, alerta_comentarios(*)').order('created_at', { ascending: false })
      if (error) return fallo(describirError('No se pudieron leer las alertas', error))
      return ok((data as FilaAlerta[]).map(aAlerta))
    } catch (e) {
      return fallo(describirError('No se pudieron leer las alertas', e))
    }
  }

  publicar(_u: User, d: DatosAlerta): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo publicar la alerta', () => obtenerSupabase().rpc('publicar_alerta', {
      p_nombre: d.nombre, p_descripcion: d.descripcion, p_zona: d.zona, p_recompensa: d.recompensa, p_reporta_rol: d.reportaRol, p_estado: d.estado,
    }))
  }

  cambiarEstado(_u: User, id: string, estado: DatosAlerta['estado']): Promise<Resultado> {
    return llamarRpc('No se pudo cambiar el estado de la alerta', () => obtenerSupabase().rpc('cambiar_estado_alerta', { p_id: id, p_estado: estado }))
  }

  comentar(_u: User, id: string, texto: string): Promise<Resultado> {
    return llamarRpc('No se pudo publicar el comentario', () => obtenerSupabase().rpc('comentar_alerta', { p_id: id, p_texto: texto }))
  }

  suscribir(alCambiar: () => void): () => void {
    try {
      const sb = obtenerSupabase()
      const canal = sb
        .channel('alertas-perdidos')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'alertas_perdidos' }, alCambiar)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'alerta_comentarios' }, alCambiar)
        .subscribe((estado, err) => {
          if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') describirError('Tiempo real de alertas', err ?? { message: `Canal en estado ${estado}` })
        })
      return () => { void sb.removeChannel(canal) }
    } catch (e) {
      describirError('Tiempo real de alertas', e)
      return () => {}
    }
  }
}
