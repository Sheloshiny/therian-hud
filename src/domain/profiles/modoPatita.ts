import type { User } from '../../data'

/** Regla única de REQ-11: el Modo Patita solo rige si está activado Y la persona es mayor de 18. */
export const esPatitaActiva = (u: User): boolean => u.patita && u.edad >= 18

/** Solo los mayores de 18 pueden activar el Modo Patita o crear contenido privado. */
export const puedeActivarPatita = (u: User): boolean => u.edad >= 18
