const rtf = new Intl.RelativeTimeFormat('es-AR', { numeric: 'auto', style: 'short' })

/** ISO de un registro: usa `createdAt` y, para datos guardados antes de ese campo, cae al `ts` numérico. */
export function isoDe(x: { createdAt?: string; ts?: number }): string {
  return x.createdAt ?? new Date(x.ts ?? 0).toISOString()
}

/** «recién», «hace 12 min», «hace 3 h», «ayer», «hace 4 d» o la fecha corta si pasó más de una semana. */
export function formatRelativeTime(isoDate: string, ahora: number = Date.now()): string {
  const t = Date.parse(isoDate)
  if (Number.isNaN(t)) return ''
  const seg = Math.max(0, Math.round((ahora - t) / 1000))
  if (seg < 60) return 'recién'
  const min = Math.floor(seg / 60)
  if (min < 60) return rtf.format(-min, 'minute')
  const h = Math.floor(min / 60)
  if (h < 24) return rtf.format(-h, 'hour')
  const d = Math.floor(h / 24)
  if (d < 7) return rtf.format(-d, 'day')
  return new Date(t).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

// Un único temporizador compartido (1 min) para refrescar todos los «hace X».
const oyentes = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null
let minuto = Math.floor(Date.now() / 60000)

export function suscribirMinuto(cb: () => void): () => void {
  oyentes.add(cb)
  if (!timer) {
    timer = setInterval(() => {
      minuto = Math.floor(Date.now() / 60000)
      oyentes.forEach((f) => f())
    }, 60000)
  }
  return () => {
    oyentes.delete(cb)
    if (oyentes.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}
export const minutoActual = (): number => minuto
