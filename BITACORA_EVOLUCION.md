# Bitácora técnica y de ingeniería de prompts — `therianhub-lite`

> Ficha técnica 1 de 2. Cubre el ciclo de vida de `therianhub-lite` desde el prototipo lite (27/11/2026) hasta la integración completa en `main` con Supabase y Google OAuth (30/11/2026).
> **Alcance:** solo `therianhub-lite`. Los commits previos (`18be6e0` … `f49f904`, mockup/PWA inicial) vienen del proyecto web anterior, que era un repositorio aparte, y se excluyen.
> **Fuentes:** `git log --stat`, `supabase/migrations/`, `scripts/`, `src/` y `docs/`.
> **Nota sobre los prompts:** los prompts de §4.2 están reconstruidos y depurados a partir de lo que cada commit dejó construido (mensajes, archivos tocados y decisiones). No son transcripciones literales de la conversación.

---

## Línea de tiempo

| Fecha | Commit | Hito |
|---|---|---|
| 27/11 | `5fe4d30` | Prototipo lite con los 12 requisitos del cliente (estado local/mock) |
| 29/11 | `0ece41c` | v2: unificación Web = App, 4 secciones, 8 patrones de diseño (hoy reducidos a 6, ver 01/12), Top 3 |
| 29/11 | `b3c10d2` | Acceso social, salas/grupos, menú de cuenta, adaptadores de media |
| 30/11 | `466486f`, `73bf3bf` | Ajustes de `ui.tsx` y transiciones Glassprismatic (splash + estela de login) |
| 30/11 | `a6cfb95`, `48a5270` | Esquema Supabase (migraciones 1–3) y endurecimiento (migración 4) |
| 30/11 | `3406756` … `e36ec3b` | Servicios reales: auth, alertas, encuentros, chat, notificaciones, Descubrir, Storage |
| 30/11 | `676ddfe` … `c026be3` | Smoke test, cuentas demo, `pendientes.sql` |
| 30/11 | `8aa2949`, `1d8a85a` | Fix de chat 1 a 1, migración 7 y merge de `rama-de-prueba/supabase` |
| 30/11 | `ab40c7a`, `8b2fbe5` | Google OAuth, Netlify y merge de `feat/transiciones-glassprismatic` |
| 30/11 | `190a814`, `5f488fc` | Accesos rápidos robustos en móvil/Netlify y deploy |
| 01/12 | `9f6d0f9` | Alineación con la cátedra: 6 patrones activos (se suma `MediaUploadLogDecorator`; Proxy → `ControlAccesoLocal`, Strategy → funciones puras, Builder → helper + `validarUsuario`) |
| 01/12 | `30e1bef` | README con logo, diagramas y URL de producción; ficha con 29 tablas |
| 01/12 | *(commit de sincronización documental)* | Datos al día: 6 patrones activos, 29 tablas y último commit de cierre |

---

## Etapa 1 — Arquitectura base «Lite» e identidad visual (Glassprismatic)

### 1.1 Cómo nació el MVP ligero
- **Commit `5fe4d30` (27/11):** prototipo minimalista con **React + TypeScript estricto + Tailwind CSS v4 + Vite**, sin backend.
- **Estado local/mock:** todo vivía en `src/store.tsx` + `src/data.ts` (14 perfiles mock aprobados, salas, encuentros y perdidos de ejemplo). La idea fue validar flujos rápido, sin infraestructura, con una versión liviana para mostrar al cliente.
- **Pantallas iniciales:** `Login`, `Explorar`, `Encuentros`, `Perdidos` y `Menu`. Se guardaron las referencias de Figma en `docs/_referencias/` (no se compilan).
- **Reglas de proyecto desde el día 1:** `CLAUDE.md` con la lista negra (sin neobrutalismo, sin Super Like, sin sonidos, sin librerías de animación nuevas) y el cierre obligatorio `tsc --noEmit` + `npm run build` en 0 errores.

### 1.2 v2: unificación Web = App (`0ece41c`, 29/11)
Tras la devolución del cliente (`docs/devolucion-cliente-v1.md`) se reestructuró todo:
- **4 secciones idénticas en web y celular:** `Inicio` (encuentros + perdidos), `Descubrir`, `Social` (chat + encuentros virtuales y presenciales) y `Perfil`. Se eliminaron `Explorar`, `Encuentros`, `Perdidos` y `Menu` como pestañas.
- **Capa de dominio en `src/domain/`** con **8 patrones** en esta versión (Singleton, Factory Method, Builder, Observer, Dependency Injection, Strategy, Adapter y Proxy). **Actualización 01/12:** se alineó con la cátedra a **6 patrones activos** — Singleton (`LocalStorageGateway`), Factory Method (`CreadorPublicacion`), Observer (`MotorEventosComunidad`), Dependency Injection (`container.ts`), Adapter (`adapters/`, `Servicio*Supabase`) y **Decorator** (`MediaUploadLogDecorator` sobre `IMediaUploadAdapter`); Proxy, Strategy y Builder se retiraron porque PostgreSQL absorbe sus responsabilidades (detalle en `docs/arquitectura-patrones.md`).
- **Top 3 del cliente:** campana de notificaciones, diccionario persistente anti-insultos y mapa OSM con RSVP.
- **Sistema de temas** por `document.documentElement.dataset.theme`: Claro, Oscuro y Modo Patita +18 (`index.css`, tokens con `@theme inline`).

### 1.3 Identidad visual y UI (`b3c10d2`, `466486f`, `73bf3bf`)
- **`BrandLogo`** (badge de patita + `Therian`/`Hub`), tipografía de marca Plus Jakarta Sans solo para logotipo y portada.
- **`AuthScreen`:** portada Hero en web (solo enlaces `Pilares` y `Preguntas`), login compacto directo en celular/PWA, inputs con etiqueta flotante (`CampoFlotante`), CTA con shimmer (`BotonCTA`), halo ambiental reactivo y registro en 2 pasos.
- **Sistema Glassprismatic** (commit `73bf3bf`, +159 líneas en `index.css`):
  - `AppSplashScreen`: pantalla de carga solo en versión App (viewport `< md` o PWA `standalone`), 1850 ms, una vez por sesión (`th-splash-visto`).
  - `WebLoginTransition`: estela de transición post-login, solo en escritorio y solo en el paso no autenticado → autenticado (no al recargar).
  - Referencia visual guardada en `docs/referencia-visual/PantallaCargaNew.jpg`.
- **Navegación:** barra superior en web; en móvil, header compacto + dock flotante `.gdock` que se oculta al entrar a un chat.
- **Moderación y Modo Patita:** campana (`Notificaciones.tsx`), panel Admin en `Perfil`, botón de patita único en la barra superior, tema `fetish` aislado.
- **Restricciones respetadas:** animaciones solo en CSS (sin `motion/react`), respeto de `prefers-reduced-motion`, sin `backdrop-blur-xl` dentro de listas con scroll, botones táctiles ≥ 44 px.

---

## Etapa 2 — Refactorización tras feedback y reglas de negocio

Ajustes que salieron de las revisiones del cliente (audio + encuesta de Google Forms) y se aplicaron en `0ece41c` / `b3c10d2`:

| Regla | Qué se hizo | Dónde vive |
|---|---|---|
| **Mayoría de edad +18 en Modo Patita** | La edad se calcula **siempre** desde `birthDate` (`calcularEdad`); `ControlAccesoLocal` la relee en modo Local y `activar_patita` la valida en Supabase. Menores de 13 no pueden registrarse. | `profiles/edad.ts`, `ControlAccesoLocal`, `validarUsuario` |
| **Restricciones por especie** | Exclusión de especies (REQ-10) como función pura de filtrado combinada con alcance Zona/Global (REQ-01); se aplica en el cliente (Supabase solo aísla el Modo Patita). | `discover/EstrategiasFiltrado.ts` |
| **Rol Therian vs. No-Therian (corrección de REQ-06)** | No se bloquea `Social` entero: el chat 1 a 1 queda libre para todos; solo se bloquean encuentros y salas entre therians, con aviso claro. | `ControlAccesoLocal` (modo Local), RLS/RPC (Supabase), `Social.tsx` |
| **Privacidad de `birth_date`** | La fecha nunca se publica: se muestra solo la edad calculada. En la base pasó a una tabla privada. | `perfiles_privados` + vista `v_perfiles` |
| **Filtro anti-insultos + cartel público** | Bloquea el mensaje ofensivo en chat y en comentarios de perdidos y asigna el cartel rojo `Therianfóbico`. Solo el Admin edita el diccionario y quita el cartel. | `ServicioModeracion`, `AdaptadorFiltroPersistente`, Observer |
| **Seguimiento en Perdidos** | Recompensa, estado (`Perdido`/`Avistado`/`Encontrado`), comentarios y botón `Contactar` que abre un 1 a 1. | `CreadorAlertaPerdido`, `TarjetaPerdido` |
| **Descubrir** | Se quitó el Super Like; quedaron `✕` y `✓` con animaciones al deslizar y al aceptar. | `Descubrir.tsx`, `TarjetaTherian` |
| **Salas y menú de cuenta** | Modal único `+ Crear sala / grupo`, cambio de contraseña y de cuenta, reportes que notifican al Admin, tiempo relativo (`<Tiempo />`). | `CrearSalaGrupo`, `ModalesCuenta`, `tiempo.ts` |
| **Imágenes** | `IMediaUploadAdapter` → `LocalCanvasMediaAdapter`: recorta y comprime en `<canvas>` (punto de enchufe para la API futura). | `domain/adapters/` |
| **Acceso social** | 4 botones (Google, X, Facebook, Bluesky) detrás de `OAuthProviderAdapter`, simulado en esta etapa. | `OAuthProviderAdapter`, `IconosSociales` |

---

## Etapa 3 — Acoplamiento del backend (Supabase) e integración de ramas

### 3.1 Cómo se desacopló la capa de datos mock
Principio rector: **ningún cambio de interfaz**. Se definieron contratos en `src/domain/supabase/contratos.ts` (`IServicioAuth`, `IServicioAlertas`, `IServicioEncuentros`, `IServicioChat`, `IServicioNotificaciones`, `IServicioSoporte`, `IServicioDescubrir`) y cada uno tiene **dos implementaciones**:

| Contrato | Local (`VITE_USE_SUPABASE=false`) | Supabase |
|---|---|---|
| Auth | — (`auth = null`) | `ServicioAuthSupabase` |
| Alertas | `ServicioAlertasLocal` | `ServicioAlertasSupabase` |
| Encuentros | `ServicioEncuentrosLocal` | `ServicioEncuentrosSupabase` |
| Chat y salas | `ServicioChatLocal` | `ServicioChatSupabase` |
| Notificaciones/soporte | `ServicioSoporteLocal` | `ServicioSoporteSupabase` |
| Descubrir | `ServicioDescubrirLocal` | `ServicioDescubrirSupabase` |
| Imágenes | `LocalCanvasMediaAdapter` | `SupabaseStorageMediaAdapter` |

El **Ensamblador** (`container.ts`) elige según `modoSupabase`. Con el flag apagado la app sigue funcionando 100 % local. Con el flag encendido **no hay fallback silencioso**: el error exacto de Supabase (`message`, `code`, `details`, `hint`) se escribe en consola y se muestra en pantalla.

### 3.2 Base de datos (7 migraciones en `supabase/migrations/`)

| Migración | Contenido |
|---|---|
| `…0001_esquema` | Tablas, enums, índices. Perfiles, therians, especies, salas, mensajes, encuentros, alertas, notificaciones, reportes, auditoría. |
| `…0002_funciones_triggers` | Reglas de negocio en la base: filtro anti-insultos (`_palabra_ofensiva`, `_moderar`), notificaciones por trigger, RPC con el mismo formato `Resultado<T>` (`{ok, valor}` / `{ok:false, motivo}`). |
| `…0003_rls_realtime` | **RLS** en todas las tablas, vistas (`v_perfiles`, `v_notificaciones`), publicación **Realtime**. Regla: el cliente lee tablas y escribe por RPC. |
| `…0004_hardening` | Auditoría de seguridad: catálogos como parte del esquema, funciones internas no ejecutables por el cliente, `birth_date` obligatoria con email, RPC `completar_fecha_nacimiento` para OAuth, RPC idempotentes y sin carreras de capacidad. |
| `…0005_descubrir_reiniciar` | RPC `reiniciar_descubrir()` («Limpiar filtros»). |
| `…0006_storage_media` | Bucket público `media` (2 MB, webp/jpeg) con políticas de escritura por carpeta `<user_id>/`. |
| `…0007_admin_borrar_sala` | RPC `admin_borrar_sala` y `admin_borrar_reporte` con `security definer`. |

Las reglas de negocio que antes vivían solo en el front (guardia local) **ahora no se pueden saltear**: Modo Patita ≥ 18, No-Therian sin encuentros, solo Admin edita el diccionario, un usuario no puede darse `rol = admin` ni quitarse `Therianfóbico` (permisos por columna).

### 3.3 Integración servicio por servicio (commits `3406756` → `e36ec3b`)
Orden aplicado, cada commit deja la app funcionando: **auth + alertas + encuentros → salas y chat → notificaciones, moderación y Modo Patita → Descubrir y perfil → fotos en Storage**. Realtime para chat, feed y campana.

### 3.4 Google OAuth (`ab40c7a`)
- `signInWithOAuth` con redirect a `window.location.origin`, así el mismo código sirve en local y en Netlify.
- Las cuentas OAuth llegan **sin fecha de nacimiento**: pantalla obligatoria `CompletarCuenta` («Falta un paso») que llama a `completar_fecha_nacimiento` (una sola vez). Hasta entonces se las trata como menores de 18.
- Solo Google es real; X, Facebook y Bluesky quedan deshabilitados en modo Supabase (`190a814`).

### 3.5 Problemas reales al unir las ramas y cómo se resolvieron
Se integraron `rama-de-prueba/supabase` (base de datos, merge `1d8a85a`) y `feat/transiciones-glassprismatic` (UI + Google, merge `8b2fbe5`) hacia `main`.

| Problema | Causa | Solución |
|---|---|---|
| **El chat 1 a 1 mostraba el nombre de quien mira** | `salas.nombre` guarda el rótulo desde el punto de vista de quien abrió la sala. | `ServicioChatSupabase` ahora resuelve al *otro integrante* vía `sala_miembros → profiles` (commit `8aa2949`). |
| **El Admin no podía borrar salas 1 a 1 de prueba** | La RLS de lectura solo muestra una sala a sus miembros: el `DELETE` del admin afectaba 0 filas y no daba error. | Migración 7: RPC `admin_borrar_sala` con `security definer` y chequeo `es_admin`; borra por `id` sin exponer mensajes. |
| **Smoke test con restos de datos y falsos avisos** | El borrado «exitoso» no verificaba filas; Realtime necesita tiempo de conexión. | El smoke verifica filas borradas, limpia por RPC, hace *calentamiento* de Realtime y detecta Storage de verdad (`e07f1d6`). |
| **Funciones/migraciones nuevas «no existen» para la app** | PostgREST cachea el esquema; una RPC nueva da `PGRST202` hasta recargar. | `preparar-cuentas-demo.mjs` detecta `PGRST202` y lista las migraciones pendientes; se armó `pendientes.sql` único (migraciones 4–7 + cuentas demo + seed) para pegar en el SQL Editor. Tras aplicar SQL hay que **recargar la caché del esquema** de PostgREST. |
| **Cuentas de prueba sin metadatos ni rol admin** | Los usuarios viven en `auth.users` y no se siembran con SQL común. | `supabase/cuentas_demo.sql` (idempotente) y `npm run demo:preparar` (completan datos con la propia sesión). |
| **Accesos rápidos rotos en móvil y Netlify** | Dependían de `db.users` (vacío en modo Supabase) y de `VITE_DEMO_PASSWORD`. | Tabla fija `DEMO_EMAILS`; sin clave de demo los chips cargan el correo en el formulario en vez de ocultarse (`190a814`). |
| **Exposición de la cuenta Admin en producción** | Todo `VITE_*` queda en el JavaScript público. | `VITE_DEMO_PASSWORD` **no** se define en Netlify; `.env.local` está ignorado por git (`*.local`, `.env.*`). |
| **Rutas SPA y caché en Netlify** | Recargas/enlaces directos devolvían 404; despliegues nuevos no se veían. | `netlify.toml`: redirección `/*` → `/index.html` (200), `index.html` sin caché, `/assets/*` inmutables, cabeceras de seguridad. El CSP se dejó afuera a propósito (fuentes, OSM y WebSocket de Supabase). |
| **Redirecciones de Google que «no entran»** | Si el origen no está en *Redirect URLs*, Supabase redirige al Site URL. | Documentado en `supabase/README.md` §6.2 (Netlify, `localhost:5173`, previews y red local). |

---

## Etapa 4 — Auditoría de servicios y banco de prompts reutilizables

### 4.1 Cómo se auditó de punta a punta

| Herramienta | Qué hace |
|---|---|
| `npm run smoke:supabase` (`scripts/smoke-supabase.mjs`) | Entra con las 4 cuentas de prueba y ejecuta las **mismas** consultas y RPC que la app, en 9 secciones: seguridad sin sesión, cuentas, lecturas con embeds, alertas/comentarios/Contactar, salas y encuentros (Proxy), moderación y administración, campana, Descubrir, perfil y Storage. Crea datos `[smoke]` y los borra al final. Código de salida 1 si hay fallas. **Resultado reportado: 71 checks, 0 fallas, 0 avisos** (la primera versión tenía 66; subió al agregar verificaciones de borrado y del otro integrante del 1 a 1). |
| `npm run demo:preparar` | Completa `es_therian`, fecha de nacimiento (una sola vez), un therian con especie y activo para las 4 cuentas. Informa qué migraciones faltan. Re-ejecutable. |
| `npm run demo:pendientes` | Regenera `supabase/pendientes.sql` (no editar a mano). |
| `npm run smoke:limpiar [-- --borrar]` | Lista y borra restos `[smoke]` recorriendo cada cuenta (por RLS cada una solo ve y borra lo suyo) y usando RPC de admin. Sin `--borrar` solo lista. |
| Verificación local previa | Las migraciones 1–4 y el seed se probaron en Postgres 17 en WASM (PGlite) con 46 verificaciones: idempotencia, RLS, permisos por columna, filtro anti-insultos, Modo Patita y RPC con roles `anon`/`authenticated`/admin. |
| Cierre de calidad | `npx tsc --noEmit` y `npm run build` en 0 errores (regla de `CLAUDE.md`) + `npm run lint` (oxlint) + revisión manual en navegador (web, celular y PWA). |

**Pendientes de producto que la auditoría dejó documentados** (no tocados): edad exacta visible para menores, `hacer_match` sin consentimiento de la otra parte, términos ambiguos en el diccionario inicial (`basura`, `forro`…), falta de límite de frecuencia en RPC y `es_therian` editable por el propio usuario.

### 4.2 Catálogo de prompts reutilizables
Marcadores entre `‹ ›` para reemplazar.

#### a) Diseñar y refaccionar vistas UI tras feedback

**Prompt A1 — Refactor de una pantalla según devolución del cliente**
```text
Leé CLAUDE.md y docs/devolucion-cliente-v1.md. La pantalla ‹NOMBRE› (src/screens/‹Archivo›.tsx) debe cambiar así:
‹lista de cambios, uno por línea›.
Restricciones: solo tokens de src/index.css (sin hex crudos), lucide-react para íconos, animaciones solo en CSS
respetando prefers-reduced-motion, botones táctiles ≥ 44 px, misma interfaz en web y celular.
Contemplá los 4 estados: ideal, vacío (con acción de recuperación), restringido/bloqueado y error.
No agregues librerías. Al terminar corré `npx tsc --noEmit` y `npm run build` y mostrame el resultado.
```

**Prompt A2 — Tomar solo lo útil de una captura de referencia**
```text
Abrí docs/referencia-visual/‹captura›. TOMÁ: ‹qué copiar›. IGNORÁ: ‹qué descartar›.
Aplicalo en ‹componente› reutilizando ‹componente existente› (no dupliques). Mostrame antes/después en una línea por cambio.
```

**Prompt A3 — Transición o pantalla de carga (Glassprismatic)**
```text
Creá ‹AppSplashScreen / WebLoginTransition› en CSS puro. Condición: ‹solo App (< md o standalone) / solo web md+›.
Duración ‹ms›, se muestra ‹una vez por sesión / solo al pasar de no autenticado a autenticado›.
Debe respetar prefers-reduced-motion y no bloquear la interacción al terminar. Sin librerías de animación.
```

#### b) Acoplar servicios reales de Supabase sin romper la interfaz

**Prompt B1 — Conectar un servicio detrás del contrato existente**
```text
Conectá ‹dominio: alertas / chat / descubrir…› a Supabase sin tocar la UI.
1) Definí o reutilizá la interfaz en src/domain/supabase/contratos.ts.
2) Implementá ‹ServicioXSupabase› (lectura por tabla/vista bajo RLS, escritura por RPC, tiempo real con Realtime).
3) Mantené ‹ServicioXLocal› para VITE_USE_SUPABASE=false.
4) Elegí cuál usar en container.ts (Ensamblador).
Sin fallback silencioso: errores con message/code/details/hint a consola y en pantalla. Un commit por servicio y la app
tiene que seguir funcionando en ambos modos.
```

**Prompt B2 — Migración nueva, segura y re-ejecutable**
```text
Escribí supabase/migrations/‹timestamp›_‹nombre›.sql: ‹qué debe hacer›. Debe ser idempotente (create or replace, drop policy if exists,
on conflict), no editar migraciones anteriores, funciones security definer con `set search_path = ''`, `revoke all … from public, anon`
y `grant execute … to authenticated`. Devolvé el formato {ok, valor} / {ok:false, motivo}. Después regenerá pendientes.sql con
`npm run demo:pendientes` y listá qué tengo que pegar en el SQL Editor.
```

**Prompt B3 — Google OAuth con completado de datos**
```text
Activá signInWithOAuth({provider:'google'}) con redirect a window.location.origin solo en modo Supabase (en local sigue simulado).
Las cuentas OAuth no traen fecha de nacimiento: mostrá una pantalla obligatoria que la pida y llamá a completar_fecha_nacimiento
(una sola vez). Mientras tanto tratala como menor de 18. Documentá en supabase/README.md los pasos de Google Cloud y las Redirect URLs.
```

#### c) Scripts de auditoría, smoke tests de seguridad RLS y limpieza

**Prompt C1 — Smoke test de punta a punta**
```text
Escribí scripts/smoke-supabase.mjs: lee .env.local, entra con las cuentas ‹lista› y ejecuta las MISMAS consultas y RPC que la app.
Secciones: seguridad sin sesión, ‹dominios›, reglas de seguridad (No-Therian, menores de 18, solo Admin, RLS, carpeta propia en Storage).
Para cada regla negativa usá `debeFallar` (debe rechazarse); si un paso previo falla, marcá los dependientes como omitidos, no como fallas.
Datos creados con prefijo «[smoke]» y limpieza al final verificando filas borradas. Exit 1 si hay fallas; los avisos no fallan.
Nunca imprimas claves.
```

**Prompt C2 — Auditoría de RLS y permisos**
```text
Auditá supabase/migrations/ como atacante con rol authenticated y anon: ¿puede leer perfiles_privados ajenos?, ¿darse rol admin?,
¿ejecutar funciones internas (_moderar, _notificar)?, ¿insertar mensajes sin pasar por enviar_mensaje?, ¿leer Modo Patita siendo menor?
Para cada hallazgo: archivo y línea, prueba reproducible y migración correctiva aditiva. No edites migraciones anteriores.
```

**Prompt C3 — Limpieza de datos de prueba**
```text
Escribí scripts/limpiar-smoke.mjs: por defecto solo LISTA los restos «[smoke]» (salas 1 a 1, reportes, alertas, encuentros);
con --borrar los elimina. Recordá que la RLS hace que cada cuenta solo vea lo suyo: recorré todas las cuentas y usá RPC de admin
(security definer) para lo que el admin no ve. Verificá cuántas filas se borraron.
```

#### d) Seguridad de secretos y merges limpios hacia `main`

**Prompt D1 — Auditoría de `.env.local` y secretos**
```text
Auditá secretos: ¿.env.local está ignorado por git (git check-ignore) y ausente de `git ls-files` e historial?
¿Hay service_role o VITE_DEMO_PASSWORD en el código o en netlify.toml? Recordá que todo VITE_* queda en el bundle público.
Verificá que .env.example solo tenga placeholders. Informá hallazgos sin imprimir ningún valor secreto.
```

**Prompt D2 — Merge limpio entre ramas**
```text
Integrá ‹rama-origen› en main sin perder historial. Antes: `git status` limpio, `git log main..‹rama›` y `git diff --stat` para ver el alcance.
Mergeá con commit de merge descriptivo, resolvé conflictos conservando AMBOS lados (UI de ‹rama A› + datos de ‹rama B›), y después
corré `npx tsc --noEmit`, `npm run build`, `npm run lint` y `npm run smoke:supabase`. No hagas push ni force sin confirmarlo.
```

**Prompt D3 — Preparar despliegue en Netlify**
```text
Creá netlify.toml: build `npm run build`, publish `dist`, Node 22, redirección SPA /* → /index.html (200), cabeceras de seguridad
(sin CSP si la app usa fuentes de Google, OSM y WebSocket de Supabase), assets con hash inmutables e index.html no-cache.
Listá las variables a cargar en Netlify y cuáles NO cargar (VITE_DEMO_PASSWORD, service_role).
```

### 4.3 Lecciones de ingeniería de prompts
1. **Anclar al contrato, no a la implementación:** pedir «detrás de `contratos.ts`» evitó tocar la UI en los 8 commits de integración.
2. **Reglas negativas explícitas:** la lista negra de `CLAUDE.md` (sin Super Like, sin sonidos, sin librerías nuevas) evitó rehacer trabajo.
3. **Un commit por capa, siempre verde:** la app corre en modo local y en modo Supabase después de cada paso.
4. **Pedir la regla negativa también en los tests:** `debeFallar` demuestra que la seguridad *rechaza*, no solo que lo permitido anda.
5. **Idempotencia por defecto:** migraciones y scripts re-ejecutables permitieron pegar `pendientes.sql` sin miedo.
6. **Cierre medible:** cada prompt termina con `tsc` + `build` (+ `smoke`) y exige mostrar el resultado.
