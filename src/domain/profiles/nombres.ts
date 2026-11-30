/** Nombre de usuario prolijo: sin espacios de más y con mayúscula solo al inicio de cada palabra si vino todo en mayúsculas. */
export function formatearNombre(nombre: string): string {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const base = limpio === limpio.toLocaleUpperCase('es-AR') ? limpio.toLocaleLowerCase('es-AR') : limpio
  return base.replace(/(^|\s)(\p{L})/gu, (_m, sp: string, l: string) => sp + l.toLocaleUpperCase('es-AR'))
}
