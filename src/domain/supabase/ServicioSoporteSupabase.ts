import type { CategoriaReporte, Notificacion, TipoNotificacion, User } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import { fallo, ok, type Resultado } from '../tipos'
import type { DatosAdmin, IServicioNotificaciones, IServicioSoporte } from './contratos'
import { describirError, llamarRpc } from './errores'

interface FilaNotif {
  id: string; audiencia: 'usuario' | 'todos' | 'admins'; usuario_id: string | null; excluir_id: string | null
  solo_therian: boolean; solo_privado: boolean; tipo: TipoNotificacion; texto: string; created_at: string; leida: boolean
}

function suscribirTablas(nombre: string, tablas: string[], alCambiar: () => void): () => void {
  try {
    const sb = obtenerSupabase()
    let canal = sb.channel(nombre)
    for (const table of tablas) canal = canal.on('postgres_changes', { event: '*', schema: 'public', table }, alCambiar)
    canal.subscribe((estado, err) => {
      if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') describirError(`Tiempo real (${nombre})`, err ?? { message: `Canal en estado ${estado}` })
    })
    return () => { void sb.removeChannel(canal) }
  } catch (e) {
    describirError(`Tiempo real (${nombre})`, e)
    return () => {}
  }
}

/** Campana: se LEE `v_notificaciones` (RLS decide qué ves) y se marca leído por RPC. */
export class ServicioNotificacionesSupabase implements IServicioNotificaciones {
  async listar(uid: string): Promise<Resultado<Notificacion[]>> {
    try {
      const { data, error } = await obtenerSupabase().from('v_notificaciones').select('*').order('created_at', { ascending: false }).limit(60)
      if (error) return fallo(describirError('No se pudieron leer las notificaciones', error))
      return ok((data as FilaNotif[]).map((n): Notificacion => ({
        id: n.id,
        para: n.audiencia === 'usuario' ? n.usuario_id ?? '' : n.audiencia === 'admins' ? 'admins' : '*',
        excluirId: n.excluir_id ?? undefined,
        soloTherian: n.solo_therian || undefined,
        soloPrivado: n.solo_privado || undefined,
        tipo: n.tipo,
        texto: n.texto,
        ts: Date.parse(n.created_at),
        leidaPor: n.leida ? [uid] : [],
      })))
    } catch (e) {
      return fallo(describirError('No se pudieron leer las notificaciones', e))
    }
  }

  marcarLeidas(): Promise<Resultado> {
    return llamarRpc('No se pudieron marcar las notificaciones como leídas', () => obtenerSupabase().rpc('marcar_notificaciones_leidas'))
  }

  suscribir(alCambiar: () => void): () => void {
    return suscribirTablas('notificaciones', ['notificaciones', 'notificaciones_leidas'], alCambiar)
  }
}

/** Moderación y soporte: lectura de admin por tabla (RLS) y toda escritura por RPC. */
export class ServicioSoporteSupabase implements IServicioSoporte {
  async cargarAdmin(): Promise<Resultado<DatosAdmin | null>> {
    try {
      const sb = obtenerSupabase()
      const [pal, aud, rep, fob] = await Promise.all([
        sb.from('palabras_prohibidas').select('palabra').order('palabra'),
        sb.from('auditoria').select('*').order('created_at', { ascending: false }).limit(20),
        sb.from('reportes').select('*').order('created_at', { ascending: false }).limit(50),
        sb.from('profiles').select('id, nombre').eq('fobico', true),
      ])
      const err = pal.error ?? aud.error ?? rep.error ?? fob.error
      if (err) return fallo(describirError('No se pudo leer el panel de administración', err))
      return ok<DatosAdmin | null>({
        palabras: (pal.data ?? []).map((x: { palabra: string }) => x.palabra),
        auditoria: (aud.data ?? []).map((a: { id: string; created_at: string; autor_id: string | null; autor_nombre: string; contexto: string; extracto: string }) => ({
          id: a.id, ts: Date.parse(a.created_at), autorId: a.autor_id ?? '', autor: a.autor_nombre, contexto: a.contexto, extracto: a.extracto,
        })),
        reportes: (rep.data ?? []).map((r: { id: string; created_at: string; autor_id: string | null; autor_nombre: string; categoria: CategoriaReporte; detalle: string }) => ({
          id: r.id, createdAt: r.created_at, autorId: r.autor_id ?? '', autor: r.autor_nombre, categoria: r.categoria, detalle: r.detalle,
        })),
        fobicos: (fob.data ?? []) as { id: string; nombre: string }[],
      })
    } catch (e) {
      return fallo(describirError('No se pudo leer el panel de administración', e))
    }
  }

  reportarProblema(_u: User, categoria: CategoriaReporte, detalle: string): Promise<Resultado> {
    return llamarRpc('No se pudo enviar el reporte', () => obtenerSupabase().rpc('reportar_problema', { p_categoria: categoria, p_detalle: detalle }))
  }

  actualizarDiccionario(_a: User, palabras: string[]): Promise<Resultado> {
    return llamarRpc('No se pudo guardar el diccionario', () => obtenerSupabase().rpc('actualizar_diccionario', { p_palabras: palabras }))
  }

  quitarEtiquetaTherianfobico(_a: User, objetivoId: string): Promise<Resultado> {
    return llamarRpc('No se pudo quitar el cartel', () => obtenerSupabase().rpc('quitar_etiqueta_therianfobico', { p_objetivo: objetivoId }))
  }

  activarPatita(_u: User, activo: boolean): Promise<Resultado> {
    return llamarRpc('No se pudo cambiar el Modo Patita', () => obtenerSupabase().rpc('activar_patita', { p_activo: activo }))
  }

  suscribirAdmin(alCambiar: () => void): () => void {
    return suscribirTablas('admin', ['reportes', 'auditoria', 'palabras_prohibidas'], alCambiar)
  }
}
