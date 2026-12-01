import type { IMediaUploadAdapter, TipoMedia } from './IMediaUploadAdapter'

/** Registro estructurado de una subida (se emite al terminar, con éxito o con error). */
export interface RegistroSubida {
  evento: 'media.upload'
  adaptador: string
  tipo: TipoMedia
  bytes: number
  ms: number
  resultado: 'ok' | 'error'
  error?: string
}

export type EscritorLog = (registro: RegistroSubida) => void

const escritorConsola: EscritorLog = (r) => {
  if (r.resultado === 'ok') console.info('[media]', r)
  else console.error('[media]', r)
}

/**
 * Decorator: envuelve cualquier `IMediaUploadAdapter` y le agrega medición de tiempos y registro de errores
 * sin modificar al adaptador envuelto ni a la UI (ambos solo conocen el contrato). Los errores se re-lanzan intactos.
 */
export class MediaUploadLogDecorator implements IMediaUploadAdapter {
  private readonly envuelto: IMediaUploadAdapter
  private readonly nombre: string
  private readonly escribir: EscritorLog

  constructor(envuelto: IMediaUploadAdapter, nombre: string, escribir: EscritorLog = escritorConsola) {
    this.envuelto = envuelto
    this.nombre = nombre
    this.escribir = escribir
  }

  async upload(file: File, kind: TipoMedia): Promise<string> {
    const t0 = performance.now()
    const base = { evento: 'media.upload', adaptador: this.nombre, tipo: kind, bytes: file.size } as const
    try {
      const url = await this.envuelto.upload(file, kind)
      this.escribir({ ...base, ms: Math.round(performance.now() - t0), resultado: 'ok' })
      return url
    } catch (e) {
      this.escribir({ ...base, ms: Math.round(performance.now() - t0), resultado: 'error', error: e instanceof Error ? e.message : String(e) })
      throw e
    }
  }
}
