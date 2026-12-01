import { formatearNombre } from './nombres'
import { CIUDADES, type Alcance, type Therian, type User } from '../../data'
import { calcularEdad } from './edad'

export class ErrorPerfil extends Error {}

const nuevoId = () => Math.random().toString(36).slice(2, 9)

/**
 * Validación de cuentas y therians (REQ-08, REQ-10, +18). Devuelve el mismo usuario si es válido o lanza `ErrorPerfil`.
 * Es una validación de UX en el cliente: PostgreSQL revalida de forma autoritativa (CHECK de la tabla, `edad_de()` desde
 * `birth_date`, `handle_new_user` y `activar_patita`).
 */
export function validarUsuario(u: User): User {
  if (!u.nombre) throw new ErrorPerfil('Poné tu nombre.')
  if (!Number.isInteger(u.edad) || u.edad < 13 || u.edad > 99) throw new ErrorPerfil('Ingresá una edad válida (13 a 99).')
  if (u.patita && u.edad < 18) throw new ErrorPerfil('Tenés que ser mayor de 18 años para usar el modo Patita.')
  if (u.esTherian && u.therians.length === 0) throw new ErrorPerfil('Elegí al menos una especie.')
  for (const t of u.therians) {
    if (!t.nombre) throw new ErrorPerfil('Cada therian necesita un nombre.')
    if (!Number.isInteger(t.edad) || t.edad < 13 || t.edad > 99) throw new ErrorPerfil('Edad de therian inválida (13 a 99).')
    if (t.especies.length === 0) throw new ErrorPerfil('Elegí al menos una especie.')
  }
  return u
}

/**
 * Helper de construcción inmutable de `User` con interfaz fluida (no es un patrón Builder GoF: no hay Director ni
 * productos intercambiables). Cada paso devuelve una cuenta nueva y `build()` delega en `validarUsuario`.
 */
export class PerfilTherianBuilder {
  private u: User

  private constructor(base: User) {
    this.u = base
  }

  static nuevo(): PerfilTherianBuilder {
    const id = nuevoId()
    return new PerfilTherianBuilder({
      id: `u-${id}`, email: '', pass: '', nombre: '', edad: 0, esTherian: false, rol: 'user', fobico: false, patita: false,
      alcance: 'global', ciudad: Object.keys(CIUDADES)[0], km: 100, vestuario: '', gustos: '',
      gustanEspecies: [], excluidas: [], therians: [], activoId: null,
    })
  }

  static desde(usuario: User): PerfilTherianBuilder {
    return new PerfilTherianBuilder({ ...usuario })
  }

  /** Si llega `birthDate`, la edad se calcula desde la fecha de nacimiento (única fuente de verdad). */
  datosBasicos(d: { nombre: string; email: string; pass: string; edad?: number; birthDate?: string }): this {
    const edad = d.birthDate ? calcularEdad(d.birthDate) : (d.edad ?? 0)
    this.u = { ...this.u, nombre: formatearNombre(d.nombre), email: d.email.trim(), pass: d.pass, edad, ...(d.birthDate ? { birthDate: d.birthDate } : {}) }
    return this
  }

  esTherian(v: boolean): this {
    this.u = { ...this.u, esTherian: v }
    return this
  }

  rasgos(r: { vestuario: string; gustos: string }): this {
    this.u = { ...this.u, vestuario: r.vestuario.trim(), gustos: r.gustos.trim() }
    return this
  }

  alcance(a: { alcance: Alcance; ciudad: string; km: number }): this {
    this.u = { ...this.u, ...a }
    return this
  }

  exclusiones(excluidas: string[]): this {
    this.u = { ...this.u, excluidas, gustanEspecies: this.u.gustanEspecies.filter((e) => !excluidas.includes(e)) }
    return this
  }

  preferencias(gustanEspecies: string[]): this {
    this.u = { ...this.u, gustanEspecies, excluidas: this.u.excluidas.filter((e) => !gustanEspecies.includes(e)) }
    return this
  }

  /** Agrega un therian nuevo o reemplaza uno existente por id; el primero queda activo. */
  guardarTherian(t: Therian): this {
    const existe = this.u.therians.some((x) => x.id === t.id)
    const therians = existe ? this.u.therians.map((x) => (x.id === t.id ? t : x)) : [...this.u.therians, t]
    this.u = { ...this.u, therians, activoId: this.u.activoId ?? t.id }
    return this
  }

  activar(id: string): this {
    const t = this.u.therians.find((x) => x.id === id)
    if (t) this.u = { ...this.u, activoId: id, alcance: t.alcance, ciudad: t.ciudad, km: t.km }
    return this
  }

  patita(v: boolean): this {
    this.u = { ...this.u, patita: v }
    return this
  }

  /** Atajo para armar un therian con id propio. */
  static therian(d: Omit<Therian, 'id'> & { id?: string }): Therian {
    return { ...d, id: d.id ?? `t-${nuevoId()}`, nombre: formatearNombre(d.nombre) }
  }

  /** Valida y devuelve la cuenta armada (lanza `ErrorPerfil` con un mensaje apto para la UI). */
  build(): User {
    return validarUsuario(this.u)
  }
}
