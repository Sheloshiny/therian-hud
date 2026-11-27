import * as React from "react"
import { ImagePlus, Link2 } from "lucide-react"
import { toast } from "sonner"
import { inputCls, ghostBtn } from "@/components/blocks/Field"
import { readFile } from "@/store/useProfileExtrasStore"

/** Agrega fotos por URL o desde archivos locales (varios a la vez). */
export function ImageAdder({ onAdd, multiple = true, max }: { onAdd: (urls: string[]) => void; multiple?: boolean; max?: number }) {
  const [url, setUrl] = React.useState("")
  const file = React.useRef<HTMLInputElement>(null)
  const take = (urls: string[]) => {
    const list = max ? urls.slice(0, max) : urls
    if (max && urls.length > max) toast(`Solo entran ${max} fotos más.`)
    if (list.length) onAdd(list)
  }
  const addUrl = () => {
    const u = url.trim()
    if (!/^https?:\/\//i.test(u)) return toast.error("Pegá una URL que empiece con http:// o https://")
    take([u]); setUrl("")
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 basis-48">
        <Link2 size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
        <input aria-label="URL de la foto" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addUrl() } }}
          placeholder="https://… (URL de foto)" className={inputCls + " pl-9"} />
      </div>
      <button type="button" onClick={addUrl} className={ghostBtn}>Agregar URL</button>
      <button type="button" onClick={() => file.current?.click()} className={ghostBtn}><ImagePlus size={18} aria-hidden /> Subir</button>
      <input ref={file} type="file" accept="image/*" multiple={multiple} hidden
        onChange={async (e) => {
          const fs = Array.from(e.target.files ?? [])
          e.target.value = ""
          try { take(await Promise.all(fs.map(readFile))) } catch { toast.error("No pude leer esa imagen.") }
        }} />
    </div>
  )
}
