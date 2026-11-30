import { useState } from 'react'
import { useMe, useStore } from './store'

export const TEXTO_PATITA = 'Si sos fetichista y no querés que se enteren de tus actos, cliqueá aquí'

/** Alterna el Modo Patita +18 (REQ-11) vía el Proxy de seguridad; expone el motivo si se bloquea. */
export function useAlternarPatita() {
  const me = useMe()
  const { activarPatita } = useStore()
  const [error, setError] = useState('')
  const alternar = async () => {
    const r = await activarPatita(!me.patita)
    setError(r.ok ? '' : r.motivo)
    return r
  }
  return { error, alternar, limpiar: () => setError('') }
}
