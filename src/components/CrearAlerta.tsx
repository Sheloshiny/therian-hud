import { useState, type FormEvent } from 'react'
import type { DatosAlerta } from '../domain/tipos'
import { Aviso, Btn, Campo, Modal, inputCls } from '../ui'
import { useStore } from '../store'

export function CrearAlerta({ onClose }: { onClose: () => void }) {
  const { publicarAlerta } = useStore()
  const [enviando, setEnviando] = useState(false)
  const [f, setF] = useState({ nombre: '', descripcion: '', zona: '', recompensa: '' })
  const [rol, setRol] = useState<DatosAlerta['reportaRol']>('Dueño')
  const [estado, setEstado] = useState<DatosAlerta['estado']>('Perdido')
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setEnviando(true)
    const r = await publicarAlerta({ ...f, reportaRol: rol, estado })
    setEnviando(false)
    if (r.ok) onClose()
    else setError(r.motivo)
  }

  return (
    <Modal titulo="Alerta de therian perdido" onClose={onClose}>
      <form onSubmit={enviar}>
        <p className="mb-1 text-sm font-semibold text-ink">¿Quién publica?</p>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {(['Dueño', 'Amigo'] as const).map((r) => <Btn key={r} type="button" variante={rol === r ? 'primario' : 'secundario'} aria-pressed={rol === r} onClick={() => setRol(r)}>{r === 'Dueño' ? 'Soy el dueño' : 'Soy amigo'}</Btn>)}
        </div>
        <Campo label="Nombre del therian"><input className={inputCls} value={f.nombre} onChange={set('nombre')} /></Campo>
        <Campo label="Descripción"><textarea className={`${inputCls} min-h-24 py-2`} value={f.descripcion} onChange={set('descripcion')} placeholder="Especie, vestuario, cómo reacciona…" /></Campo>
        <Campo label="Última zona vista"><input className={inputCls} value={f.zona} onChange={set('zona')} placeholder="Ej: Plaza San Martín, Rosario" /></Campo>
        <Campo label="Recompensa"><input className={inputCls} value={f.recompensa} onChange={set('recompensa')} placeholder="Ej: $30.000 o un abrazo" /></Campo>
        <p className="mb-1 text-sm font-semibold text-ink">Estado</p>
        <div className="grid grid-cols-3 gap-2">
          {(['Perdido', 'Avistado', 'Encontrado'] as const).map((s) => <Btn key={s} type="button" variante={estado === s ? 'primario' : 'secundario'} aria-pressed={estado === s} onClick={() => setEstado(s)} className="px-1">{s}</Btn>)}
        </div>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
        <Btn type="submit" disabled={enviando} className="mt-4 w-full">{enviando ? 'Publicando…' : 'Publicar alerta'}</Btn>
      </form>
    </Modal>
  )
}
