# Therian Hub · Backend en Supabase

Base de datos relacional (PostgreSQL) con **tiempo real** para chat, encuentros, alertas de perdidos y notificaciones.

```
supabase/
├── migrations/
│   ├── 20261130000001_esquema.sql           ← tablas, tipos, índices
│   ├── 20261130000002_funciones_triggers.sql ← reglas de negocio, filtro anti-insultos, notificaciones, RPC
│   ├── 20261130000003_rls_realtime.sql      ← seguridad por fila, vistas, publicación Realtime
│   ├── 20261130000004_hardening.sql         ← catálogos, funciones internas privadas, completar fecha, correcciones de auditoría
│   ├── 20261130000005_descubrir_reiniciar.sql ← RPC reiniciar_descubrir() («Limpiar filtros» en Descubrir; aún sin probar en Postgres)
│   └── 20261130000006_storage_media.sql     ← bucket público `media` + políticas por carpeta de usuario (sin probar)
├── seed.sql                                  ← catálogos + los 14 perfiles mock + contenido de ejemplo
└── README.md
```

> ✅ **Probado en Postgres real (PGlite, PG 17 en WASM), con 46 verificaciones:** las 4 migraciones y el seed corren de punta a punta, son re-ejecutables (idempotentes), y se comprobaron RLS, permisos por columna, filtro anti-insultos, Modo Patita, alta de usuarios y los RPC con distintos roles (`anon`, `authenticated`, admin).
> ⚠️ **Todavía no probado contra Supabase real:** Auth (OAuth/email), PostgREST y Realtime no se ejecutaron. Corré primero todo en un proyecto de prueba (o *branch*) antes de usar datos reales. Abajo hay un smoke test.

---

## 1. Cómo subirlo

**Opción A · Supabase CLI (recomendada)**

```bash
npm i -g supabase            # o: npx supabase ...
supabase login
supabase link --project-ref <tu-project-ref>
supabase db push             # aplica las migraciones en orden
psql "<connection-string>" -f supabase/seed.sql   # o pegá seed.sql en el SQL Editor
```

En local: `supabase start` y después `supabase db reset` (aplica migraciones + `seed.sql` solo).

**Opción B · Dashboard**: SQL Editor → pegá y ejecutá **en este orden** los archivos `…0001`, `…0002`, `…0003`, `…0004` y por último `seed.sql` (el seed necesita los catálogos que crea la migración 4).

---

## 2. Modelo de datos

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1 cuenta = 1 perfil"
  PROFILES ||--|| PERFILES_PRIVADOS : "birth_date, patita"
  PROFILES ||--o{ THERIANS : "varios por cuenta"
  THERIANS }o--o{ ESPECIES : therian_especies
  PROFILES }o--o{ ESPECIES : "perfil_especies (gusta/excluye)"
  PERFILES_DESCUBRIR }o--o{ ESPECIES : perfil_descubrir_especies
  PROFILES ||--o{ DESCUBRIR_ACCIONES : "aceptó/descartó"

  PROFILES ||--o{ VIRTUALES : crea
  VIRTUALES }o--o{ ACTIVIDADES : virtual_actividades
  VIRTUALES ||--o{ VIRTUAL_MIEMBROS : "se unen"
  PROFILES ||--o{ PRESENCIALES : crea
  PRESENCIALES ||--o{ PRESENCIAL_RSVP : "asistiré / tal vez / no puedo"
  PROFILES ||--o{ ALERTAS_PERDIDOS : publica
  ALERTAS_PERDIDOS ||--o{ ALERTA_COMENTARIOS : comentarios

  SALAS ||--o{ SALA_MIEMBROS : miembros
  SALAS ||--o{ MENSAJES : mensajes
  MENSAJES }o--o| PRESENCIALES : "tarjeta en el chat"

  PROFILES ||--o{ NOTIFICACIONES : "audiencia usuario/todos/admins"
  NOTIFICACIONES ||--o{ NOTIFICACIONES_LEIDAS : leída
  PROFILES ||--o{ REPORTES : reporta
  PROFILES ||--o{ AUDITORIA : "insultos detectados"
```

Cómo se tradujo el `DB` del front (`src/data.ts`):

| Front (`DB`) | Base de datos |
|---|---|
| `users[]` (+ `pass`, `email`) | `auth.users` (Supabase Auth) + `profiles` + `perfiles_privados` |
| `User.therians[]`, `gustanEspecies[]`, `excluidas[]` | `therians` + `therian_especies`, `perfil_especies` |
| `PERFILES` (14 mock) | `perfiles_descubrir` (+ `usuario_id` para perfiles reales a futuro) |
| `vistos` | `descubrir_acciones` |
| `salas[]` + `miembros[]` + `mensajes[]` | `salas`, `sala_miembros`, `mensajes` |
| `virtuales[]`, `presenciales[]`, `perdidos[]` | `virtuales`, `presenciales`, `alertas_perdidos` (+ tablas hijas) |
| `rsvp{}` / `comentarios[]` | `presencial_rsvp` / `alerta_comentarios` |
| `notificaciones[]` (`leidaPor[]`) | `notificaciones` + `notificaciones_leidas` |
| `palabrasProhibidas`, `auditoria`, `reportes` | tablas homónimas |
| `oscuro` | preferencia local del dispositivo (no va a la base) |

Decisiones de privacidad: la **fecha de nacimiento** y el **Modo Patita** están en `perfiles_privados` (solo las lee su dueño). La edad se publica calculada en la vista `v_perfiles`. La edad **siempre sale de `birth_date`**, como `calcularEdad` en el front.

---

## 3. Reglas que ahora se hacen cumplir en la base

Lo que antes hacía el front (y se podía saltear) ahora no se puede esquivar:

| Regla | Dónde |
|---|---|
| Modo Patita solo `≥ 18`; aísla contenido privado | `activar_patita()` + RLS (`patita_activa()`) |
| No-Therian no ve ni crea encuentros/salas; su chat 1 a 1 sigue libre (REQ-06) | RLS + RPC |
| Filtro anti-insultos en chat, comentarios y publicaciones; asigna `Therianfóbico` | `_moderar()` dentro de cada RPC |
| Solo `admin` edita el diccionario y quita `Therianfóbico` | `actualizar_diccionario()`, `quitar_etiqueta_therianfobico()` |
| Un usuario no puede darse `rol = admin` ni quitarse `fobico` | permisos por columna (no hay `UPDATE` sobre esas columnas) |
| Capacidad y especies de salas/encuentros | `alternar_sala()`, `alternar_virtual()` |
| «Nuevo encuentro disponible», match, mensaje, RSVP, comentario, contacto, moderación | triggers + `_notificar()` |

> Los mensajes **no se insertan directo**: el cliente llama a `enviar_mensaje()`. Si el texto es ofensivo, la función devuelve `{ok:false}` *y* deja persistido el cartel + auditoría (por eso no usa excepciones).

---

## 4. Conectar el front (tiempo real)

El front ya trae el cliente (`src/supabaseClient.ts`) y, **detrás de un flag**, la primera conexión real: **cuentas (`supabase.auth`) y alertas de perdidos**. El resto (chat, encuentros, Descubrir, notificaciones) sigue local hasta que se conecte de a una.

1. Copiá `.env.example` a `.env.local` y poné `VITE_USE_SUPABASE=true`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_DEMO_PASSWORD`. Reiniciá `npm run dev`.
2. En Supabase: *Authentication → Providers → Email*. Para probar rápido, apagá **Confirm email** (si no, el registro avisa «Confirmá tu correo» y no inicia sesión). La clave mínima de Supabase es **6** (el registro lo exige en este modo).
3. Creá las 4 cuentas de prueba (§5) con la misma `VITE_DEMO_PASSWORD`.

**Qué hace en modo Supabase**
- **Registro / login / logout / restaurar sesión** → `supabase.auth` (`signUp` con los datos que lee el trigger `handle_new_user`; después guarda alcance, gustos, exclusiones y therians en sus tablas).
- **Accesos rápidos y social simulado** → entran con las cuentas reales de §5 (si no existen, se ve el error exacto de Supabase).
- **Alertas**: `Inicio` lee `alertas_perdidos` + `alerta_comentarios`; publicar, cambiar estado y comentar van por `publicar_alerta`, `cambiar_estado_alerta` y `comentar_alerta`; tiempo real por Realtime.
- **Sin fallback silencioso:** cada error se escribe en la consola (`[Supabase] …` con `message`, `code`, `details`, `hint`) y se muestra con el texto exacto en la pantalla (formulario de alerta, comentarios, `Inicio` y pantalla de ingreso).
- **Todo conectado:** alertas, encuentros y RSVP, salas y chat (incl. match y «Contactar»), notificaciones, moderación y reportes, Modo Patita, Descubrir, edición de perfil y fotos (Storage). Con `VITE_USE_SUPABASE=false` todo sigue funcionando en local.
- **Verificación:** `npm run smoke:supabase` (ver §5b).

Si falta configurar el entorno, `obtenerSupabase()` (en `src/supabaseClient.ts`) lanza un error claro y se muestra en la pantalla de ingreso.

**Escribir = RPC.** Devuelven la misma forma que `Resultado<T>`:

```ts
const { data } = await supabase.rpc('enviar_mensaje', { p_sala: salaId, p_texto: texto })
// data → { ok: true, valor: '<uuid>' }  |  { ok: false, motivo: '…' }
```

**Leer = tablas/vistas + suscripción.** Hay que estar logueado: Realtime usa tu JWT y aplica RLS, así que solo te llegan filas que podés ver.

```ts
// Chat en vivo de una sala
supabase.channel(`sala:${salaId}`)
  .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `sala_id=eq.${salaId}` },
      (p) => agregarMensaje(p.new))
  .subscribe()

// Inicio: encuentros y alertas nuevas, cambios de estado, RSVP y comentarios
supabase.channel('feed')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'virtuales' },          refrescarFeed)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'presenciales' },       refrescarFeed)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'alertas_perdidos' },   refrescarFeed)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'presencial_rsvp' },    refrescarRSVP)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerta_comentarios' }, refrescarComentarios)
  .subscribe()

// Campana: llega una fila nueva en `notificaciones` → releer la vista con la bandera `leida`
supabase.channel('campana')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notificaciones' }, recargarCampana)
  .subscribe()
// const { data } = await supabase.from('v_notificaciones').select('*').order('created_at', { ascending: false }).limit(80)
```

Tablas publicadas en Realtime: `mensajes, salas, sala_miembros, virtuales, virtual_miembros, presenciales, presencial_rsvp, alertas_perdidos, alerta_comentarios, notificaciones, profiles` (esta última para ver el cartel `Therianfóbico` apenas se asigna o se quita).

### `IServicioComunidad` → RPC

| Método del front | RPC |
|---|---|
| `crearEncuentroVirtual` / `crearEncuentroPresencial` | `crear_encuentro_virtual` / `crear_encuentro_presencial` |
| `alternarVirtual` / `responderRSVP` | `alternar_virtual` / `responder_rsvp` |
| `publicarAlerta` / `cambiarEstadoAlerta` | `publicar_alerta` / `cambiar_estado_alerta` |
| `comentarAlerta` / `contactarAlerta` | `comentar_alerta` / `contactar_alerta` |
| `crearSala` / `alternarSala` / `enviarMensaje` | `crear_sala` / `alternar_sala` / `enviar_mensaje` |
| `hacerMatch` / `descartarPerfil` | `hacer_match` / `descartar_perfil` |
| `activarPatita` | `activar_patita` |
| (cuentas OAuth) completar fecha de nacimiento, **una sola vez** | `completar_fecha_nacimiento` |
| `quitarEtiquetaTherianfobico` / `actualizarDiccionario` | `quitar_etiqueta_therianfobico` / `actualizar_diccionario` |
| `reportarProblema` / `marcarNotificacionesLeidas` | `reportar_problema` / `marcar_notificaciones_leidas` |
| `permisos(u)` | no hace falta RPC: salen de `v_perfiles` (`es_therian`, `edad`, `rol`) + `perfiles_privados.patita` |

Registro con el formulario de 2 pasos:

```ts
await supabase.auth.signUp({
  email, password,
  options: { data: { nombre, birth_date: '2001-05-14', es_therian: true, novedades: false, acepto_terminos: true, ciudad: 'Rosario' } },
})
// El trigger handle_new_user crea profiles + perfiles_privados. Con email la fecha es OBLIGATORIA
// y se rechazan menores de 13. Las cuentas OAuth entran sin fecha y la completan con
// completar_fecha_nacimiento() (hasta entonces se las trata como menores de 18).
```

---

## 5. Cuentas de prueba (los 4 accesos rápidos)

Los usuarios viven en Supabase Auth, así que no se pueden sembrar con SQL común. Creá estas cuentas desde **Authentication → Users → Add user** (con *Auto Confirm*) o con `signUp`, usando `user_metadata` como arriba:

| Email | nombre | es_therian | birth_date (ejemplo) |
|---|---|---|---|
| `luna@therianhub.app` | Luna | true | 2002-01-01 |
| `mateo@therianhub.app` | Mateo | false | 1997-01-01 |
| `tomi@therianhub.app` | Tomi | true | 2011-01-01 *(menor de 18)* |
| `admin@therianhub.app` | Administrador | true | 1996-01-01 |

Después, una sola vez, el rol de admin (solo se puede asignar con acceso de servicio):

```sql
update public.profiles set rol = 'admin'
where id = (select id from auth.users where email = 'admin@therianhub.app');
```

> Si las cuentas ya existen pero sin `user_metadata` (Luna sin `es_therian`, sin fecha de nacimiento, sin rol admin), corré **`supabase/cuentas_demo.sql`** en el SQL Editor: deja las 4 cuentas como las espera la app. Es re-ejecutable.

### 5b. Smoke test de punta a punta

```bash
npm run smoke:supabase
```

Lee `.env.local`, entra con las 4 cuentas y ejecuta las **mismas** consultas y RPC que la app (alertas, encuentros, salas, chat, notificaciones, moderación, Descubrir, perfil y Storage), incluidas las reglas de seguridad (No-Therian, menores, solo Administrador, RLS, carpeta propia en Storage). Crea datos `[smoke]` y los borra al terminar. Devuelve código 1 si hay fallas; los *avisos* (Realtime, migraciones 5 y 6, diccionario vacío) no lo hacen fallar. Necesita las migraciones 1–6, `seed.sql` y las cuentas de §5.


---

## 6. Smoke test (SQL Editor, después de crear las cuentas)

```sql
-- Catálogos y mock
select count(*) from public.especies;            -- 16
select count(*) from public.perfiles_descubrir;  -- 14

-- Filtro anti-insultos (debe devolver 'pelotudo')
select public._palabra_ofensiva('Sos un PELOTUDO, che');

-- Normalización (debe devolver 'anda a cagar ya')
select public.normalizar_texto('¡Andá a cagar, ya!');
```

Para probar RPC como un usuario real, hacelo desde el front (o con `supabase-js` logueado): desde el SQL Editor `auth.uid()` es `null` y las RPC responden «Tenés que iniciar sesión».

---

## 7. Limitaciones y cosas a decidir

- **Respuestas automáticas del chat 1 a 1** (`simularRespuesta` en `ServicioChat`): no están en el backend. Los matches con los 14 perfiles mock reciben solo el saludo inicial. Si querés que "contesten", va en una Edge Function o se mantiene en el cliente.
- **Nombre de un chat 1 a 1:** `salas.nombre` guarda el rótulo desde el punto de vista de quien lo abrió. Cuando un 1 a 1 tiene dos personas reales, el front debería mostrar el nombre **de la otra** (join `sala_miembros → profiles`).
- **Miembros de los encuentros de ejemplo:** los virtuales sembrados quedan sin miembros (los nombres del mock no son cuentas reales).
- **Login social:** Google, X y Facebook se configuran en *Authentication → Providers*. Verificá si **Bluesky** está disponible como proveedor nativo en tu proyecto; si no, necesita un flujo propio. Las cuentas OAuth llegan **sin `birth_date`**: se las trata como menores de 18 (sin Modo Patita) hasta que la carguen con `completar_fecha_nacimiento()`. El front debe pedirla tras el primer ingreso.
- **Cambiar la fecha de nacimiento** no se permite desde el cliente: se carga una sola vez y una corrección posterior la hace soporte con acceso de servicio.
- **Cambio de contraseña / de cuenta** → `supabase.auth.updateUser` / `signOut` + `signIn`. «Recordarme» → persistencia de sesión del cliente.
- **Eventos `DELETE` de Realtime no se filtran por RLS:** llegan solo con la clave primaria (el front debe reconciliar borrados por `id`, sin filtrar por `sala_id`). Por eso no hay datos sensibles en las claves primarias.
- **Retención de notificaciones:** el front guardaba las últimas 80. En la base crecen sin límite; con `pg_cron`:
  ```sql
  select cron.schedule('limpiar-notificaciones', '0 4 * * *',
    $$ delete from public.notificaciones where created_at < now() - interval '60 days' $$);
  ```
- **Escala de Realtime:** la política de `notificaciones` evalúa funciones por suscriptor. Está bien para un grupo piloto; si crece, conviene notificaciones por usuario (`audiencia = 'usuario'`) en vez de difusión.
- **Sin clave de servicio en el front:** usá solo la `anon key`. La `service_role` nunca va en el cliente.
- **Funciones nuevas: no quedan expuestas por defecto.** La migración 4 quita `execute` a `anon`/`authenticated` para toda función futura. Cada RPC nuevo del cliente necesita su `grant execute on function … to authenticated;`.
- **Pendiente de decisión de producto (no tocado):** (1) `v_perfiles` publica la **edad exacta de todos**, menores incluidos, junto a la ciudad: conviene mostrar solo un rango a menores de 18; además `hacer_match` abre chats 1 a 1 con usuarios reales sin consentimiento de la otra parte. (2) El diccionario inicial tiene términos ambiguos (`basura`, `forro`, `inutil`, `enfermo mental`): un solo falso positivo deja el cartel público «Therianfóbico» hasta que un admin lo quite. (3) No hay límite de frecuencia en RPC (mensajes, reportes, comentarios, contactar): conviene sumarlo antes de abrir a público. (4) `es_therian` es editable por el propio usuario.

---

## 6. Acceso con Google y despliegue en Netlify

### 6.1 Google (una sola vez)
1. **Google Cloud Console** → *APIs y servicios* → *Pantalla de consentimiento de OAuth* (tipo Externo; en «Prueba» solo entran los correos que agregues como *usuarios de prueba*; para el cliente, publicá la app) → *Credenciales* → *Crear ID de cliente OAuth* → **Aplicación web**.
2. En **URI de redirección autorizados** poné exactamente: `https://<tu-project-ref>.supabase.co/auth/v1/callback` (es la de Supabase, **no** la de Netlify).
3. Copiá *Client ID* y *Client secret* → **Supabase → Authentication → Providers → Google** → activalo y pegalos.

### 6.2 URLs permitidas (Supabase → Authentication → URL Configuration)
- **Site URL**: la URL de producción (p. ej. `https://tu-sitio.netlify.app` o tu dominio).
- **Redirect URLs** (una por línea): `https://tu-sitio.netlify.app/**`, `http://localhost:5173/**` y, si usás *deploy previews*, `https://*--tu-sitio.netlify.app/**`.
Para probar con el celular por Wi‑Fi (`npm run dev` ya expone la red), sumá también `http://192.168.*.*:5173/**` (o tu IP exacta). Solo hace falta para **Google**: el login con correo y los accesos rápidos no usan redirecciones. En Netlify los accesos rápidos solo cargan el correo (no hay `VITE_DEMO_PASSWORD` a propósito) y escribís la clave de prueba; si el sitio dice «Modo LOCAL» en la consola, faltan `VITE_USE_SUPABASE=true`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en Netlify y hay que volver a desplegar.
La app vuelve a `window.location.origin`, así que el mismo código sirve en local y en Netlify; si el origen no está en la lista, Supabase redirige al *Site URL* y parece que «no entra».

### 6.3 Netlify
`netlify.toml` ya define el build (`npm run build` → `dist`), Node 22, la redirección SPA y cabeceras. En **Site configuration → Environment variables** cargá:

| Variable | Valor |
|---|---|
| `VITE_USE_SUPABASE` | `true` |
| `VITE_SUPABASE_URL` | `https://<tu-project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | la clave *publishable/anon* (es pública por diseño; la seguridad la dan RLS y las RPC) |

> ⚠️ **No cargues `VITE_DEMO_PASSWORD` ni la `service_role`.** Todo `VITE_*` se incrusta en el JavaScript que baja el navegador: con la clave demo cualquiera entraría como Administrador. Sin ella, los accesos rápidos se ocultan en modo Supabase.

Después de cambiar variables hay que **volver a desplegar** (se leen en el build). Con la cuenta del cliente: creá su usuario Administrador con `signUp` o desde *Authentication → Users* y asignale el rol con el `update public.profiles set rol = 'admin' …` de §5.

### 6.4 Primer acceso con Google
Una cuenta nueva por Google llega **sin fecha de nacimiento** (Google no la informa): la app muestra una pantalla obligatoria («Falta un paso») que pide fecha de nacimiento y si sos therian, y la guarda con `completar_fecha_nacimiento` (una sola vez; mientras tanto se la trata como menor de 18). Solo Google está habilitado; X, Facebook y Bluesky muestran un aviso hasta que se configuren en Supabase.
