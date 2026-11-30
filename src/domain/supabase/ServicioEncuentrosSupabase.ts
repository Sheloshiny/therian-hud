import type { Presencial, Respuesta, User, Virtual } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import { fallo, ok, type DatosPresencial, type DatosVirtual, type Resultado } from '../tipos'
import type { IServicioEncuentros } from './contratos'
import { describirError, llamarRpc } from './errores'

interface FilaBase {
  id: string; creador_id: string | null; creador_nombre: string; titulo: string
  descripcion: string | null; etiqueta: string | null; capacidad: number | null; privado: boolean; created_at: string
}
interface FilaVirtual extends FilaBase {
  modalidad: Virtual['modalidad']; cuando: string
  virtual_actividades: { actividad: string }[]
  virtual_especies: { especies: { nombre: string } | null }[]
  virtual_miembros: { profiles: { nombre: string } | null }[]
}
interface FilaPresencial extends FilaBase {
  lugar: string; ciudad: string; fecha: string; hora: string
  presencial_especies: { especies: { nombre: string } | null }[]
  presencial_rsvp: { user_id: string; respuesta: Respuesta; profiles: { nombre: string } | null }[]
}

const base = (r: FilaBase) => ({
  id: r.id,
  creadorId: r.creador_id ?? '',
  creador: r.creador_nombre,
  privado: r.privado,
  ts: Date.parse(r.created_at),
  createdAt: r.created_at,
  titulo: r.titulo,
  descripcion: r.descripcion ?? undefined,
  etiqueta: r.etiqueta ?? undefined,
  capacidad: r.capacidad ?? undefined,
})
const nombres = (xs: { especies: { nombre: string } | null }[]) => xs.flatMap((x) => (x.especies ? [x.especies.nombre] : []))

const aVirtual = (r: FilaVirtual): Virtual => ({
  ...base(r),
  tipo: 'virtual',
  modalidad: r.modalidad,
  cuando: r.cuando,
  actividades: r.virtual_actividades.map((a) => a.actividad),
  especies: nombres(r.virtual_especies),
  miembros: r.virtual_miembros.flatMap((m) => (m.profiles ? [m.profiles.nombre] : [])),
})

const aPresencial = (r: FilaPresencial): Presencial => ({
  ...base(r),
  tipo: 'presencial',
  lugar: r.lugar,
  ciudad: r.ciudad,
  fecha: r.fecha,
  hora: r.hora.slice(0, 5),
  especies: nombres(r.presencial_especies),
  rsvp: Object.fromEntries(r.presencial_rsvp.map((x) => [x.user_id, { nombre: x.profiles?.nombre ?? '', resp: x.respuesta }])),
})

const noVacio = (s?: string) => (s && s.trim() ? s.trim() : null)

/**
 * Encuentros contra Supabase. Se LEEN las tablas (RLS filtra lo privado) y se ESCRIBE solo por RPC
 * (`crear_encuentro_virtual`, `crear_encuentro_presencial`, `alternar_virtual`, `responder_rsvp`).
 */
export class ServicioEncuentrosSupabase implements IServicioEncuentros {
  async listar(): Promise<Resultado<{ virtuales: Virtual[]; presenciales: Presencial[] }>> {
    try {
      const sb = obtenerSupabase()
      const [v, p] = await Promise.all([
        sb.from('virtuales').select('*, virtual_actividades(actividad), virtual_especies(especies(nombre)), virtual_miembros(profiles(nombre))').order('created_at', { ascending: false }),
        sb.from('presenciales').select('*, presencial_especies(especies(nombre)), presencial_rsvp(user_id, respuesta, profiles(nombre))').order('created_at', { ascending: false }),
      ])
      if (v.error) return fallo(describirError('No se pudieron leer los encuentros virtuales', v.error))
      if (p.error) return fallo(describirError('No se pudieron leer los encuentros presenciales', p.error))
      return ok({
        virtuales: (v.data as unknown as FilaVirtual[]).map(aVirtual),
        presenciales: (p.data as unknown as FilaPresencial[]).map(aPresencial),
      })
    } catch (e) {
      return fallo(describirError('No se pudieron leer los encuentros', e))
    }
  }

  crearVirtual(_u: User, d: DatosVirtual): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo crear el encuentro virtual', () => obtenerSupabase().rpc('crear_encuentro_virtual', {
      p_titulo: d.titulo, p_cuando: d.cuando, p_modalidad: d.modalidad, p_actividades: d.actividades, p_descripcion: noVacio(d.descripcion),
      p_especies: d.especies ?? [], p_etiqueta: noVacio(d.etiqueta), p_capacidad: d.capacidad ?? null, p_privado: d.privado ?? null,
    }))
  }

  crearPresencial(_u: User, d: DatosPresencial): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo crear el encuentro presencial', () => obtenerSupabase().rpc('crear_encuentro_presencial', {
      p_titulo: d.titulo, p_lugar: d.lugar, p_ciudad: d.ciudad, p_fecha: d.fecha, p_hora: d.hora, p_descripcion: noVacio(d.descripcion),
      p_especies: d.especies ?? [], p_etiqueta: noVacio(d.etiqueta), p_capacidad: d.capacidad ?? null, p_privado: d.privado ?? null,
      // Las salas de chat todavía son locales (ids que no son uuid): solo se enlaza si ya es un uuid real.
      p_sala_id: d.salaId && /^[0-9a-f-]{36}$/i.test(d.salaId) ? d.salaId : null,
    }))
  }

  alternarVirtual(_u: User, id: string): Promise<Resultado> {
    return llamarRpc('No se pudo actualizar tu participación', () => obtenerSupabase().rpc('alternar_virtual', { p_id: id }))
  }

  responderRSVP(_u: User, id: string, r: Respuesta): Promise<Resultado> {
    return llamarRpc('No se pudo guardar tu respuesta', () => obtenerSupabase().rpc('responder_rsvp', { p_id: id, p_resp: r }))
  }

  suscribir(alCambiar: () => void): () => void {
    try {
      const sb = obtenerSupabase()
      let canal = sb.channel('encuentros')
      for (const table of ['virtuales', 'virtual_miembros', 'presenciales', 'presencial_rsvp']) {
        canal = canal.on('postgres_changes', { event: '*', schema: 'public', table }, alCambiar)
      }
      canal.subscribe((estado, err) => {
        if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') describirError('Tiempo real de encuentros', err ?? { message: `Canal en estado ${estado}` })
      })
      return () => { void sb.removeChannel(canal) }
    } catch (e) {
      describirError('Tiempo real de encuentros', e)
      return () => {}
    }
  }
}
