import { CIUDADES } from '../../data'
import type { IServicioMapa } from '../tipos'

/** Adapter: traduce una ciudad (coordenadas) a URL de OpenStreetMap, sin API keys. */
export class AdaptadorMapaOSM implements IServicioMapa {
  private static readonly DELTA = 0.025

  urlEmbed(ciudad: string): string | null {
    const c = CIUDADES[ciudad]
    if (!c) return null
    const [lat, lon] = c
    const d = AdaptadorMapaOSM.DELTA
    return `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`
  }

  urlEnlace(ciudad: string): string | null {
    const c = CIUDADES[ciudad]
    if (!c) return null
    return `https://www.openstreetmap.org/?mlat=${c[0]}&mlon=${c[1]}#map=15/${c[0]}/${c[1]}`
  }
}
