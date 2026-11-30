// Borra los restos de pruebas «[smoke]» (salas 1 a 1 de alertas de prueba, reportes, alertas, encuentros) usando la cuenta Administrador.
// Uso: npm run smoke:limpiar          → solo LISTA lo que encontró
//      npm run smoke:limpiar -- --borrar  → lista y BORRA
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.trim().startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const borrar = process.argv.includes('--borrar')
const CUENTAS = ['luna', 'mateo', 'tomi', 'admin']
const sesiones = {}
for (const c of CUENTAS) {
  const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await sb.auth.signInWithPassword({ email: `${c}@therianhub.app`, password: env.VITE_DEMO_PASSWORD })
  if (error) { console.error(`No pude entrar como ${c}: ${error.message}`); process.exit(1) }
  sesiones[c] = sb
}

// RLS: solo los MIEMBROS ven una sala y solo su DUEÑO (o el admin, si la ve) la borra; un delete ajeno no da error, borra 0 filas.
// Por eso se recorre cada cuenta: lista lo que ve y borra lo que le pertenece.
const vistas = new Map() // id → descripción
const dueños = new Map() // id → cuentas que la pueden ver
for (const [c, sb] of Object.entries(sesiones)) {
  const { data, error } = await sb.from('salas').select('id, nombre, sub, sala_miembros(profiles(nombre)), mensajes(texto)').or('sub.like.Alerta · [smoke]%,nombre.like.[smoke]%')
  if (error) { console.error(`${c}: ${error.message}`); continue }
  for (const s of data) {
    vistas.set(s.id, `${s.id.slice(0, 8)} · ${s.nombre} / ${s.sub} · ${s.sala_miembros.map((m) => m.profiles?.nombre).join(' + ')} · ${s.mensajes.map((m) => `«${m.texto}»`).join(', ')}`)
    dueños.set(s.id, [...(dueños.get(s.id) ?? []), c])
  }
}
console.log(`Salas de prueba: ${vistas.size}`)
for (const [id, d] of vistas) console.log(`  ${d}`)

const otros = [['alertas_perdidos', 'nombre'], ['virtuales', 'titulo'], ['presenciales', 'titulo'], ['reportes', 'detalle']]
const restos = {}
for (const [tabla, col] of otros) {
  const { data, error } = await sesiones.admin.from(tabla).select('id').like(col, '[smoke]%')
  if (error) { console.error(`${tabla}: ${error.message}`); continue }
  restos[tabla] = data.map((x) => x.id)
  console.log(`${tabla} «[smoke]»: ${data.length}`)
}
if (!borrar) { console.log('\nNo se borró nada. Repetí con: npm run smoke:limpiar -- --borrar'); process.exit(0) }

let total = 0, pendientes = 0
// Los 1 a 1 no se pueden borrar con un DELETE (solo el admin, y RLS no se los muestra): RPC admin_borrar_sala (migración 7).
for (const id of vistas.keys()) {
  const { data, error } = await sesiones.admin.rpc('admin_borrar_sala', { p_id: id })
  if (error || !data?.ok) { pendientes++; console.error(`  ✗ sala ${id.slice(0, 8)}: ${error?.message ?? data?.motivo} → ¿aplicaste la migración 7?`) } else total++
}
console.log(`  ✓ salas: ${vistas.size - pendientes} borrada(s)`)
for (const id of restos.reportes ?? []) {
  const { data, error } = await sesiones.admin.rpc('admin_borrar_reporte', { p_id: id })
  if (error || !data?.ok) { pendientes++; console.error(`  ✗ reporte ${id.slice(0, 8)}: ${error?.message ?? data?.motivo}`) } else total++
}
for (const t of ['alertas_perdidos', 'virtuales', 'presenciales']) {
  const ids = restos[t] ?? []
  if (!ids.length) continue
  const { data, error } = await sesiones.admin.from(t).delete().in('id', ids).select('id')
  if (error) console.error(`  ✗ ${t}: ${error.message}`)
  else { total += data.length; console.log(`  ✓ ${t}: ${data.length} borrada(s)`) }
}
console.log(`\nBorrados ${total} registro(s)${pendientes ? `; ${pendientes} sala(s) sin borrar` : ''}.`)
process.exit(pendientes ? 1 : 0)
