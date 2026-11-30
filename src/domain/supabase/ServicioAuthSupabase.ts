import type { SupabaseClient } from '@supabase/supabase-js'
import type { Alcance, Therian, User } from '../../data'
import { obtenerSupabase } from '../../supabaseClient'
import type { ProveedorOAuth } from '../adapters/OAuthProviderAdapter'
import { calcularEdad } from '../profiles/edad'
import { fallo, ok, type Resultado } from '../tipos'
import type { IServicioAuth, ResultadoRegistro } from './contratos'
import { describirError } from './errores'

interface FilaPerfil {
  id: string; nombre: string; es_therian: boolean; rol: 'user' | 'admin'; fobico: boolean; alcance: Alcance; ciudad: string; km: number
  vestuario: string; gustos: string; pronombre: string | null; bio: string | null; portada: number | null; avatar_color: number | null
  avatar_url: string | null; portada_url: string | null; therian_activo_id: string | null
}
interface FilaTherian {
  id: string; nombre: string; edad: number; vestuario: string; gustos: string; alcance: Alcance; ciudad: string; km: number
  foto_url: string | null; therian_especies?: { especie_id: number }[]
}

/**
 * Autenticación real con `supabase.auth`. La app sigue trabajando con su tipo `User`: acá se arma
 * a partir de `profiles`, `perfiles_privados`, `therians` y `perfil_especies`.
 * Cada paso informa el error EXACTO de Supabase (consola + texto para la UI); no hay fallback local.
 */
export class ServicioAuthSupabase implements IServicioAuth {
  async restaurar(): Promise<Resultado<User | null>> {
    try {
      const sb = obtenerSupabase()
      const { data, error } = await sb.auth.getSession()
      if (error) return fallo(describirError('No se pudo recuperar la sesión', error))
      const s = data.session
      if (!s) return ok<User | null>(null)
      return this.cargarUsuario(sb, s.user.id, s.user.email ?? '')
    } catch (e) {
      return fallo(describirError('No se pudo recuperar la sesión', e))
    }
  }

  async iniciarSesion(email: string, clave: string): Promise<Resultado<User>> {
    try {
      const sb = obtenerSupabase()
      const { data, error } = await sb.auth.signInWithPassword({ email, password: clave })
      if (error) return fallo(describirError('No se pudo iniciar sesión', error))
      return this.cargarUsuario(sb, data.user.id, data.user.email ?? email)
    } catch (e) {
      return fallo(describirError('No se pudo iniciar sesión', e))
    }
  }

  async registrar(u: User): Promise<Resultado<ResultadoRegistro>> {
    try {
      const sb = obtenerSupabase()
      const { data, error } = await sb.auth.signUp({
        email: u.email,
        password: u.pass,
        options: {
          // El trigger handle_new_user crea profiles + perfiles_privados con estos datos.
          data: { nombre: u.nombre, birth_date: u.birthDate, es_therian: u.esTherian, novedades: !!u.novedades, acepto_terminos: true, ciudad: u.ciudad },
        },
      })
      if (error) return fallo(describirError('No se pudo crear la cuenta', error))
      // Con confirmación de correo activa, un correo ya usado devuelve un usuario sin identidades.
      if (data.user && data.user.identities?.length === 0) return fallo('Ese correo ya está registrado.')
      if (!data.session || !data.user) {
        return ok({ usuario: null, aviso: 'Cuenta creada. Confirmá tu correo (revisá el spam) para poder entrar.' })
      }

      const pendientes = await this.completarPerfil(sb, data.user.id, u)
      const r = await this.cargarUsuario(sb, data.user.id, data.user.email ?? u.email)
      if (!r.ok) return r
      return ok({ usuario: r.valor, aviso: pendientes.length ? `Cuenta creada, pero no se pudo guardar: ${pendientes.join(' | ')}` : undefined })
    } catch (e) {
      return fallo(describirError('No se pudo crear la cuenta', e))
    }
  }

  async guardarPerfil(actual: User, patch: Partial<User>): Promise<Resultado> {
    try {
      const sb = obtenerSupabase()
      const uid = actual.id
      const errores: string[] = []
      const anotar = (contexto: string, e: unknown) => errores.push(describirError(contexto, e))

      const cols: Record<string, unknown> = {}
      if ('alcance' in patch) cols.alcance = actual.alcance
      if ('ciudad' in patch) cols.ciudad = actual.ciudad
      if ('km' in patch) cols.km = actual.km
      if ('vestuario' in patch) cols.vestuario = actual.vestuario
      if ('gustos' in patch) cols.gustos = actual.gustos
      if ('pronombre' in patch) cols.pronombre = actual.pronombre ?? null
      if ('bio' in patch) cols.bio = actual.bio ?? null
      if ('portada' in patch) cols.portada = actual.portada ?? null
      if ('avatarColor' in patch) cols.avatar_color = actual.avatarColor ?? null
      if ('avatarUrl' in patch) cols.avatar_url = actual.avatarUrl ?? null
      if ('portadaUrl' in patch) cols.portada_url = actual.portadaUrl ?? null

      const necesitaCatalogo = 'gustanEspecies' in patch || 'excluidas' in patch || 'therians' in patch
      let idDe = new Map<string, number>()
      if (necesitaCatalogo) {
        const esp = await sb.from('especies').select('id,nombre')
        if (esp.error) return fallo(describirError('Leer catálogo de especies', esp.error))
        idDe = new Map((esp.data as { id: number; nombre: string }[]).map((e) => [e.nombre, e.id]))
      }

      if ('gustanEspecies' in patch || 'excluidas' in patch) {
        const del = await sb.from('perfil_especies').delete().eq('perfil_id', uid)
        if (del.error) anotar('Actualizar especies que gustan/excluidas', del.error)
        else {
          const filas = [
            ...actual.gustanEspecies.map((n) => ({ n, relacion: 'gusta' })),
            ...actual.excluidas.map((n) => ({ n, relacion: 'excluye' })),
          ].flatMap(({ n, relacion }) => (idDe.has(n) ? [{ perfil_id: uid, especie_id: idDe.get(n), relacion }] : []))
          if (filas.length) {
            const ins = await sb.from('perfil_especies').insert(filas)
            if (ins.error) anotar('Guardar especies que gustan/excluidas', ins.error)
          }
        }
      }

      if ('therians' in patch) {
        const previos = await sb.from('therians').select('id').eq('owner_id', uid)
        if (previos.error) return fallo(describirError('Leer tus therians', previos.error))
        const enBase = new Set((previos.data as { id: string }[]).map((t) => t.id))
        const idNuevo = new Map<string, string>()
        for (const t of actual.therians) {
          const campos = { nombre: t.nombre, edad: t.edad, vestuario: t.vestuario, gustos: t.gustos, alcance: t.alcance, ciudad: t.ciudad, km: t.km, foto_url: t.fotoUrl ?? null }
          let id = t.id
          if (enBase.has(t.id)) {
            const up = await sb.from('therians').update(campos).eq('id', t.id)
            if (up.error) { anotar(`Actualizar therian «${t.nombre}»`, up.error); continue }
          } else {
            const ins = await sb.from('therians').insert({ owner_id: uid, ...campos }).select('id').single()
            if (ins.error) { anotar(`Guardar therian «${t.nombre}»`, ins.error); continue }
            id = (ins.data as { id: string }).id
          }
          idNuevo.set(t.id, id)
          const del = await sb.from('therian_especies').delete().eq('therian_id', id)
          if (del.error) { anotar(`Actualizar especies de «${t.nombre}»`, del.error); continue }
          const filas = t.especies.flatMap((n) => (idDe.has(n) ? [{ therian_id: id, especie_id: idDe.get(n) }] : []))
          if (filas.length) {
            const r = await sb.from('therian_especies').insert(filas)
            if (r.error) anotar(`Guardar especies de «${t.nombre}»`, r.error)
          }
        }
        // Therians que ya no están en la cuenta.
        const quitar = [...enBase].filter((id) => !idNuevo.has(id) && !actual.therians.some((t) => t.id === id))
        if (quitar.length) {
          // Si el activo es uno de los borrados, hay que soltarlo antes (si no, la FK lo deja en NULL por su cuenta).
          const del = await sb.from('therians').delete().in('id', quitar)
          if (del.error) anotar('Quitar therians', del.error)
        }
        cols.therian_activo_id = (actual.activoId && idNuevo.get(actual.activoId)) || [...idNuevo.values()][0] || null
      }

      if (Object.keys(cols).length) {
        const up = await sb.from('profiles').update(cols).eq('id', uid)
        if (up.error) anotar('Guardar tu perfil', up.error)
      }
      return errores.length ? fallo(errores.join(' | ')) : ok()
    } catch (e) {
      return fallo(describirError('No se pudo guardar tu perfil', e))
    }
  }

  async cambiarClave(email: string, actual: string, nueva: string): Promise<Resultado> {
    try {
      const sb = obtenerSupabase()
      const v = await sb.auth.signInWithPassword({ email, password: actual })
      if (v.error) return fallo('Esa no es tu clave actual.')
      const { error } = await sb.auth.updateUser({ password: nueva })
      if (error) return fallo(describirError('No se pudo cambiar la clave', error))
      return ok()
    } catch (e) {
      return fallo(describirError('No se pudo cambiar la clave', e))
    }
  }

  async iniciarConProveedor(proveedor: ProveedorOAuth): Promise<Resultado> {
    // Solo Google está habilitado en el proyecto; los demás se activan en Supabase → Authentication → Providers.
    if (proveedor !== 'google') return fallo('Por ahora el acceso social está disponible con Google. Probá con Google o con tu correo.')
    try {
      const { error } = await obtenerSupabase().auth.signInWithOAuth({
        provider: 'google',
        // Vuelve al mismo origen desde el que se inició (localhost o Netlify). Debe estar en Authentication → URL Configuration.
        options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } },
      })
      if (error) return fallo(describirError('No se pudo iniciar el acceso con Google', error))
      return ok()
    } catch (e) {
      return fallo(describirError('No se pudo iniciar el acceso con Google', e))
    }
  }

  async completarCuenta(birthDate: string, esTherian: boolean): Promise<Resultado> {
    try {
      const sb = obtenerSupabase()
      const f = await sb.rpc('completar_fecha_nacimiento', { p_fecha: birthDate })
      if (f.error) return fallo(describirError('No se pudo guardar tu fecha de nacimiento', f.error))
      const r = f.data as { ok?: boolean; motivo?: string } | null
      if (!r?.ok) return fallo(r?.motivo ?? 'No se pudo guardar tu fecha de nacimiento.')
      const { data } = await sb.auth.getUser()
      if (!data.user) return fallo('Tenés que iniciar sesión.')
      const up = await sb.from('profiles').update({ es_therian: esTherian }).eq('id', data.user.id)
      if (up.error) return fallo(describirError('No se pudo guardar si sos therian', up.error))
      return ok()
    } catch (e) {
      return fallo(describirError('No se pudo completar tu cuenta', e))
    }
  }

  async cerrarSesion(): Promise<Resultado> {
    try {
      const { error } = await obtenerSupabase().auth.signOut()
      if (error) return fallo(describirError('No se pudo cerrar la sesión', error))
      return ok()
    } catch (e) {
      return fallo(describirError('No se pudo cerrar la sesión', e))
    }
  }

  async refrescarUsuario(id: string, email: string): Promise<Resultado<User>> {
    try {
      return await this.cargarUsuario(obtenerSupabase(), id, email)
    } catch (e) {
      return fallo(describirError('No se pudo actualizar tu perfil', e))
    }
  }

  alCerrarSesion(cb: () => void): () => void {
    try {
      const { data } = obtenerSupabase().auth.onAuthStateChange((evento) => { if (evento === 'SIGNED_OUT') cb() })
      return () => data.subscription.unsubscribe()
    } catch (e) {
      describirError('Escucha de sesión', e)
      return () => {}
    }
  }

  /** Datos del paso 2 del registro: alcance, gustos, exclusiones y therians. Devuelve los pasos que fallaron. */
  private async completarPerfil(sb: SupabaseClient, uid: string, u: User): Promise<string[]> {
    const pendientes: string[] = []
    const anotar = (contexto: string, e: unknown) => pendientes.push(describirError(contexto, e))

    const esp = await sb.from('especies').select('id,nombre')
    if (esp.error) { anotar('Leer catálogo de especies', esp.error); return pendientes }
    const idDe = new Map((esp.data as { id: number; nombre: string }[]).map((e) => [e.nombre, e.id]))

    const act = await sb.from('profiles').update({ alcance: u.alcance, km: u.km, vestuario: u.vestuario, gustos: u.gustos, ciudad: u.ciudad }).eq('id', uid)
    if (act.error) anotar('Guardar alcance y gustos', act.error)

    const prefs = [
      ...u.gustanEspecies.map((n) => ({ n, relacion: 'gusta' })),
      ...u.excluidas.map((n) => ({ n, relacion: 'excluye' })),
    ].flatMap(({ n, relacion }) => (idDe.has(n) ? [{ perfil_id: uid, especie_id: idDe.get(n), relacion }] : []))
    if (prefs.length) {
      const r = await sb.from('perfil_especies').insert(prefs)
      if (r.error) anotar('Guardar especies que gustan/excluidas', r.error)
    }

    let activo: string | null = null
    for (const t of u.therians) {
      const ins = await sb.from('therians')
        .insert({ owner_id: uid, nombre: t.nombre, edad: t.edad, vestuario: t.vestuario, gustos: t.gustos, alcance: t.alcance, ciudad: t.ciudad, km: t.km })
        .select('id').single()
      if (ins.error) { anotar(`Guardar therian «${t.nombre}»`, ins.error); continue }
      const nuevoId = (ins.data as { id: string }).id
      if (t.id === u.activoId || activo === null) activo = nuevoId
      const filas = t.especies.flatMap((n) => (idDe.has(n) ? [{ therian_id: nuevoId, especie_id: idDe.get(n) }] : []))
      if (filas.length) {
        const r = await sb.from('therian_especies').insert(filas)
        if (r.error) anotar(`Guardar especies de «${t.nombre}»`, r.error)
      }
    }
    if (activo) {
      const r = await sb.from('profiles').update({ therian_activo_id: activo }).eq('id', uid)
      if (r.error) anotar('Guardar therian activo', r.error)
    }
    return pendientes
  }

  private async cargarUsuario(sb: SupabaseClient, uid: string, email: string): Promise<Resultado<User>> {
    const [perfil, priv, ths, prefs, esp] = await Promise.all([
      sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
      sb.from('perfiles_privados').select('birth_date,patita,novedades').eq('user_id', uid).maybeSingle(),
      sb.from('therians').select('*, therian_especies(especie_id)').eq('owner_id', uid).order('created_at'),
      sb.from('perfil_especies').select('especie_id,relacion').eq('perfil_id', uid),
      sb.from('especies').select('id,nombre'),
    ])
    const err = [perfil.error, priv.error, ths.error, prefs.error, esp.error].find(Boolean)
    if (err) return fallo(describirError('No se pudo leer tu perfil', err))
    const p = perfil.data as FilaPerfil | null
    if (!p) {
      return fallo(describirError('Tu perfil no existe en la base', { message: `No hay fila en profiles para el usuario ${uid}.`, hint: 'Revisá que el trigger on_auth_user_created (migración 2) esté aplicado.' }))
    }
    const nombreDe = new Map((esp.data as { id: number; nombre: string }[]).map((e) => [e.id, e.nombre]))
    const pr = priv.data as { birth_date: string | null; patita: boolean; novedades: boolean } | null
    const nac = pr?.birth_date ?? undefined
    const preferencias = (prefs.data as { especie_id: number; relacion: 'gusta' | 'excluye' }[]).flatMap((x) => {
      const n = nombreDe.get(x.especie_id)
      return n ? [{ n, relacion: x.relacion }] : []
    })
    const therians: Therian[] = (ths.data as FilaTherian[]).map((t) => ({
      id: t.id, nombre: t.nombre, edad: t.edad, vestuario: t.vestuario, gustos: t.gustos, alcance: t.alcance, ciudad: t.ciudad, km: t.km,
      especies: (t.therian_especies ?? []).flatMap((x) => nombreDe.get(x.especie_id) ?? []),
      ...(t.foto_url ? { fotoUrl: t.foto_url } : {}),
    }))

    return ok<User>({
      id: p.id, email, pass: '', nombre: p.nombre,
      edad: nac ? Math.max(calcularEdad(nac), 0) : 0,
      esTherian: p.es_therian, rol: p.rol, fobico: p.fobico, patita: !!pr?.patita,
      alcance: p.alcance, ciudad: p.ciudad, km: p.km, vestuario: p.vestuario, gustos: p.gustos,
      gustanEspecies: preferencias.filter((x) => x.relacion === 'gusta').map((x) => x.n),
      excluidas: preferencias.filter((x) => x.relacion === 'excluye').map((x) => x.n),
      therians, activoId: p.therian_activo_id,
      ...(p.pronombre ? { pronombre: p.pronombre } : {}),
      ...(p.bio ? { bio: p.bio } : {}),
      ...(p.portada !== null ? { portada: p.portada } : {}),
      ...(p.avatar_color !== null ? { avatarColor: p.avatar_color } : {}),
      ...(nac ? { birthDate: nac } : {}),
      novedades: !!pr?.novedades,
      ...(p.avatar_url ? { avatarUrl: p.avatar_url } : {}),
      ...(p.portada_url ? { portadaUrl: p.portada_url } : {}),
    })
  }
}
