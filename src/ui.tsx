import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Ban, Check, SearchX, X } from 'lucide-react'
import { AVES, CIUDADES, ESPECIES, type Alcance } from './data'

type Variante = 'primario' | 'secundario' | 'contorno' | 'peligro' | 'oscuro'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-accent text-white',
  secundario: 'bg-white text-black',
  contorno: 'bg-transparent text-accent border-accent shadow-[3px_3px_0_0_var(--accent)]',
  peligro: 'bg-peligro text-white',
  oscuro: 'bg-black text-white',
}

export function Btn({
  variante = 'primario', pildora, className = '', ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; pildora?: boolean }) {
  return (
    <button
      {...p}
      className={`inline-flex min-h-12 items-center justify-center gap-2 border-2 border-black px-4 font-bold shadow-nb transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${pildora ? 'rounded-full' : 'rounded-lg'} ${VARIANTES[variante]} ${className}`}
    />
  )
}

export function Chip({ children, activo, onClick, color, tono = 'blanco' }: {
  children: ReactNode; activo?: boolean; onClick?: () => void; color?: string; tono?: 'blanco' | 'accent' | 'negro' | 'rojo'
}) {
  const tonos = { blanco: 'bg-white text-black', accent: 'bg-accent text-white', negro: 'bg-black text-white', rojo: 'bg-peligro text-white' }
  const cls = `inline-flex items-center gap-1 rounded-full border-2 border-black px-3 text-sm font-bold ${onClick ? 'min-h-11' : 'min-h-7'} ${activo ? 'bg-accent text-white' : tonos[tono]}`
  if (onClick)
    return (
      <button type="button" onClick={onClick} aria-pressed={!!activo} className={cls} style={!activo && color ? { background: color } : undefined}>
        {children}
      </button>
    )
  return <span className={cls} style={color ? { background: color } : undefined}>{children}</span>
}

export function Fobico() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border-2 border-black bg-peligro px-2 py-0.5 text-xs font-bold text-white">
      <Ban size={12} aria-hidden /> Therianfóbico
    </span>
  )
}

// Avatar local en SVG: cara + orejas según especie (sin imágenes externas)
export function Avatar({ especies, color, size = 64 }: { especies: string[]; color: string; size?: number }) {
  const e = especies[0] ?? ''
  const ave = AVES.includes(e)
  const canido = ['Lobo', 'Zorro', 'Perro', 'Coyote'].includes(e)
  const felino = ['Gato', 'Tigre', 'Murciélago'].includes(e)
  const redondas = ['Oso', 'Mapache'].includes(e)
  const largas = e === 'Conejo'
  const cuernos = ['Dragón', 'Ciervo', 'Serpiente'].includes(e)
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={e ? `Avatar de ${e}` : 'Avatar'} className="shrink-0">
      <circle cx="32" cy="32" r="30" fill={color} stroke="#000" strokeWidth="3" />
      <g stroke="#000" strokeWidth="3" strokeLinejoin="round" fill="#fff">
        {canido && (<><path d="M14 30 12 8l16 12Z" /><path d="M50 30 52 8 36 20Z" /></>)}
        {felino && (<><path d="M15 30 17 10l13 10Z" /><path d="M49 30 47 10 34 20Z" /></>)}
        {largas && (<><rect x="18" y="2" width="9" height="26" rx="4.5" /><rect x="37" y="2" width="9" height="26" rx="4.5" /></>)}
        {redondas && (<><circle cx="16" cy="19" r="7" /><circle cx="48" cy="19" r="7" /></>)}
        {cuernos && (<><path d="M20 22 14 6M44 22 50 6" fill="none" /></>)}
        <ellipse cx="32" cy="36" rx="19" ry="17" />
      </g>
      <circle cx="25" cy="33" r="3" fill="#000" />
      <circle cx="39" cy="33" r="3" fill="#000" />
      {ave ? <path d="M27 40h10l-5 8Z" fill="#facc15" stroke="#000" strokeWidth="2.5" strokeLinejoin="round" /> : <path d="M28 42q4 4 8 0" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />}
      {!ave && e && <ellipse cx="32" cy="39" rx="2.5" ry="2" fill="#000" />}
    </svg>
  )
}

export function Modal({ titulo, onClose, children }: { titulo: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-2xl border-2 border-black bg-white shadow-nb-lg sm:rounded-2xl">
        <div className="flex items-center justify-between border-b-2 border-black bg-paper px-4 py-2">
          <h2 className="text-lg font-bold">{titulo}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="grid size-11 place-items-center rounded-lg border-2 border-black bg-white shadow-nb"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  )
}

export function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm font-bold">{label}</span>
      {children}
    </label>
  )
}

export const inputCls = 'min-h-12 w-full rounded-lg border-2 border-black bg-white px-3 text-base shadow-[2px_2px_0_0_#000] placeholder:text-soft/70'

export function Interruptor({ activo, onChange, disabled, label }: { activo: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={label} disabled={disabled} onClick={() => onChange(!activo)}
      className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-black transition-colors ${activo ? 'bg-accent' : 'bg-white'}`}>
      <span className={`absolute top-0.5 size-6 rounded-full border-2 border-black bg-white transition-all ${activo ? 'left-6' : 'left-0.5'}`} />
    </button>
  )
}

export function Vacio({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="m-4 flex flex-col items-center gap-3 rounded-2xl border-2 border-black bg-white p-6 text-center shadow-nb">
      <SearchX size={40} aria-hidden />
      <p className="text-lg font-bold">{titulo}</p>
      {texto && <p className="text-soft">{texto}</p>}
      {accion}
    </div>
  )
}

export function SelectorEspecies({ valor, onChange, excluir = [] }: { valor: string[]; onChange: (v: string[]) => void; excluir?: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ESPECIES.filter((e) => !excluir.includes(e)).map((e) => {
        const on = valor.includes(e)
        return (
          <Chip key={e} activo={on} onClick={() => onChange(on ? valor.filter((x) => x !== e) : [...valor, e])}>
            {on && <Check size={14} aria-hidden />}{e}
          </Chip>
        )
      })}
    </div>
  )
}

export function SelectorAlcance({ alcance, ciudad, km, onChange }: {
  alcance: Alcance; ciudad: string; km: number; onChange: (p: { alcance: Alcance; ciudad: string; km: number }) => void
}) {
  const set = (p: Partial<{ alcance: Alcance; ciudad: string; km: number }>) => onChange({ alcance, ciudad, km, ...p })
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        {(['zona', 'global'] as const).map((a) => (
          <Btn key={a} type="button" variante={alcance === a ? 'primario' : 'secundario'} onClick={() => set({ alcance: a })} aria-pressed={alcance === a}>
            {a === 'zona' ? 'Por zona' : 'Global'}
          </Btn>
        ))}
      </div>
      {alcance === 'zona' && (
        <div className="mt-3 rounded-lg border-2 border-black bg-paper/50 p-3">
          <Campo label="Ciudad">
            <select className={inputCls} value={ciudad} onChange={(e) => set({ ciudad: e.target.value })}>
              {Object.keys(CIUDADES).map((c) => <option key={c}>{c}</option>)}
            </select>
          </Campo>
          <Campo label={`Distancia máxima: ${km} km`}>
            <input type="range" min={25} max={800} step={25} value={km} onChange={(e) => set({ km: Number(e.target.value) })} className="h-11 w-full accent-accent" />
          </Campo>
        </div>
      )}
    </div>
  )
}
