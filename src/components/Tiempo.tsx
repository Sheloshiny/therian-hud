import { useSyncExternalStore } from 'react'
import { formatRelativeTime, isoDe, minutoActual, suscribirMinuto } from '../tiempo'

/** «hace 12 min» que se actualiza solo cada minuto (admite `createdAt` ISO o el `ts` numérico anterior). */
export function Tiempo({ de, className }: { de: { createdAt?: string; ts?: number }; className?: string }) {
  useSyncExternalStore(suscribirMinuto, minutoActual)
  const iso = isoDe(de)
  return <time dateTime={iso} title={new Date(iso).toLocaleString('es-AR')} className={className}>{formatRelativeTime(iso)}</time>
}
