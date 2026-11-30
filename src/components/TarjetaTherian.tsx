import type { ReactNode } from 'react'
import { Avatar } from '../ui'

/** Tarjeta degradada de Descubrir; también se usa como vista previa en vivo del editor. */
export function TarjetaTherian({ titulo, subtitulo, chips = [], especies, color, extra, foto }: {
  titulo: string; subtitulo: string; chips?: string[]; especies: string[]; color: string; extra?: ReactNode; foto?: string
}) {
  return (
    <div className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-3xl p-4 shadow-xl" style={{ backgroundImage: 'var(--card-gradient)' }}>
      {foto && <img src={foto} alt="" className="pointer-events-none absolute inset-0 size-full object-cover" draggable={false} />}
      <div className="relative flex justify-end">{extra}</div>
      <div className="relative grid flex-1 place-items-center">{!foto && <Avatar especies={especies} color={color} size={150} />}</div>
      <div className="relative rounded-2xl bg-black/45 p-3 text-white">
        <p className="text-xl font-bold leading-tight">{titulo}</p>
        <p className="text-sm font-semibold">{subtitulo}</p>
        {chips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {chips.map((c) => <span key={c} className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-semibold">{c}</span>)}
          </div>
        )}
      </div>
    </div>
  )
}
