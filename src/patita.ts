import { useState } from 'react'
import { comunidad, useMe } from './store'

export const TEXTO_PATITA = 'Si sos fetichista y no querés que se enteren de tus actos, cliqueá aquí'

/** Alterna el Modo Patita +18 (REQ-11) vía el Proxy de seguridad; expone el motivo si se bloquea. */
export function useAlternarPatita() {
  const me = useMe()
  const [error, setError] = useState('')
  const alternar = () => {
    const r = comunidad.activarPatita(me, !me.patita)
    setError(r.ok ? '' : r.motivo)
    return r
  }
  return { error, alternar, limpiar: () => setError('') }
}
