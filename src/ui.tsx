import { createPortal } from 'react-dom'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Ban, Check, SearchX, X } from 'lucide-react'
import { CIUDADES, ESPECIES, type Alcance } from './data'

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

// Avatar local en SVG: silueta geométrica mínima por especie (formas planas, sin detalles ni imágenes externas)
const OJOS = (y = 33, sep = 8) => (<><circle cx={32 - sep} cy={y} r="2.6" className="fill-ink" /><circle cx={32 + sep} cy={y} r="2.6" className="fill-ink" /></>)

const FORMAS: Record<string, ReactNode> = {
  Lobo: (<><polygon points="14,8 27,22 37,22 50,8 50,36 32,56 14,36" />{OJOS(32, 8)}</>),
  Zorro: (<><polygon points="8,12 25,26 39,26 56,12 32,56" />{OJOS(33, 7)}</>),
  Coyote: (<><polygon points="16,6 28,22 36,22 48,6 46,38 32,56 18,38" />{OJOS(32, 7)}</>),
  Perro: (<><ellipse cx="15" cy="30" rx="6" ry="14" className="fill-ink" /><ellipse cx="49" cy="30" rx="6" ry="14" className="fill-ink" /><circle cx="32" cy="34" r="16" />{OJOS(32, 7)}<ellipse cx="32" cy="43" rx="3.4" ry="2.6" className="fill-ink" /></>),
  Gato: (<><circle cx="32" cy="36" r="18" /><polygon points="15,28 16,8 30,20" /><polygon points="49,28 48,8 34,20" />{OJOS(35, 8)}</>),
  Tigre: (<><circle cx="32" cy="36" r="18" /><polygon points="15,28 16,10 29,20" /><polygon points="49,28 48,10 35,20" /><rect x="30" y="19" width="4" height="9" rx="2" className="fill-ink" />{OJOS(37, 9)}</>),
  Oso: (<><circle cx="32" cy="36" r="18" /><circle cx="15" cy="20" r="7" /><circle cx="49" cy="20" r="7" />{OJOS(34, 8)}</>),
  Ciervo: (<><ellipse cx="32" cy="40" rx="15" ry="17" /><path d="M22 26 15 12M15 19h-4M42 26l7-14M49 19h4" fill="none" strokeWidth="3.5" strokeLinecap="round" className="stroke-surface" />{OJOS(38, 7)}</>),
  Conejo: (<><ellipse cx="32" cy="42" rx="15" ry="14" /><ellipse cx="24" cy="18" rx="5" ry="15" /><ellipse cx="40" cy="18" rx="5" ry="15" />{OJOS(41, 7)}</>),
  Mapache: (<><circle cx="32" cy="36" r="18" /><circle cx="17" cy="21" r="6" /><circle cx="47" cy="21" r="6" /><rect x="14" y="29" width="36" height="9" rx="4.5" className="fill-ink" /><circle cx="24" cy="33.5" r="2.4" className="fill-surface" /><circle cx="40" cy="33.5" r="2.4" className="fill-surface" /></>),
  Dragón: (<><circle cx="32" cy="38" r="17" /><polygon points="18,26 14,8 28,20" /><polygon points="46,26 50,8 36,20" />{OJOS(36, 8)}</>),
  Serpiente: (<><polygon points="32,12 52,36 32,56 12,36" />{OJOS(34, 7)}</>),
  Búho: (<><circle cx="32" cy="36" r="19" /><polygon points="15,26 14,10 27,19" /><polygon points="49,26 50,10 37,19" /><circle cx="23" cy="34" r="7" className="fill-ink" /><circle cx="41" cy="34" r="7" className="fill-ink" /><circle cx="23" cy="34" r="2.6" className="fill-surface" /><circle cx="41" cy="34" r="2.6" className="fill-surface" /></>),
  Cuervo: (<><circle cx="30" cy="34" r="19" /><polygon points="49,30 62,36 49,42" className="fill-ink" /><circle cx="26" cy="31" r="2.6" className="fill-ink" /></>),
  Halcón: (<><circle cx="32" cy="34" r="19" /><polygon points="25,40 39,40 32,56" className="fill-ink" /><rect x="15" y="25" width="34" height="3.5" rx="1.75" className="fill-ink" />{OJOS(33, 8)}</>),
  Murciélago: (<><ellipse cx="32" cy="40" rx="13" ry="14" /><polygon points="21,34 3,12 17,50" /><polygon points="43,34 61,12 47,50" />{OJOS(38, 6)}</>),
}

export function Avatar({ especies, color, size = 64, src }: { especies: string[]; color: string; size?: number; src?: string }) {
  if (src) return <img src={src} alt="Foto de perfil" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  const e = especies[0] ?? ''
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={e ? `Avatar de ${e}` : 'Avatar'} className="shrink-0">
      <defs><clipPath id="av-clip"><circle cx="32" cy="32" r="30" /></clipPath></defs>
      <circle cx="32" cy="32" r="30" fill={color} />
      <g clipPath="url(#av-clip)" className="fill-surface">
        {FORMAS[e] ?? (<><circle cx="32" cy="34" r="18" />{OJOS(33, 8)}</>)}
      </g>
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
