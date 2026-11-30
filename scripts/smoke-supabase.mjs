// Smoke test de punta a punta contra el proyecto Supabase configurado en .env.local.
// Uso: npm run smoke:supabase
// Entra con las 4 cuentas de prueba (supabase/README.md §5) y ejecuta las MISMAS consultas y RPC que usa la app.
// Crea datos marcados con «[smoke]» y los borra al final. No imprime claves.
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }),
)
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY, CLAVE = env.VITE_DEMO_PASSWORD
if (!URL_ || !KEY || !CLAVE) { console.error('Faltan VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY o VITE_DEMO_PASSWORD en .env.local'); process.exit(2) }

const cliente = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const resultados = []
let seccion = ''
const titulo = (t) => { seccion = t; console.log(`\n── ${t}`) }
function registrar(nombre, ok, detalle = '', aviso = false) {
  resultados.push({ seccion, nombre, ok, aviso })
  console.log(`  ${ok ? 'OK ' : aviso ? 'AVISO' : 'FALLA'}  ${nombre}${detalle ? ` — ${detalle}` : ''}`)
}
const msg = (e) => (e ? [e.message, e.code && `código ${e.code}`, e.hint && `pista: ${e.hint}`].filter(Boolean).join(' · ') : '')
async function paso(nombre, fn, { aviso = false } = {}) {
  try { const r = await fn(); registrar(nombre, r === undefined || r === true || (r && r.ok !== false), r && r.detalle, aviso && r && r.ok === false) } catch (e) { registrar(nombre, false, e.message, aviso) }
}
// Si falta un prerrequisito (p. ej. la sala no se creó), el paso dependiente se marca como omitido y no como falla extra.
const requiere = (nombre, ...vals) => { const falta = vals.some((v) => !v); if (falta) registrar(nombre, false, 'omitido: falló un paso previo', true); return !falta }
// `esperar(true)`: debe salir ok. `esperar(false)`: la base debe rechazarlo (regla de negocio o permisos).
const rpc = async (sb, fn, args) => { const { data, error } = await sb.rpc(fn, args); return error ? { ok: false, error, motivo: msg(error) } : data }
const debeOk = (r) => (r.ok ? { ok: true } : { ok: false, detalle: r.motivo })
const debeFallar = (r) => (r.ok ? { ok: false, detalle: 'se permitió y NO debería' } : { ok: true, detalle: `rechazado: ${(r.motivo ?? '').slice(0, 90)}` })

const cuentas = { luna: 'luna@therianhub.app', mateo: 'mateo@therianhub.app', tomi: 'tomi@therianhub.app', admin: 'admin@therianhub.app' }
const sb = {}, uid = {}
const limpiar = { alertas: [], salas: [], virtuales: [], presenciales: [] }

// ───────────────────────── 0. Acceso anónimo
titulo('0 · Seguridad sin sesión')
{
  const anon = cliente()
  for (const t of ['profiles', 'virtuales', 'salas', 'mensajes', 'notificaciones']) {
    await paso(`anon NO puede leer ${t}`, async () => { const { error } = await anon.from(t).select('*').limit(1); return error ? { ok: true, detalle: `rechazado (${error.code})` } : { ok: false, detalle: 'devolvió datos' } })
  }
  await paso('anon puede leer catálogos (especies)', async () => { const { data, error } = await anon.from('especies').select('id').limit(1); return error ? { ok: false, detalle: msg(error) } : { ok: data.length > 0, detalle: `${data.length} fila(s)` } })
}

// ───────────────────────── 1. Login
titulo('1 · Cuentas de prueba')
for (const [k, email] of Object.entries(cuentas)) {
  sb[k] = cliente()
  await paso(`login ${k}`, async () => {
    const { data, error } = await sb[k].auth.signInWithPassword({ email, password: CLAVE })
    if (error) return { ok: false, detalle: msg(error) }
    uid[k] = data.user.id
  })
}
if (!uid.luna || !uid.mateo || !uid.tomi || !uid.admin) { console.error('\nNo se pudo entrar con las 4 cuentas: creá las cuentas de §5 y revisá VITE_DEMO_PASSWORD. Se corta acá.'); process.exit(1) }

await paso('perfiles: roles y flags esperados', async () => {
  const { data, error } = await sb.admin.from('profiles').select('id,nombre,rol,es_therian').in('id', Object.values(uid))
  if (error) return { ok: false, detalle: msg(error) }
  const por = Object.fromEntries(data.map((p) => [p.id, p]))
  const errs = []
  if (por[uid.admin]?.rol !== 'admin') errs.push('admin sin rol admin')
  if (por[uid.mateo]?.es_therian) errs.push('Mateo debería ser No-Therian')
  if (!por[uid.luna]?.es_therian) errs.push('Luna debería ser Therian')
  return errs.length ? { ok: false, detalle: `${errs.join('; ')} → corré supabase/cuentas_demo.sql en el SQL Editor` } : true
})
await paso('edad: Tomi < 18 y Luna ≥ 18 (perfiles_privados)', async () => {
  const [t, l] = await Promise.all([sb.tomi.from('perfiles_privados').select('birth_date').eq('user_id', uid.tomi).maybeSingle(), sb.luna.from('perfiles_privados').select('birth_date').eq('user_id', uid.luna).maybeSingle()])
  const edad = (d) => (Date.now() - Date.parse(d)) / 3.15576e10
  if (!t.data?.birth_date || !l.data?.birth_date) return { ok: false, detalle: 'falta birth_date → corré supabase/cuentas_demo.sql' }
  return edad(t.data.birth_date) < 18 && edad(l.data.birth_date) >= 18 ? true : { ok: false, detalle: 'edades inesperadas' }
})
await paso('privacidad: Luna NO ve el birth_date de Mateo', async () => { const { data } = await sb.luna.from('perfiles_privados').select('user_id').eq('user_id', uid.mateo); return data?.length === 0 ? true : { ok: false, detalle: 'lo vio' } })

// ───────────────────────── 2. Lecturas (las consultas anidadas de los servicios)
titulo('2 · Lecturas con embeds (idénticas a las de la app)')
const lecturas = {
  'alertas_perdidos + comentarios': (c) => c.from('alertas_perdidos').select('*, alerta_comentarios(*)').order('created_at', { ascending: false }),
  'virtuales + actividades/especies/miembros': (c) => c.from('virtuales').select('*, virtual_actividades(actividad), virtual_especies(especies(nombre)), virtual_miembros(profiles(nombre))'),
  'presenciales + especies/rsvp': (c) => c.from('presenciales').select('*, presencial_especies(especies(nombre)), presencial_rsvp(user_id, respuesta, profiles(nombre))'),
  'salas + miembros/especies/mensajes': (c) => c.from('salas').select('*, sala_miembros(user_id, profiles(nombre)), sala_especies(especies(nombre)), mensajes(id, autor_id, autor_nombre, texto, presencial_id, created_at, profiles(fobico))'),
  'perfiles_descubrir + especies': (c) => c.from('perfiles_descubrir').select('*, perfil_descubrir_especies(especies(nombre))'),
  'descubrir_acciones': (c) => c.from('descubrir_acciones').select('perfil_id'),
  'v_notificaciones': (c) => c.from('v_notificaciones').select('*').order('created_at', { ascending: false }).limit(60),
  'perfil propio + therians + prefs': (c) => c.from('therians').select('*, therian_especies(especie_id)').eq('owner_id', uid.luna),
}
for (const [n, q] of Object.entries(lecturas)) {
  await paso(`Luna lee ${n}`, async () => { const { data, error } = await q(sb.luna); return error ? { ok: false, detalle: msg(error) } : { ok: true, detalle: `${data.length} fila(s)` } })
}
await paso('Descubrir: Mateo (sin Patita) no ve tarjetas privadas', async () => { const { data, error } = await sb.mateo.from('perfiles_descubrir').select('id,privado'); return error ? { ok: false, detalle: msg(error) } : data.some((p) => p.privado) ? { ok: false, detalle: 've tarjetas privadas' } : { ok: true, detalle: `${data.length} visibles` } })
await paso('Descubrir: Luna ve los perfiles mock públicos (12 de 14; 2 son Patita)', async () => { const { data } = await sb.luna.from('perfiles_descubrir').select('id').is('usuario_id', null); return data.length >= 12 ? { ok: true, detalle: `${data.length}` } : { ok: false, detalle: `solo ${data.length} (¿corriste seed.sql?)` } })

// ───────────────────────── 3. Alertas y chat 1 a 1
titulo('3 · Alertas, comentarios y Contactar')
let alertaId, sala1a1
await paso('Luna publica una alerta', async () => { const r = await rpc(sb.luna, 'publicar_alerta', { p_nombre: '[smoke] Kiro', p_descripcion: 'prueba automática', p_zona: 'Buenos Aires', p_recompensa: '', p_reporta_rol: 'Dueño', p_estado: 'Perdido' }); if (r.ok) { alertaId = r.valor; limpiar.alertas.push(alertaId) } return debeOk(r) })
let eventoRealtime = false
const canal = sb.luna.channel('smoke-alertas').on('postgres_changes', { event: '*', schema: 'public', table: 'alerta_comentarios' }, () => { eventoRealtime = true })
let estadoCanal = ''
await new Promise((res) => canal.subscribe((s) => { estadoCanal = s; if (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') res() }))
// Tras SUBSCRIBED, Realtime necesita un instante para empezar a escuchar la replicación: sin esta pausa se pierde el primer evento.
await new Promise((r) => setTimeout(r, 1500))
await paso('Mateo (No-Therian) comenta la alerta', async () => debeOk(await rpc(sb.mateo, 'comentar_alerta', { p_id: alertaId, p_texto: 'Lo vi cerca del parque' })))
for (let i = 0; i < 40 && !eventoRealtime; i++) await new Promise((r) => setTimeout(r, 250)) // hasta 10 s
await paso('Realtime: Luna recibió el comentario en vivo', async () => (eventoRealtime ? true : { ok: false, detalle: `no llegó el evento (canal: ${estadoCanal || 'sin estado'}; revisá la publicación supabase_realtime)` }), { aviso: true })
await sb.luna.removeChannel(canal)
await paso('Luna ve el comentario (embed)', async () => { const { data } = await sb.luna.from('alertas_perdidos').select('alerta_comentarios(texto)').eq('id', alertaId).single(); return data?.alerta_comentarios?.length === 1 ? true : { ok: false, detalle: 'no aparece' } })
await paso('Mateo cambia el estado de una alerta ajena → rechazado', async () => debeFallar(await rpc(sb.mateo, 'cambiar_estado_alerta', { p_id: alertaId, p_estado: 'Encontrado' })))
await paso('Luna cambia el estado de su alerta', async () => debeOk(await rpc(sb.luna, 'cambiar_estado_alerta', { p_id: alertaId, p_estado: 'Avistado' })))
await paso('Mateo «Contactar» → chat 1 a 1 (idempotente)', async () => { const a = await rpc(sb.mateo, 'contactar_alerta', { p_id: alertaId }); const b = await rpc(sb.mateo, 'contactar_alerta', { p_id: alertaId }); if (!a.ok) return debeOk(a); sala1a1 = a.valor; limpiar.salas.push(sala1a1); return a.valor === b.valor ? true : { ok: false, detalle: 'creó dos salas' } })
await paso('Mateo escribe en el 1 a 1', async () => debeOk(await rpc(sb.mateo, 'enviar_mensaje', { p_sala: sala1a1, p_texto: 'Hola, ¿sigue perdido?' })))
await paso('Luna (creadora de la alerta) ve la sala y el mensaje', async () => { const { data } = await sb.luna.from('salas').select('id, mensajes(texto)').eq('id', sala1a1).maybeSingle(); return data?.mensajes?.length >= 2 ? true : { ok: false, detalle: `mensajes visibles: ${data?.mensajes?.length ?? 0}` } })
await paso('1 a 1: cada integrante ve en la sala al OTRO (miembro distinto de él)', async () => { const ver = async (c, yo, otro) => { const { data } = await c.from('salas').select('sala_miembros(user_id, profiles(nombre))').eq('id', sala1a1).single(); const o = data.sala_miembros.find((m) => m.user_id !== yo); return o?.user_id === otro && o.profiles?.nombre }; const deLuna = await ver(sb.luna, uid.luna, uid.mateo); const deMateo = await ver(sb.mateo, uid.mateo, uid.luna); return deLuna && deMateo ? { ok: true, detalle: `Luna ve a ${deLuna}, Mateo ve a ${deMateo}` } : { ok: false, detalle: 'no se resolvió el otro integrante' } })
await paso('Tomi NO ve esa sala ni sus mensajes', async () => { const { data } = await sb.tomi.from('mensajes').select('id').eq('sala_id', sala1a1); return data?.length === 0 ? true : { ok: false, detalle: 'los vio' } })

// ───────────────────────── 4. Reglas de therian / edad
titulo('4 · Salas y encuentros: Proxy de seguridad')
let salaGrupo
await paso('Mateo (No-Therian) crear sala → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'crear_sala', { p_nombre: '[smoke] no', p_especies: [] })))
await paso('Mateo crear encuentro virtual → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'crear_encuentro_virtual', { p_titulo: '[smoke] no', p_cuando: 'hoy', p_modalidad: 'Manada / Amigos', p_actividades: ['Ladridos'] })))
await paso('Tomi (menor) crear sala privada → bloqueado', async () => debeFallar(await rpc(sb.tomi, 'crear_sala', { p_nombre: '[smoke] priv', p_privado: true })))
await paso('Tomi activa Modo Patita → bloqueado', async () => debeFallar(await rpc(sb.tomi, 'activar_patita', { p_activo: true })))
await paso('Luna crea sala grupal', async () => { const r = await rpc(sb.luna, 'crear_sala', { p_nombre: '[smoke] sala', p_descripcion: 'prueba', p_especies: ['Lobo'], p_capacidad: 5 }); if (r.ok) { salaGrupo = r.valor; limpiar.salas.push(salaGrupo) } return debeOk(r) })
if (requiere('Luna escribe en la sala y la lee (embed con fobico)', salaGrupo)) await paso('Luna escribe en la sala y la lee (embed con fobico)', async () => { const e = await rpc(sb.luna, 'enviar_mensaje', { p_sala: salaGrupo, p_texto: 'hola manada' }); if (!e.ok) return debeOk(e); const { data, error } = await sb.luna.from('salas').select('mensajes(texto, profiles(fobico))').eq('id', salaGrupo).single(); return error ? { ok: false, detalle: msg(error) } : data.mensajes.length >= 2 ? true : { ok: false, detalle: 'faltan mensajes' } })
if (requiere('Mateo intenta unirse a la sala grupal → bloqueado', salaGrupo)) await paso('Mateo intenta unirse a la sala grupal → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'alternar_sala', { p_sala: salaGrupo })))
if (requiere('Tomi intenta unirse (regla de especies)', salaGrupo)) await paso('Tomi intenta unirse: responde la regla de especies', async () => { const r = await rpc(sb.tomi, 'alternar_sala', { p_sala: salaGrupo }); return { ok: true, detalle: r.ok ? 'entró' : `rechazado: ${(r.motivo ?? '').slice(0, 80)}` } })
let virtualId, presencialId
await paso('Luna crea encuentro virtual y se une/sale', async () => { const r = await rpc(sb.luna, 'crear_encuentro_virtual', { p_titulo: '[smoke] virtual', p_cuando: 'mañana 21h', p_modalidad: 'Manada / Amigos', p_actividades: ['Ladridos'], p_especies: [] }); if (!r.ok) return debeOk(r); virtualId = r.valor; limpiar.virtuales.push(virtualId); const t = await rpc(sb.luna, 'alternar_virtual', { p_id: virtualId }); return debeOk(t) })
await paso('Luna crea presencial y responde RSVP', async () => { const r = await rpc(sb.luna, 'crear_encuentro_presencial', { p_titulo: '[smoke] presencial', p_lugar: 'Plaza', p_ciudad: 'Buenos Aires', p_fecha: '2030-01-01', p_hora: '18:00', p_especies: [] }); if (!r.ok) return debeOk(r); presencialId = r.valor; limpiar.presenciales.push(presencialId); return debeOk(await rpc(sb.luna, 'responder_rsvp', { p_id: presencialId, p_resp: 'asistire' })) })
if (requiere('RSVP visible en el embed (con nombre)', presencialId)) await paso('RSVP visible en el embed (con nombre)', async () => { const { data, error } = await sb.luna.from('presenciales').select('presencial_rsvp(user_id, respuesta, profiles(nombre))').eq('id', presencialId).single(); return error ? { ok: false, detalle: msg(error) } : data.presencial_rsvp[0]?.respuesta === 'asistire' ? true : { ok: false, detalle: 'no aparece' } })
if (requiere('Mateo responde RSVP → bloqueado', presencialId)) await paso('Mateo responde RSVP → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'responder_rsvp', { p_id: presencialId, p_resp: 'tal-vez' })))
if (requiere('Notificación «Nuevo encuentro» llega a Tomi (therian)', virtualId || presencialId)) await paso('Notificación «Nuevo encuentro» llega a Tomi (therian)', async () => { await new Promise((r) => setTimeout(r, 500)); const { data } = await sb.tomi.from('v_notificaciones').select('texto,tipo').eq('tipo', 'encuentro'); return data?.some((n) => /smoke/.test(n.texto)) ? true : { ok: false, detalle: `${data?.length ?? 0} de tipo encuentro, ninguna de la prueba` } })
await paso('…y NO llega a Mateo (No-Therian)', async () => { const { data } = await sb.mateo.from('v_notificaciones').select('texto').eq('tipo', 'encuentro'); return data?.some((n) => /smoke/.test(n.texto)) ? { ok: false, detalle: 'le llegó' } : true })

// ───────────────────────── 5. Moderación
titulo('5 · Moderación y administración')
let palabra
await paso('Admin lee diccionario, auditoría y reportes', async () => { const [p, a, r] = await Promise.all(['palabras_prohibidas', 'auditoria', 'reportes'].map((t) => sb.admin.from(t).select('*').limit(50))); const e = p.error ?? a.error ?? r.error; if (e) return { ok: false, detalle: msg(e) }; palabra = p.data[0]?.palabra; return { ok: !!palabra, detalle: `${p.data.length} palabras · ${a.data.length} bloqueos · ${r.data.length} reportes${palabra ? '' : ' (diccionario vacío)'}` } })
await paso('Luna NO lee el diccionario (RLS)', async () => { const { data } = await sb.luna.from('palabras_prohibidas').select('palabra'); return data?.length === 0 ? true : { ok: false, detalle: 'lo leyó' } })
await paso('Mateo actualizar diccionario → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'actualizar_diccionario', { p_palabras: ['x'] })))
await paso('Mateo quitar cartel → bloqueado', async () => debeFallar(await rpc(sb.mateo, 'quitar_etiqueta_therianfobico', { p_objetivo: uid.luna })))
if (palabra) {
  if (requiere('Filtro anti-insultos en chat', salaGrupo)) await paso(`Filtro anti-insultos: Luna dice «${palabra}» → bloqueado en chat`, async () => debeFallar(await rpc(sb.luna, 'enviar_mensaje', { p_sala: salaGrupo, p_texto: `che ${palabra} vení` })))
  await paso('Luna queda con cartel Therianfóbico (trigger)', async () => { const { data } = await sb.luna.from('profiles').select('fobico').eq('id', uid.luna).single(); return data?.fobico ? true : { ok: false, detalle: 'no se marcó' } })
  await paso('Auditoría registra el bloqueo', async () => { const { data } = await sb.admin.from('auditoria').select('autor_id').eq('autor_id', uid.luna).limit(1); return data?.length ? true : { ok: false, detalle: 'sin registro' } })
  await paso('Admin quita el cartel y Luna es notificada', async () => { const r = await rpc(sb.admin, 'quitar_etiqueta_therianfobico', { p_objetivo: uid.luna }); if (!r.ok) return debeOk(r); const { data } = await sb.luna.from('profiles').select('fobico').eq('id', uid.luna).single(); return data?.fobico === false ? true : { ok: false, detalle: 'sigue marcada' } })
} else registrar('Filtro anti-insultos', false, 'sin palabras en el diccionario (¿seed.sql?)', true)
await paso('Luna reporta un problema; Admin lo ve', async () => { const r = await rpc(sb.luna, 'reportar_problema', { p_categoria: 'sugerencia', p_detalle: '[smoke] prueba automática del reporte' }); if (!r.ok) return debeOk(r); const { data } = await sb.admin.from('reportes').select('id').like('detalle', '[smoke]%'); return data?.length ? true : { ok: false, detalle: 'el admin no lo ve' } })

// ───────────────────────── 6. Notificaciones
titulo('6 · Campana')
await paso('Luna marca como leídas y la vista lo refleja', async () => { const r = await rpc(sb.luna, 'marcar_notificaciones_leidas', {}); if (!r.ok) return debeOk(r); const { data } = await sb.luna.from('v_notificaciones').select('leida').limit(60); return data.length && data.every((n) => n.leida) ? { ok: true, detalle: `${data.length} leídas` } : { ok: false, detalle: 'quedan sin leer' } })

// ───────────────────────── 7. Descubrir
titulo('7 · Descubrir')
const { data: mazo } = await sb.luna.from('perfiles_descubrir').select('id,privado').is('usuario_id', null)
const publicos = (mazo ?? []).filter((p) => !p.privado)
if (publicos.length >= 2) {
  await paso('Luna hace match → sala 1 a 1 con saludo', async () => { const r = await rpc(sb.luna, 'hacer_match', { p_perfil: publicos[0].id }); if (!r.ok) return debeOk(r); limpiar.salas.push(r.valor); const { data } = await sb.luna.from('salas').select('mensajes(texto)').eq('id', r.valor).single(); return data?.mensajes?.length ? true : { ok: false, detalle: 'sin saludo' } })
  await paso('Luna descarta otro perfil', async () => debeOk(await rpc(sb.luna, 'descartar_perfil', { p_perfil: publicos[1].id })))
  await paso('Acciones guardadas (2)', async () => { const { data } = await sb.luna.from('descubrir_acciones').select('perfil_id'); return data.length >= 2 ? true : { ok: false, detalle: `${data.length}` } })
  await paso('reiniciar_descubrir (migración 5)', async () => { const r = await rpc(sb.luna, 'reiniciar_descubrir', {}); if (!r.ok) return { ok: false, detalle: `${r.motivo} → ¿aplicaste la migración 5?` }; const { data } = await sb.luna.from('descubrir_acciones').select('perfil_id'); return data.length === 0 ? true : { ok: false, detalle: 'quedaron acciones' } }, { aviso: true })
} else registrar('Descubrir', false, 'no hay perfiles mock suficientes', true)

// ───────────────────────── 8. Perfil y Storage
titulo('8 · Perfil y Storage')
await paso('Luna edita su bio y la restaura', async () => { const a = await sb.luna.from('profiles').update({ bio: '[smoke] bio' }).eq('id', uid.luna).select('bio').single(); if (a.error) return { ok: false, detalle: msg(a.error) }; const b = await sb.luna.from('profiles').update({ bio: null }).eq('id', uid.luna); return b.error ? { ok: false, detalle: msg(b.error) } : a.data.bio === '[smoke] bio' ? true : { ok: false, detalle: 'no se guardó' } })
await paso('Luna NO puede subirse el rol a admin', async () => { const { error } = await sb.luna.from('profiles').update({ rol: 'admin' }).eq('id', uid.luna); return error ? { ok: true, detalle: 'rechazado' } : { ok: false, detalle: 'LO PERMITIÓ' } })
await paso('Luna NO puede quitarse/ponerse fobico a mano', async () => { const { error } = await sb.luna.from('profiles').update({ fobico: true }).eq('id', uid.luna); return error ? { ok: true, detalle: 'rechazado' } : { ok: false, detalle: 'LO PERMITIÓ' } })
await paso('Luna NO edita el perfil de Mateo', async () => { const { data } = await sb.luna.from('profiles').update({ bio: 'hackeado' }).eq('id', uid.mateo).select('id'); return data?.length ? { ok: false, detalle: 'LO PERMITIÓ' } : true })
await paso('Luna NO puede editar su birth_date', async () => { const { error } = await sb.luna.from('perfiles_privados').update({ birth_date: '2000-01-01' }).eq('user_id', uid.luna); return error ? { ok: true, detalle: 'rechazado' } : { ok: false, detalle: 'LO PERMITIÓ' } })
const webp = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64') // webp mínimo
const ruta = `${uid.luna}/smoke-${Date.now()}.webp`
let subido = false
await paso('Storage: Luna sube una imagen a su carpeta', async () => { const { error } = await sb.luna.storage.from('media').upload(ruta, webp, { contentType: 'image/webp' }); if (error) return { ok: false, detalle: `${msg(error)} → ¿aplicaste la migración 6?` }; subido = true }, { aviso: true })
if (subido) {
  await paso('Storage: la URL pública responde 200', async () => { const { data } = sb.luna.storage.from('media').getPublicUrl(ruta); const r = await fetch(data.publicUrl); return r.ok ? { ok: true, detalle: `${r.status} ${r.headers.get('content-type')}` } : { ok: false, detalle: `HTTP ${r.status}` } })
  await paso('Storage: borra su imagen', async () => { const { error } = await sb.luna.storage.from('media').remove([ruta]); return error ? { ok: false, detalle: msg(error) } : true })
}
await paso('Storage: Luna NO sube a la carpeta de Mateo', async () => { const { error } = await sb.luna.storage.from('media').upload(`${uid.mateo}/smoke.webp`, webp, { contentType: 'image/webp' }); return error ? { ok: true, detalle: 'rechazado' } : { ok: false, detalle: 'LO PERMITIÓ' } }, { aviso: true })
await paso('Storage: tipo no permitido (text/plain) → rechazado', async () => { const { error } = await sb.luna.storage.from('media').upload(`${uid.luna}/smoke.txt`, Buffer.from('hola'), { contentType: 'text/plain' }); return error ? { ok: true, detalle: 'rechazado' } : { ok: false, detalle: 'LO PERMITIÓ' } }, { aviso: true })

// ───────────────────────── Limpieza
titulo('Limpieza')
// Un DELETE que RLS filtra NO da error: devuelve 0 filas. Por eso se verifica cuántas filas se borraron de verdad.
const borrar = async (cliente, tabla, ids) => { for (const id of ids) { const { data, error } = await cliente.from(tabla).delete().eq('id', id).select('id'); if (error || !data?.length) registrar(`borrar ${tabla} ${id.slice(0, 8)}`, false, error ? msg(error) : 'no se borró (RLS)', true) } }
await borrar(sb.luna, 'alertas_perdidos', limpiar.alertas)
await borrar(sb.luna, 'virtuales', limpiar.virtuales)
await borrar(sb.luna, 'presenciales', limpiar.presenciales)
// Salas: los 1 a 1 (Contactar, match) solo los borra el Administrador, y no los «ve»: se borran por la RPC admin_borrar_sala (migración 7).
let salasSinBorrar = 0
for (const id of limpiar.salas) { const r = await rpc(sb.admin, 'admin_borrar_sala', { p_id: id }); if (!r.ok) { salasSinBorrar++; registrar(`borrar sala ${id.slice(0, 8)}`, false, `${r.motivo ?? ''} → ¿aplicaste la migración 7?`, true) } }
// Reportes de prueba (la app no tiene DELETE sobre la tabla: RPC admin_borrar_reporte, migración 7).
{ const { data } = await sb.admin.from('reportes').select('id').like('detalle', '[smoke]%'); for (const { id } of data ?? []) { const r = await rpc(sb.admin, 'admin_borrar_reporte', { p_id: id }); if (!r.ok) registrar(`borrar reporte ${id.slice(0, 8)}`, false, `${r.motivo ?? ''} → ¿aplicaste la migración 7?`, true) } }
console.log(salasSinBorrar ? '  ! quedaron salas de prueba sin borrar: aplicá la migración 7 y corré `npm run smoke:limpiar -- --borrar`' : '  (datos «[smoke]» borrados; las notificaciones y la auditoría generadas quedan como historial)')

// ───────────────────────── Resumen
const fallas = resultados.filter((r) => !r.ok && !r.aviso), avisos = resultados.filter((r) => !r.ok && r.aviso)
console.log(`\n════ ${resultados.length - fallas.length - avisos.length} OK · ${fallas.length} FALLAS · ${avisos.length} avisos ════`)
for (const f of fallas) console.log(`  ✗ [${f.seccion}] ${f.nombre}`)
for (const a of avisos) console.log(`  ! [${a.seccion}] ${a.nombre}`)
process.exit(fallas.length ? 1 : 0)
