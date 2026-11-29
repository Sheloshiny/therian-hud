import { distanciaKm, type Perfil, type PublicacionEncuentro, type AlertaTherianPerdido, type User } from '../../data'

export interface ContextoFiltro {
  me: User
  /** Modo Patita efectivo (activo y mayor de 18). */
  privado: boolean
  vistos: string[]
}

/** Strategy: filtros combinables en tiempo de ejecución. */
export interface EstrategiaFiltro<T> {
  aplica(item: T, ctx: ContextoFiltro): boolean
}

export class FiltroRegionalKm implements EstrategiaFiltro<Perfil> {
  aplica(p: Perfil, { me }: ContextoFiltro): boolean {
    return distanciaKm(me.ciudad, p.ciudad) <= me.km
  }
}

export class FiltroGlobal implements EstrategiaFiltro<Perfil> {
  aplica(): boolean {
    return true
  }
}

export class FiltroExclusionEspecies implements EstrategiaFiltro<Perfil> {
  aplica(p: Perfil, { me }: ContextoFiltro): boolean {
    return !p.especies.some((e) => me.excluidas.includes(e))
  }
}

export class FiltroModoPatita implements EstrategiaFiltro<{ privado: boolean }> {
  /** Aísla el contenido privado: solo se ve en modo Patita y, en ese modo, solo se ve lo privado. */
  aplica(item: { privado: boolean }, { privado }: ContextoFiltro): boolean {
    return item.privado === privado
  }
}

export class FiltroNoVistos implements EstrategiaFiltro<Perfil> {
  aplica(p: Perfil, { vistos }: ContextoFiltro): boolean {
    return !vistos.includes(p.id)
  }
}

type ItemFeed = PublicacionEncuentro | AlertaTherianPerdido

export class FiltroVisibilidadFeed implements EstrategiaFiltro<ItemFeed> {
  private readonly patita = new FiltroModoPatita()

  aplica(item: ItemFeed, ctx: ContextoFiltro): boolean {
    if (item.tipo !== 'perdido' && !ctx.me.esTherian) return false // los No-Therian no ven encuentros
    return this.patita.aplica(item, ctx)
  }
}

export function aplicarFiltros<T>(items: T[], filtros: EstrategiaFiltro<T>[], ctx: ContextoFiltro): T[] {
  return items.filter((i) => filtros.every((f) => f.aplica(i, ctx)))
}

/** Arma la cadena de filtros de Descubrir según el alcance del usuario. */
export function filtrosDescubrir(me: User): EstrategiaFiltro<Perfil>[] {
  return [
    new FiltroNoVistos(),
    new FiltroModoPatita(),
    new FiltroExclusionEspecies(),
    me.alcance === 'zona' ? new FiltroRegionalKm() : new FiltroGlobal(),
  ]
}
