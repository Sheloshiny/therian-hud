import type { Sala, User } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import { fallo, ok, type DatosSala, type Resultado } from '../tipos'
import type { IServicioChat } from './contratos'
import { describirError, llamarRpc } from './errores'

interface FilaMensaje {
  id: string; autor_id: string | null; autor_nombre: string; texto: string; presencial_id: string | null; created_at: string
  profiles: { fobico: boolean } | null
}
interface FilaSala {
  id: string; tipo: 'grupo' | '1a1'; nombre: string; sub: string; owner_id: string | null; compartida: boolean
  descripcion: string | null; etiqueta: string | null; capacidad: number | null; privado: boolean; created_at: string
  sala_miembros: { user_id: string; profiles: { nombre: string } | null }[]
  sala_especies: { especies: { nombre: string } | null }[]
  mensajes: FilaMensaje[]
}

const noVacio = (s?: string) => (s && s.trim() ? s.trim() : null)

/**
 * `salas.nombre` de un 1 a 1 es el nombre de la contraparte vista por QUIEN LO ABRIÓ (match: el perfil; «Contactar»: el autor
 * de la alerta). Para el otro integrante hay que mostrar al otro usuario: el miembro que no soy yo. Si no hay otro miembro
 * (match con un perfil de ejemplo) vale el nombre guardado.
 */
const nombreVisible = (r: FilaSala, uid: string): string => {
  if (r.tipo !== '1a1') return r.nombre
  const otro = r.sala_miembros.find((m) => m.user_id !== uid && m.profiles?.nombre)
  return otro?.profiles?.nombre ?? r.nombre
}

const aSala = (r: FilaSala, uid: string): Sala => ({
  id: r.id,
  // Un 1 a 1 es «propio» para ambos integrantes (la UI filtra por `owner`); las compartidas se filtran por `miembros`.
  owner: r.tipo === '1a1' ? uid : r.owner_id ?? '',
  tipo: r.tipo,
  nombre: nombreVisible(r, uid),
  sub: r.sub,
  createdAt: r.created_at,
  compartida: r.compartida,
  miembros: r.sala_miembros.map((m) => m.user_id),
  descripcion: r.descripcion ?? undefined,
  especies: r.sala_especies.flatMap((x) => (x.especies ? [x.especies.nombre] : [])),
  etiqueta: r.etiqueta ?? undefined,
  capacidad: r.capacidad ?? undefined,
  privado: r.privado,
  mensajes: [...r.mensajes]
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    .map((m) => ({
      id: m.id,
      autor: m.autor_nombre,
      autorId: m.autor_id ?? undefined,
      autorFobico: m.profiles?.fobico || undefined,
      texto: m.texto,
      presencialId: m.presencial_id ?? undefined,
    })),
})

/**
 * Chat contra Supabase. Se LEEN `salas` y `mensajes` (RLS: solo los miembros ven los mensajes) y se ESCRIBE
 * solo por RPC (`crear_sala`, `alternar_sala`, `enviar_mensaje`, `hacer_match`, `contactar_alerta`).
 */
export class ServicioChatSupabase implements IServicioChat {
  async listar(uid: string): Promise<Resultado<Sala[]>> {
    try {
      const { data, error } = await obtenerSupabase()
        .from('salas')
        .select('*, sala_miembros(user_id, profiles(nombre)), sala_especies(especies(nombre)), mensajes(id, autor_id, autor_nombre, texto, presencial_id, created_at, profiles(fobico))')
        .order('created_at', { ascending: false })
      if (error) return fallo(describirError('No se pudieron leer las salas', error))
      return ok((data as unknown as FilaSala[]).map((r) => aSala(r, uid)))
    } catch (e) {
      return fallo(describirError('No se pudieron leer las salas', e))
    }
  }

  crearSala(_u: User, d: DatosSala): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo crear la sala', () => obtenerSupabase().rpc('crear_sala', {
      p_nombre: d.nombre, p_descripcion: noVacio(d.descripcion), p_especies: d.especies ?? [], p_etiqueta: noVacio(d.etiqueta),
      p_capacidad: d.capacidad ?? null, p_privado: d.privado ?? null,
    }))
  }

  alternarSala(_u: User, salaId: string): Promise<Resultado> {
    return llamarRpc('No se pudo actualizar tu participación en la sala', () => obtenerSupabase().rpc('alternar_sala', { p_sala: salaId }))
  }

  enviarMensaje(_u: User, salaId: string, texto: string): Promise<Resultado> {
    if (!texto.trim()) return Promise.resolve(fallo('Escribí un mensaje.'))
    return llamarRpc('No se pudo enviar el mensaje', () => obtenerSupabase().rpc('enviar_mensaje', { p_sala: salaId, p_texto: texto }))
  }

  hacerMatch(_u: User, perfilId: string): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo registrar el match', () => obtenerSupabase().rpc('hacer_match', { p_perfil: perfilId }))
  }

  contactarAlerta(_u: User, alertaId: string): Promise<Resultado<string>> {
    return llamarRpc<string>('No se pudo abrir el chat', () => obtenerSupabase().rpc('contactar_alerta', { p_id: alertaId }))
  }

  suscribir(alCambiar: () => void): () => void {
    try {
      const sb = obtenerSupabase()
      let canal = sb.channel('chat')
      for (const table of ['salas', 'sala_miembros', 'mensajes']) {
        canal = canal.on('postgres_changes', { event: '*', schema: 'public', table }, alCambiar)
      }
      canal.subscribe((estado, err) => {
        if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') describirError('Tiempo real del chat', err ?? { message: `Canal en estado ${estado}` })
      })
      return () => { void sb.removeChannel(canal) }
    } catch (e) {
      describirError('Tiempo real del chat', e)
      return () => {}
    }
  }
}
