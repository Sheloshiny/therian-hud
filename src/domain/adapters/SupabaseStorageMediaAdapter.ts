import { obtenerSupabase } from '../../supabaseClient'
import { describirError } from '../supabase/errores'
import { ErrorMedia, type IMediaUploadAdapter, type TipoMedia } from './IMediaUploadAdapter'
import { recortarEnCanvas } from './LocalCanvasMediaAdapter'

const BUCKET = 'media'

function aBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((webp) => {
      if (webp && webp.type === 'image/webp') return resolve(webp)
      canvas.toBlob((jpg) => (jpg ? resolve(jpg) : reject(new ErrorMedia('Tu navegador no pudo procesar la imagen.'))), 'image/jpeg', 0.82)
    }, 'image/webp', 0.82)
  })
}

/**
 * Modo Supabase: recorta y comprime igual que el adaptador local, pero sube el resultado al bucket público
 * `media` (carpeta = id del usuario; las políticas de la migración 6 solo dejan escribir ahí) y devuelve la URL pública.
 */
export class SupabaseStorageMediaAdapter implements IMediaUploadAdapter {
  async upload(file: File, kind: TipoMedia): Promise<string> {
    const canvas = await recortarEnCanvas(file, kind)
    const blob = await aBlob(canvas)
    const sb = obtenerSupabase()
    const { data: sesion, error: errSesion } = await sb.auth.getUser()
    if (errSesion || !sesion.user) throw new ErrorMedia(describirError('Tenés que iniciar sesión para subir imágenes', errSesion ?? { message: 'Sin sesión' }))
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
    const ruta = `${sesion.user.id}/${kind}-${Date.now()}.${ext}`
    const { error } = await sb.storage.from(BUCKET).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false })
    if (error) throw new ErrorMedia(describirError('No se pudo subir la imagen', error))
    return sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl
  }
}
