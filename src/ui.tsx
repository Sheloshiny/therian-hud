import { createPortal } from 'react-dom'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Ban, Check, SearchX, X } from 'lucide-react'
import { AVES, CIUDADES, ESPECIES, type Alcance } from './data'

type Variante = 'primario' | 'secundario' | 'contorno' | 'peligro' | 'suave'

const VARIANTES: Record<Variante, string> = {
  primario: 'btn-cta-gradient shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--cta-a)_70%,transparent)] hover:brightness-110',
  secundario: 'border border-edge/20 bg-surface/80 text-ink hover:bg-surface-field',
  contorno: 'border border-brand bg-transparent text-brand hover:bg-brand/10',
  peligro: 'bg-danger text-on-danger hover:brightness-110',
  suave: 'bg-brand/12 text-brand hover:bg-brand/20',
}

export function Btn({
  variante = 'primario', pildora, className = '', ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; pildora?: boolean }) {
  return (
    <button
      {...p}
      className={`inline-flex min-h-11 items-center justify-center gap-2 px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${pildora ? 'rounded-full' : 'rounded-xl'} ${VARIANTES[variante]} ${className}`}
    />
  )
}

export function Chip({ children, activo, onClick, color, tono = 'neutro' }: {
  children: ReactNode; activo?: boolean; onClick?: () => void; color?: string; tono?: 'neutro' | 'marca' | 'peligro' | 'exito' | 'aviso'
}) {
  const tonos = {
    neutro: 'bg-surface-field text-ink-soft border-edge/15',
    marca: 'bg-brand/15 text-brand border-brand/30',
    peligro: 'bg-danger/15 text-danger border-danger/30',
    exito: 'bg-success/15 text-success border-success/30',
    aviso: 'bg-warn/15 text-warn border-warn/30',
  }
  const cls = `inline-flex items-center gap-1 rounded-full border px-3 text-sm font-medium ${onClick ? 'min-h-11 transition active:scale-95' : 'min-h-7 text-xs'} ${activo ? 'border-brand bg-brand text-on-brand' : tonos[tono]}`
  if (onClick)
    return (
      <button type="button" onClick={onClick} aria-pressed={!!activo} className={cls}>
        {children}
      </button>
    )
  return <span className={cls} style={color ? { borderColor: color } : undefined}>{children}</span>
}

export function Fobico() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-danger px-2 py-0.5 text-xs font-bold text-on-danger">
      <Ban size={12} aria-hidden /> Therianfóbico
    </span>
  )
}

// Avatar local en SVG: cara + orejas según especie (sin imágenes externas)
export function Avatar({ especies, color, size = 64, src }: { especies: string[]; color: string; size?: number; src?: string }) {
  if (src) return <img src={src} alt="Foto de perfil" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  const e = especies[0] ?? ''
  const ave = AVES.includes(e)
  const canido = ['Lobo', 'Zorro', 'Perro', 'Coyote'].includes(e)
  const felino = ['Gato', 'Tigre', 'Murciélago'].includes(e)
  const redondas = ['Oso', 'Mapache'].includes(e)
  const largas = e === 'Conejo'
  const cuernos = ['Dragón', 'Ciervo', 'Serpiente'].includes(e)
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={e ? `Avatar de ${e}` : 'Avatar'} className="shrink-0">
      <circle cx="32" cy="32" r="30" fill={color} />
      <g className="fill-surface stroke-ink/40" strokeWidth="2" strokeLinejoin="round">
        {canido && (<><path d="M14 30 12 8l16 12Z" /><path d="M50 30 52 8 36 20Z" /></>)}
        {felino && (<><path d="M15 30 17 10l13 10Z" /><path d="M49 30 47 10 34 20Z" /></>)}
        {largas && (<><rect x="18" y="2" width="9" height="26" rx="4.5" /><rect x="37" y="2" width="9" height="26" rx="4.5" /></>)}
        {redondas && (<><circle cx="16" cy="19" r="7" /><circle cx="48" cy="19" r="7" /></>)}
        {cuernos && (<path d="M20 22 14 6M44 22 50 6" fill="none" strokeWidth="3" strokeLinecap="round" />)}
        <ellipse cx="32" cy="36" rx="19" ry="17" />
      </g>
      <circle cx="25" cy="33" r="3" className="fill-ink" />
      <circle cx="39" cy="33" r="3" className="fill-ink" />
      {ave ? <path d="M27 40h10l-5 8Z" className="fill-warn stroke-ink/40" strokeWidth="2" strokeLinejoin="round" /> : <path d="M28 42q4 4 8 0" fill="none" className="stroke-ink" strokeWidth="2.5" strokeLinecap="round" />}
      {!ave && e && <ellipse cx="32" cy="39" rx="2.5" ry="2" className="fill-ink" />}
    </svg>
  )
}

export function Modal({ titulo, onClose, children, ancho = 'max-w-md' }: { titulo: string; onClose: () => void; children: ReactNode; ancho?: string }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose])
  return createPortal(
    <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}
        className={`surface-popover anim-sheet flex max-h-[92dvh] w-full ${ancho} flex-col rounded-b-none sm:rounded-b-2xl`}>
        <div className="flex items-center justify-between border-b border-edge/10 px-4 py-2">
          <h2 className="text-lg font-bold text-ink">{titulo}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="grid size-11 place-items-center rounded-xl text-ink-soft hover:bg-surface-field"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-sm font-semibold text-ink">{label}</span>
      {children}
    </label>
  )
}

export const inputCls = 'min-h-11 w-full rounded-xl border border-edge/20 bg-surface-field px-3 text-base text-ink transition-shadow placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/20'

/** Selector segmentado tipo píldora (Iniciar sesión / Registro, subsecciones). */
export function Segmentado<T extends string>({ opciones, valor, onChange, label, className = '' }: {
  opciones: { id: T; label: string; icono?: ReactNode }[]; valor: T; onChange: (v: T) => void; label: string; className?: string
}) {
  return (
    <div role="tablist" aria-label={label} className={`grid gap-1 rounded-full border border-edge/15 bg-surface-field/80 p-1 ${className}`} style={{ gridTemplateColumns: `repeat(${opciones.length}, minmax(0, 1fr))` }}>
      {opciones.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={valor === o.id} onClick={() => onChange(o.id)}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition ${valor === o.id ? 'bg-surface text-ink shadow-sm ring-1 ring-edge/10' : 'text-ink-muted hover:text-ink'}`}>
          {o.icono}{o.label}
        </button>
      ))}
    </div>
  )
}

export function Interruptor({ activo, onChange, disabled, label }: { activo: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={label} disabled={disabled} onClick={() => onChange(!activo)}
      className={`relative h-8 w-14 shrink-0 rounded-full border before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-['']  border-edge/25 transition-colors disabled:opacity-50 ${activo ? 'border-brand bg-brand' : 'bg-edge/15'}`}>
      <span className={`absolute top-0.5 size-6 rounded-full shadow transition-all ${activo ? 'left-7 bg-on-brand' : 'left-0.5 bg-surface'}`} />
    </button>
  )
}

export function Vacio({ titulo, texto, accion, icono }: { titulo: string; texto?: string; accion?: ReactNode; icono?: ReactNode }) {
  return (
    <div className="surface-card m-4 flex flex-col items-center gap-3 p-6 text-center">
      <span className="text-ink-muted">{icono ?? <SearchX size={40} aria-hidden />}</span>
      <p className="text-lg font-bold text-ink">{titulo}</p>
      {texto && <p className="text-ink-muted">{texto}</p>}
      {accion}
    </div>
  )
}

export function Aviso({ children, tono = 'peligro' }: { children: ReactNode; tono?: 'peligro' | 'exito' | 'info' }) {
  const t = { peligro: 'bg-danger/15 text-danger border-danger/30', exito: 'bg-success/15 text-success border-success/30', info: 'bg-brand/10 text-ink border-brand/30' }
  return <p role="alert" className={`rounded-xl border px-3 py-2 text-sm font-semibold ${t[tono]}`}>{children}</p>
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
        <div className="mt-3 rounded-xl bg-surface-field p-3">
          <Campo label="Ciudad">
            <select className={inputCls} value={ciudad} onChange={(e) => set({ ciudad: e.target.value })}>
              {Object.keys(CIUDADES).map((c) => <option key={c}>{c}</option>)}
            </select>
          </Campo>
          <Campo label={`Distancia máxima: ${km} km`}>
            <input type="range" min={25} max={800} step={25} value={km} onChange={(e) => set({ km: Number(e.target.value) })} className="h-11 w-full accent-brand" />
          </Campo>
        </div>
      )}
    </div>
  )
}
