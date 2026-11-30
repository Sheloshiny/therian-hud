import { ErrorMedia, type IMediaUploadAdapter, type TipoMedia } from './IMediaUploadAdapter'

const MAX_ARCHIVO = 12 * 1024 * 1024 // 12 MB de origen; el resultado pesa ~50–150 KB

/** Tamaño final por tipo de imagen (recorte «cover» centrado). */
export const MEDIDAS: Record<TipoMedia, { w: number; h: number }> = {
  avatar: { w: 256, h: 256 },
  cover: { w: 1200, h: 400 },
  card: { w: 600, h: 800 },
}

export function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new ErrorMedia('No pudimos leer esa imagen. Probá con un JPG, PNG o WebP.'))
    img.src = url
  })
}

/** Valida el archivo, lo lee y lo recorta («cover» centrado) al tamaño del tipo de imagen. Compartido por los adaptadores. */
export async function recortarEnCanvas(file: File, kind: TipoMedia): Promise<HTMLCanvasElement> {
  if (!file.type.startsWith('image/')) throw new ErrorMedia('Elegí un archivo de imagen (JPG, PNG o WebP).')
  if (file.size > MAX_ARCHIVO) throw new ErrorMedia('La imagen pesa más de 12 MB. Elegí una más liviana.')
  const origen = URL.createObjectURL(file)
  try {
    const img = await cargarImagen(origen)
    const { w, h } = MEDIDAS[kind]
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new ErrorMedia('Tu navegador no pudo procesar la imagen.')
    const escala = Math.max(w / img.naturalWidth, h / img.naturalHeight)
    const dw = img.naturalWidth * escala
    const dh = img.naturalHeight * escala
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
    return canvas
  } finally {
    URL.revokeObjectURL(origen)
  }
}

/**
 * Modo local: recorta/redimensiona en un <canvas> y devuelve la imagen como data URL (WebP, JPEG de respaldo)
 * para guardarla en localStorage. El modo Supabase usa `SupabaseStorageMediaAdapter` (misma interfaz).
 */
export class LocalCanvasMediaAdapter implements IMediaUploadAdapter {
  async upload(file: File, kind: TipoMedia): Promise<string> {
    const canvas = await recortarEnCanvas(file, kind)
    const webp = canvas.toDataURL('image/webp', 0.82)
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82)
  }
}
