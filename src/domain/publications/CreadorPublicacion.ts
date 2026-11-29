import type { AlertaTherianPerdido, Presencial, PublicacionEncuentro, User, Virtual } from '../../data'
import type { DatosAlerta, DatosPresencial, DatosVirtual, IFiltroLenguaje, ResultadoFiltro } from '../tipos'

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

const base = (autor: User, privado: boolean) => ({
  id: nuevoId(), creadorId: autor.id, creador: autor.nombre, privado, ts: Date.now(),
})

/** Encuentros virtuales o presenciales (con mapa y RSVP). */
export class CreadorEncuentro extends CreadorPublicacion<PublicacionEncuentro, DatosEncuentro> {
  protected crearPublicacion(d: DatosEncuentro, autor: User): PublicacionEncuentro {
    const privado = autor.patita && autor.edad >= 18
    if (d.tipo === 'virtual') {
      const v: Virtual = {
        ...base(autor, privado), tipo: 'virtual', titulo: d.titulo.trim(), modalidad: d.modalidad,
        actividades: d.actividades, cuando: d.cuando.trim(), miembros: [autor.nombre],
      }
      return v
    }
    const p: Presencial = {
      ...base(autor, privado), tipo: 'presencial', titulo: d.titulo.trim(), lugar: d.lugar.trim(), ciudad: d.ciudad,
      fecha: d.fecha, hora: d.hora, rsvp: { [autor.id]: { nombre: autor.nombre, resp: 'asistire' } },
    }
    return p
  }

  protected textoEvaluable(d: DatosEncuentro): string {
    return d.tipo === 'virtual' ? `${d.titulo} ${d.cuando}` : `${d.titulo} ${d.lugar}`
  }
}

/** Alertas de therian perdido: recompensa, estado, comentarios y contacto. */
export class CreadorAlertaPerdido extends CreadorPublicacion<AlertaTherianPerdido, DatosAlerta> {
  protected crearPublicacion(d: DatosAlerta, autor: User): AlertaTherianPerdido {
    return {
      ...base(autor, autor.patita && autor.edad >= 18), tipo: 'perdido', nombre: d.nombre.trim(), descripcion: d.descripcion.trim(),
      zona: d.zona.trim(), recompensa: d.recompensa.trim(), estado: d.estado, reportaRol: d.reportaRol, comentarios: [],
    }
  }

  protected textoEvaluable(d: DatosAlerta): string {
    return `${d.nombre} ${d.descripcion} ${d.zona} ${d.recompensa}`
  }
}
