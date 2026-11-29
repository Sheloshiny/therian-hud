import type { Notificacion, User } from '../../data'

/** Quién ve cada notificación (destinatario puntual, difusión o solo admins). */
export function notificacionVisiblePara(n: Notificacion, u: User): boolean {
  if (n.para === 'admins') return u.rol === 'admin'
  if (n.para === '*') {
    if (n.excluirId === u.id) return false
    if (n.soloTherian && !u.esTherian) return false
    if (n.soloPrivado && !(u.patita && u.edad >= 18)) return false
    return true
  }
  return n.para === u.id
}
