export const CLAVE_MINIMA = 4

export interface ErroresClave {
  actual?: string
  nueva?: string
  confirmar?: string
}

/** Valida el cambio de contraseña de la cuenta activa (clave actual, nueva y confirmación). */
export function validarCambioClave(claveReal: string, actual: string, nueva: string, confirmar: string): ErroresClave {
  const e: ErroresClave = {}
  if (!actual) e.actual = 'Ingresá tu clave actual.'
  else if (actual !== claveReal) e.actual = 'Esa no es tu clave actual.'
  if (nueva.length < CLAVE_MINIMA) e.nueva = `La clave nueva necesita al menos ${CLAVE_MINIMA} caracteres.`
  else if (nueva === actual) e.nueva = 'La clave nueva tiene que ser distinta de la actual.'
  if (!confirmar) e.confirmar = 'Repetí la clave nueva.'
  else if (confirmar !== nueva) e.confirmar = 'Las claves no coinciden.'
  return e
}
