import type { CategoriaReporte, User } from '../../data'
import type { MotorEventosComunidad } from '../events/MotorEventosComunidad'
import { fallo, ok, type ContextoModeracion, type IFiltroLenguaje, type IRepositorioDB, type IRepositorioDiccionario, type Resultado } from '../tipos'

export const AVISO_BLOQUEO = 'Bloqueado: detectamos lenguaje agresivo. Se te asignó el cartel público «Therianfóbico».'

export class ServicioModeracion {
  private readonly repo: IRepositorioDB
  private readonly filtro: IFiltroLenguaje
  private readonly diccionario: IRepositorioDiccionario
  private readonly motor: MotorEventosComunidad

  constructor(repo: IRepositorioDB, filtro: IFiltroLenguaje, diccionario: IRepositorioDiccionario, motor: MotorEventosComunidad) {
    this.repo = repo
    this.filtro = filtro
    this.diccionario = diccionario
    this.motor = motor
  }

  /** Evalúa un texto; si hay insulto, bloquea y emite el evento que marca al autor. */
  verificar(autor: User, texto: string, contexto: ContextoModeracion): Resultado {
    if (this.filtro.evaluar(texto).permitido) return ok()
    return this.reportar(autor, texto, contexto)
  }

  /** Registra el bloqueo (también lo usan las fábricas de publicaciones). */
  reportar(autor: User, texto: string, contexto: ContextoModeracion): Resultado {
    this.motor.emitir({ tipo: 'insulto-detectado', autorId: autor.id, autor: autor.nombre, contexto, extracto: texto })
    return fallo(AVISO_BLOQUEO)
  }

  quitarEtiqueta(admin: User, objetivoId: string): Resultado {
    this.motor.emitir({ tipo: 'etiqueta-quitada', usuarioId: objetivoId, adminNombre: admin.nombre })
    return ok()
  }

  actualizarDiccionario(admin: User, palabras: string[]): Resultado {
    const limpias = [...new Set(palabras.map((p) => p.trim().toLowerCase()).filter(Boolean))]
    this.diccionario.guardar(limpias)
    this.motor.emitir({ tipo: 'diccionario-actualizado', adminNombre: admin.nombre })
    return ok()
  }

  /** Guarda el reporte de forma persistente y avisa a los Administradores. */
  reportarProblema(autor: User, categoria: CategoriaReporte, detalle: string): Resultado {
    const d = detalle.trim()
    if (d.length < 10) return fallo('Contanos un poco más: el detalle necesita al menos 10 caracteres.')
    if (d.length > 600) return fallo('El detalle puede tener hasta 600 caracteres.')
    this.repo.mutar((db) => ({
      ...db,
      reportes: [{ id: Math.random().toString(36).slice(2, 9), createdAt: new Date().toISOString(), autorId: autor.id, autor: autor.nombre, categoria, detalle: d }, ...db.reportes].slice(0, 100),
    }))
    this.motor.emitir({ tipo: 'problema-reportado', autor: autor.nombre, categoria })
    return ok()
  }

  get repositorio(): IRepositorioDB {
    return this.repo
  }
}
