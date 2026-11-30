import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

/** CTA principal: elevación y shimmer en hover, ripple al clic y estado de carga con spinner. */
export function BotonCTA({ cargando, textoCargando = 'Conectando...', children, className = '', onClick, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { cargando?: boolean; textoCargando?: string; children: ReactNode }) {
  const [ondas, setOndas] = useState<{ id: number; x: number; y: number }[]>([])
  const alClic = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const id = Date.now() + Math.random()
    setOndas((o) => [...o, { id, x: e.clientX - r.left, y: e.clientY - r.top }])
    window.setTimeout(() => setOndas((o) => o.filter((x) => x.id !== id)), 560)
    onClick?.(e)
  }
  return (
    <button {...p} disabled={p.disabled || cargando} onClick={alClic} aria-busy={cargando}
      className={`btn-cta btn-cta-gradient inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-base font-bold shadow-[0_10px_22px_-10px_color-mix(in_srgb,var(--cta-a)_80%,transparent)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-[0.99] disabled:cursor-wait disabled:opacity-90 ${className}`}>
      {cargando ? <><Loader2 size={19} className="animate-spin" aria-hidden /> {textoCargando}</> : children}
      {ondas.map((o) => <span key={o.id} className="ripple-dot" style={{ left: o.x, top: o.y }} aria-hidden />)}
    </button>
  )
}
