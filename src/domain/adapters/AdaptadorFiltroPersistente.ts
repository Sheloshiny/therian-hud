import type { IFiltroLenguaje, IRepositorioDiccionario, ResultadoFiltro } from '../tipos'

export const normalizar = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-zñ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Adapter: adapta el diccionario persistido (base + palabras del Administrador)
 * a la interfaz IFiltroLenguaje. Intercambiable por una API externa de moderación.
 */
export class AdaptadorFiltroPersistente implements IFiltroLenguaje {
  private readonly repoPalabras: IRepositorioDiccionario

  constructor(repoPalabras: IRepositorioDiccionario) {
    this.repoPalabras = repoPalabras
  }

  evaluar(texto: string): ResultadoFiltro {
    const t = ` ${normalizar(texto)} `
    const palabra = this.repoPalabras
      .palabras()
      .map(normalizar)
      .find((p) => p.length > 0 && t.includes(` ${p} `))
    return palabra ? { permitido: false, palabra } : { permitido: true }
  }
}
