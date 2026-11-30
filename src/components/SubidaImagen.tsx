import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { ErrorMedia, type TipoMedia } from '../domain/adapters/IMediaUploadAdapter'
import { media } from '../store'
import { Aviso, Btn } from '../ui'

const ASPECTO: Record<TipoMedia, string> = { avatar: 'size-20 rounded-full', cover: 'h-20 w-full rounded-xl', card: 'h-28 w-[5.25rem] rounded-xl' }

/** Carga de imagen con previsualización, estado de carga/error y opción de quitarla (vía IMediaUploadAdapter). */
export function SubidaImagen({ kind, valor, onChange, etiqueta }: { kind: TipoMedia; valor?: string; onChange: (url: string | undefined) => void; etiqueta: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const elegir = async (file: File | undefined) => {
    if (!file) return
    setError('')
    setCargando(true)
    try {
      onChange(await media.upload(file, kind))
    } catch (e) {
      setError(e instanceof ErrorMedia ? e.message : 'No pudimos cargar la imagen. Probá con otra.')
    } finally {
      setCargando(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-ink">{etiqueta}</p>
      <div className="flex items-center gap-3">
        <div className={`${ASPECTO[kind]} grid shrink-0 place-items-center overflow-hidden border border-edge/20 bg-surface-field text-ink-muted`}>
          {cargando ? <Loader2 size={22} className="animate-spin" aria-label="Cargando imagen" />
            : valor ? <img src={valor} alt={`Vista previa: ${etiqueta}`} className="size-full object-cover" /> : <ImagePlus size={22} aria-hidden />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn type="button" variante="secundario" disabled={cargando} onClick={() => input.current?.click()}><ImagePlus size={16} aria-hidden /> {valor ? 'Cambiar' : 'Subir imagen'}</Btn>
          {valor && <Btn type="button" variante="secundario" disabled={cargando} onClick={() => onChange(undefined)} aria-label={`Quitar ${etiqueta.toLowerCase()}`}><Trash2 size={16} aria-hidden /> Quitar</Btn>}
        </div>
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={etiqueta} onChange={(e) => void elegir(e.target.files?.[0])} />
      </div>
      {error && <div className="mt-2"><Aviso>{error}</Aviso></div>}
    </div>
  )
}
