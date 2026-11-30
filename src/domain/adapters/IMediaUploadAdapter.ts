export type TipoMedia = 'avatar' | 'cover' | 'card'

/**
 * Contrato de carga de imágenes (Adapter). La UI solo conoce esta interfaz:
 * hoy la implementa LocalCanvasMediaAdapter y mañana puede implementarla un cliente de API/almacenamiento.
 */
export interface IMediaUploadAdapter {
  /** Procesa el archivo y devuelve una URL lista para renderizar en un <img> o como background. */
  upload(file: File, kind: TipoMedia): Promise<string>
}

export class ErrorMedia extends Error {}
