export const EDAD_MINIMA = 13
export const EDAD_PATITA = 18

/** `YYYY-MM-DD` → fecha local (sin desfases de zona horaria). Devuelve null si no es una fecha real. */
function aFecha(birthDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate)
  if (!m) return null
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const f = new Date(a, mes - 1, d)
  return f.getFullYear() === a && f.getMonth() === mes - 1 && f.getDate() === d ? f : null
}

/** Edad exacta en años cumplidos a la fecha `hoy`. Devuelve -1 si la fecha es inválida o futura. */
export function calcularEdad(birthDate: string, hoy: Date = new Date()): number {
  const n = aFecha(birthDate)
  if (!n || n > hoy) return -1
  let edad = hoy.getFullYear() - n.getFullYear()
  const cumpleHizo = hoy.getMonth() > n.getMonth() || (hoy.getMonth() === n.getMonth() && hoy.getDate() >= n.getDate())
  if (!cumpleHizo) edad -= 1
  return edad
}

/** Texto de ayuda para el formulario de registro: valida el mínimo y avisa si el Modo Patita +18 queda bloqueado. */
export function evaluarNacimiento(birthDate: string): { valida: boolean; edad: number; mensaje: string } {
  if (!birthDate) return { valida: false, edad: -1, mensaje: 'Ingresá tu fecha de nacimiento.' }
  const edad = calcularEdad(birthDate)
  if (edad < 0) return { valida: false, edad, mensaje: 'Esa fecha no es válida.' }
  if (edad < EDAD_MINIMA) return { valida: false, edad, mensaje: `Necesitás tener al menos ${EDAD_MINIMA} años para sumarte.` }
  if (edad > 99) return { valida: false, edad, mensaje: 'Revisá el año: la edad máxima es 99.' }
  return { valida: true, edad, mensaje: edad >= EDAD_PATITA ? `${edad} años · Modo Patita +18 disponible` : `${edad} años · Modo Patita +18 bloqueado hasta los 18` }
}
