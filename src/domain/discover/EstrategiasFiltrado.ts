import { distanciaKm, type Perfil, type PublicacionEncuentro, type AlertaTherianPerdido, type User } from '../../data'
import { esPatitaActiva } from '../profiles/modoPatita'

/**
 * Filtrado de cliente como funciones puras (sin jerarquías de clases).
 * Qué es seguridad y qué es preferencia:
 * - Aislamiento del Modo Patita y «No-Therian no ve encuentros»: lo impone PostgreSQL con RLS en producción;
 *   acá se repite para el modo Local y para que la UI no muestre huecos.
 * - Alcance zona/global, exclusión de especies y «ya vistos»: preferencias de UX que solo se aplican en el cliente.
 */

type ItemFeed = PublicacionEncuentro | AlertaTherianPerdido

/** Aísla el contenido privado: solo se ve en modo Patita y, en ese modo, solo se ve lo privado. */
function coincidePrivacidad(item: { privado: boolean }, me: User): boolean {
  return item.privado === esPatitaActiva(me)
}

/** Descubrir: no vistos + aislamiento Patita + exclusión de especies + alcance (zona en km o global). */
export function filtrarDescubrir(perfiles: Perfil[], me: User, vistos: string[]): Perfil[] {
  return perfiles.filter(
    (p) =>
      !vistos.includes(p.id) &&
      coincidePrivacidad(p, me) &&
      !p.especies.some((e) => me.excluidas.includes(e)) &&
      (me.alcance === 'zona' ? distanciaKm(me.ciudad, p.ciudad) <= me.km : true),
  )
}

/** Inicio: los No-Therian no ven encuentros (solo alertas) y se aplica el aislamiento Patita. */
export function esVisibleEnFeed(item: ItemFeed, me: User): boolean {
  if (item.tipo !== 'perdido' && !me.esTherian) return false
  return coincidePrivacidad(item, me)
}

/** Social: deja solo lo que corresponde al modo (Patita o estándar) del usuario. */
export function filtrarPorModoPatita<T extends { privado: boolean }>(items: T[], me: User): T[] {
  return items.filter((i) => coincidePrivacidad(i, me))
}
