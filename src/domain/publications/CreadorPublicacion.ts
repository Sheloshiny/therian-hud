import type { AlertaTherianPerdido, Presencial, PublicacionEncuentro, Sala, User, Virtual } from '../../data'
import { esPatitaActiva } from '../profiles/modoPatita'
import type { DatosAlerta, DatosComunes, DatosPresencial, DatosSala, DatosVirtual, IFiltroLenguaje, ResultadoFiltro } from '../tipos'

export type DatosEncuentro =
  | ({ tipo: 'virtual' } & DatosVirtual)
  | ({ tipo: 'presencial' } & DatosPresencial)

const nuevoId = () => Math.random().toString(36).slice(2, 9)

export type ResultadoCreacion<P> = { ok: true; publicacion: P } | { ok: false; filtro: ResultadoFiltro }

/** Factory Method: cada creador concreto decide qué publicación fabrica y qué texto se modera. */
export abstract class CreadorPublicacion<P, D> {
  protected abstract crearPublicacion(datos: D, autor: User): P
  protected abstract textoEvaluable(datos: D): string

  procesarYPublicar(datos: D, autor: User, filtro: IFiltroLenguaje): ResultadoCreacion<P> {
    const r = filtro.evaluar(this.textoEvaluable(datos))
    if (!r.permitido) return { ok: false, filtro: r }
    return { ok: true, publicacion: this.crearPublicacion(datos, autor) }
  }
}

const base = (autor: User, privado: boolean) => {
  const ahora = Date.now()
  return { id: nuevoId(), creadorId: autor.id, creador: autor.nombre, privado, ts: ahora, createdAt: new Date(ahora).toISOString() }
}

/** Privada solo para mayores de 18: se respeta lo pedido o, si no se indicó, el Modo Patita del autor. */
const esPrivado = (autor: User, d: DatosComunes): boolean => autor.edad >= 18 && (d.privado ?? autor.patita)

const extras = (d: DatosComunes) => ({
  ...(d.descripcion?.trim() ? { descripcion: d.descripcion.trim() } : {}),
  ...(d.especies?.length ? { especies: d.especies } : {}),
  ...(d.etiqueta?.trim() ? { etiqueta: d.etiqueta.trim() } : {}),
  ...(d.capacidad && d.capacidad > 0 ? { capacidad: Math.round(d.capacidad) } : {}),
})

/** Encuentros virtuales o presenciales (con mapa y RSVP). */
export class CreadorEncuentro extends CreadorPublicacion<PublicacionEncuentro, DatosEncuentro> {
  protected crearPublicacion(d: DatosEncuentro, autor: User): PublicacionEncuentro {
    const privado = esPrivado(autor, d)
    if (d.tipo === 'virtual') {
      const v: Virtual = {
        ...base(autor, privado), tipo: 'virtual', titulo: d.titulo.trim(), modalidad: d.modalidad,
        actividades: d.actividades, cuando: d.cuando.trim(), miembros: [autor.nombre], ...extras(d),
      }
      return v
    }
    const p: Presencial = {
      ...base(autor, privado), tipo: 'presencial', titulo: d.titulo.trim(), lugar: d.lugar.trim(), ciudad: d.ciudad,
      fecha: d.fecha, hora: d.hora, rsvp: { [autor.id]: { nombre: autor.nombre, resp: 'asistire' } }, ...extras(d),
    }
    return p
  }

  protected textoEvaluable(d: DatosEncuentro): string {
    const comun = `${d.descripcion ?? ''} ${d.etiqueta ?? ''}`
    return d.tipo === 'virtual' ? `${d.titulo} ${d.cuando} ${comun}` : `${d.titulo} ${d.lugar} ${comun}`
  }
}

/** Salas grupales (chat de manada) creadas desde Social; el creador queda como primer integrante. */
export class CreadorSala extends CreadorPublicacion<Sala, DatosSala> {
  protected crearPublicacion(d: DatosSala, autor: User): Sala {
    const privado = esPrivado(autor, d)
    return {
      id: `g-${nuevoId()}`, owner: autor.id, tipo: 'grupo', nombre: d.nombre.trim(), compartida: true, miembros: [autor.id],
      sub: privado ? 'Sala privada Modo Patita' : 'Sala abierta', createdAt: new Date().toISOString(), privado,
      mensajes: [{ id: nuevoId(), autor: autor.nombre, autorId: autor.id, texto: `${autor.nombre} creó la sala. ¡Bienvenidos!` }],
      ...extras(d),
    }
  }

  protected textoEvaluable(d: DatosSala): string {
    return `${d.nombre} ${d.descripcion ?? ''} ${d.etiqueta ?? ''}`
  }
}

/** Alertas de therian perdido: recompensa, estado, comentarios y contacto. */
export class CreadorAlertaPerdido extends CreadorPublicacion<AlertaTherianPerdido, DatosAlerta> {
  protected crearPublicacion(d: DatosAlerta, autor: User): AlertaTherianPerdido {
    return {
      ...base(autor, esPatitaActiva(autor)), tipo: 'perdido', nombre: d.nombre.trim(), descripcion: d.descripcion.trim(),
      zona: d.zona.trim(), recompensa: d.recompensa.trim(), estado: d.estado, reportaRol: d.reportaRol, comentarios: [],
    }
  }

  protected textoEvaluable(d: DatosAlerta): string {
    return `${d.nombre} ${d.descripcion} ${d.zona} ${d.recompensa}`
  }
}
