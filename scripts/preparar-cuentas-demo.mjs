// Completa los datos de las 4 cuentas de prueba usando SU PROPIA sesión (sin claves de servicio):
// es_therian, fecha de nacimiento (una sola vez), un therian con su especie y como activo.
// NO puede dar el rol admin ni aplicar migraciones: eso necesita el SQL Editor (ver el resumen final).
// Uso: npm run demo:preparar   (re-ejecutable)
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }),
)
const { VITE_SUPABASE_URL: URL_, VITE_SUPABASE_PUBLISHABLE_KEY: KEY, VITE_DEMO_PASSWORD: CLAVE } = env
if (!URL_ || !KEY || !CLAVE) { console.error('Faltan VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY o VITE_DEMO_PASSWORD en .env.local'); process.exit(2) }

const CUENTAS = [
  { email: 'luna@therianhub.app', nombre: 'Luna', therian: true, nace: '2002-01-01', th: { nombre: 'Luna', edad: 24, especie: 'Lobo' } },
  { email: 'mateo@therianhub.app', nombre: 'Mateo', therian: false, nace: '1997-01-01' },
  { email: 'tomi@therianhub.app', nombre: 'Tomi', therian: true, nace: '2011-01-01', th: { nombre: 'Tomi', edad: 16, especie: 'Zorro' } },
  { email: 'admin@therianhub.app', nombre: 'Administrador', therian: true, nace: '1996-01-01', th: { nombre: 'Admin', edad: 30, especie: 'Búho' } },
]
const msg = (e) => [e.message, e.code && `código ${e.code}`].filter(Boolean).join(' · ')
let errores = 0
const falla = (t) => { errores++; console.log(`    ✗ ${t}`) }

for (const c of CUENTAS) {
  console.log(`\n${c.email}`)
  const sb = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: ses, error: eLogin } = await sb.auth.signInWithPassword({ email: c.email, password: CLAVE })
  if (eLogin) { falla(`no pude entrar (${msg(eLogin)}): creá la cuenta en Authentication → Users`); continue }
  const uid = ses.user.id

  const up = await sb.from('profiles').update({ nombre: c.nombre, es_therian: c.therian }).eq('id', uid)
  if (up.error) falla(`perfil: ${msg(up.error)}`)
  else console.log(`    ✓ perfil (es_therian = ${c.therian})`)

  const f = await sb.rpc('completar_fecha_nacimiento', { p_fecha: c.nace })
  if (f.error) falla(`fecha: ${msg(f.error)}`)
  else if (f.data?.ok) console.log(`    ✓ fecha de nacimiento ${c.nace}`)
  else console.log(`    · fecha: ${f.data?.motivo}`)

  if (c.th) {
    const prev = await sb.from('therians').select('id').eq('owner_id', uid)
    if (prev.error) { falla(`therians: ${msg(prev.error)}`); continue }
    if (prev.data.length) { console.log('    · ya tiene therian'); continue }
    const esp = await sb.from('especies').select('id').eq('nombre', c.th.especie).single()
    if (esp.error) { falla(`especie ${c.th.especie}: ${msg(esp.error)}`); continue }
    const t = await sb.from('therians').insert({ owner_id: uid, nombre: c.th.nombre, edad: c.th.edad, ciudad: 'Buenos Aires' }).select('id').single()
    if (t.error) { falla(`crear therian: ${msg(t.error)}`); continue }
    const te = await sb.from('therian_especies').insert({ therian_id: t.data.id, especie_id: esp.data.id })
    const act = await sb.from('profiles').update({ therian_activo_id: t.data.id }).eq('id', uid)
    if (te.error || act.error) falla(`especie/activo: ${msg(te.error ?? act.error)}`)
    else console.log(`    ✓ therian ${c.th.nombre} (${c.th.especie}) activo`)
  }
}

// Qué falta que solo se hace con acceso privilegiado
console.log('\nComprobaciones que requieren el SQL Editor:')
const admin = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
await admin.auth.signInWithPassword({ email: 'admin@therianhub.app', password: CLAVE })
const { data: yo } = await admin.from('profiles').select('rol').eq('id', (await admin.auth.getUser()).data.user?.id).maybeSingle()
const pendientes = []
if (yo?.rol !== 'admin') pendientes.push("update public.profiles set rol = 'admin'\nwhere id = (select id from auth.users where email = 'admin@therianhub.app');")
const r5 = await admin.rpc('reiniciar_descubrir')
if (r5.error?.code === 'PGRST202') pendientes.push('migración 5 → supabase/migrations/20261130000005_descubrir_reiniciar.sql')
// `storage.getBucket` exige permisos que un usuario común no tiene (daba un falso «falta»): se prueba con una subida real a su carpeta.
const uidAdmin = (await admin.auth.getUser()).data.user?.id
const ruta = `${uidAdmin}/prueba-${Date.now()}.webp`
const subida = await admin.storage.from('media').upload(ruta, Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64'), { contentType: 'image/webp' })
if (subida.error) pendientes.push(`migración 6 → supabase/migrations/20261130000006_storage_media.sql (${subida.error.message})`)
else await admin.storage.from('media').remove([ruta])
if (!pendientes.length) console.log('  ✓ rol admin y migraciones 5 y 6 en orden')
else for (const p of pendientes) console.log(`  ✗ falta: ${p}`)
process.exit(errores ? 1 : 0)
