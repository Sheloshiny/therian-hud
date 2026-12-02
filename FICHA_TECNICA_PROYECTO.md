# Ficha técnica — Therian Hub Lite

> Ficha técnica 2 de 2: inventario completo del proyecto en la raíz de `therianhub-lite`. La historia y los prompts están en `BITACORA_EVOLUCION.md`.
> Estado: rama `main`, 26 commits, última entrega de código `9f6d0f9` (01/12/2026: 6 patrones activos); documentación al día con el commit de sincronización documental posterior a `30e1bef` (README, diagramas y logo).

---

## 1. Resumen

**Therian Hub** es una red social para la comunidad therian. `therianhub-lite` es la **versión 2, más ligera**, pensada para mostrar al cliente: una única base de código y un único link para escritorio (web) y celular (app/PWA), con **paridad total** de paleta, interfaz, secciones y funciones.

| | |
|---|---|
| Modos de ejecución | **Local** (`localStorage`, sin backend) o **Supabase** (PostgreSQL + Auth + Realtime + Storage), según `VITE_USE_SUPABASE` |
| Despliegue | Netlify (SPA) |
| Idioma de la UI | Español rioplatense |
| Código fuente | ≈ 6.000 líneas TS/TSX en `src/` + ≈ 3.200 líneas de SQL y scripts |

## 2. Stack

| Capa | Tecnología |
|---|---|
| UI | React 19, TypeScript 7 (`strict`, `noUnusedLocals`, `erasableSyntaxOnly`), Tailwind CSS v4 (`@theme inline`) |
| Build | Vite 8 (`@vitejs/plugin-react`, `@tailwindcss/vite`), servidor en `host: true`, puerto 5173 (accesible desde el celular por red local) |
| Íconos | `lucide-react` (sin emojis; logos sociales como SVG inline) |
| Backend | `@supabase/supabase-js` 2.x: PostgreSQL 15+, RLS, Realtime, Storage, Auth (email + Google) |
| Lint | `oxlint` |
| Mapas | OpenStreetMap vía `AdaptadorMapaOSM` (sin API key) |
| Animación | CSS puro (sin `motion/react`), respeta `prefers-reduced-motion` |

Dependencias de producción: solo 6 (`@supabase/supabase-js`, `@tailwindcss/vite`, `lucide-react`, `react`, `react-dom`, `tailwindcss`).

## 3. Estructura de la raíz

```
therianhub-lite/
├── BITACORA_EVOLUCION.md      ← ficha 1: historia, problemas y banco de prompts
├── FICHA_TECNICA_PROYECTO.md  ← esta ficha
├── CLAUDE.md                  ← directivas vigentes (visual, navegación, patrones, lista negra)
├── README.md                  ← arranque rápido
├── package.json / package-lock.json
├── index.html · vite.config.ts · tsconfig*.json · .oxlintrc.json
├── netlify.toml               ← build, SPA, cabeceras, caché
├── .env.example               ← plantilla de variables (.env.local está ignorado por git)
├── public/                    ← favicon.svg
├── docs/
│   ├── arquitectura-patrones.md   ← 6 patrones activos + UML
│   ├── devolucion-cliente-v1.md   ← devolución y decisiones del cliente
│   ├── preguntas-cliente.md       ← encuesta cerrada
│   ├── referencia-visual/         ← 10 capturas de referencia
│   └── _referencias/              ← Figma e inicio (no se compilan)
├── scripts/                   ← smoke test, preparación de demo, limpieza
├── supabase/                  ← migraciones, seed, cuentas demo, pendientes, README
└── src/                       ← aplicación
```

## 4. Funcionalidad

### 4.1 Acceso (`AuthScreen`)
- **Web (md+):** barra fija con `BrandLogo`, enlaces `Pilares` y `Preguntas`, toggle Claro/Oscuro, `Iniciar sesión` y `Sumate a la manada`; portada Hero, tarjeta `#acceso`, `#pilares` y `#preguntas`.
- **Celular y PWA:** login compacto directo, sin portada.
- **Inicio de sesión / Registro:** selector píldora, etiqueta flotante, `Recordarme`, estados Error y Success, halo ambiental reactivo.
- **Registro en 2 pasos:** alias, email, clave, **fecha de nacimiento** (mínimo 13 años), «¿Sos therian?», términos; luego especies, vestuario, gustos, alcance y exclusiones.
- **Social:** Google real en modo Supabase (con pantalla `CompletarCuenta` para la fecha de nacimiento); X, Facebook y Bluesky solo simulados en modo local.
- **Accesos rápidos de prueba:** `Therian (+18)`, `No-Therian (+18)`, `Therian menor de 18`, `Administrador`.
- **Transiciones Glassprismatic:** `AppSplashScreen` (solo app/PWA) y `WebLoginTransition` (solo escritorio).

### 4.2 Las 4 secciones

| Sección | Contenido |
|---|---|
| **Inicio** | Feed de **encuentros nuevos** y **alertas de perdidos**, con filtro `Todos / Encuentros / Perdidos`. Perdidos con recompensa, estado (`Perdido`/`Avistado`/`Encontrado`), comentarios y `Contactar` (abre chat 1 a 1). Un No-Therian no ve encuentros; sin Modo Patita no se ve contenido privado. |
| **Descubrir** | Tarjetas tipo Tinder con deslizamiento y animación de match; botones `✕` y `✓` (sin Super Like). Filtros por alcance Zona/Global, exclusión de especies y aislamiento de Modo Patita. «Limpiar filtros» reinicia el mazo. |
| **Social** | Chat 1 a 1 (libre para todos) y salas grupales; encuentros virtuales (`Ladridos`, `Caminatas`, `Dormir`, `Comer`); encuentros presenciales con mapa OSM y RSVP (`Asistiré`/`Tal vez`/`No puedo`). Modal único `+ Crear sala / grupo`. |
| **Perfil** | Cabecera editable (banner, foto circular, badges de especie, `@handle · pronombre · edad`), editor `Mi Tarjeta Descubrir` con vista previa en vivo, varios therians por cuenta, grilla 2×2 de información visible, preferencias y exclusiones, alcance, panel Admin. |

### 4.3 Transversales
- **Campana de notificaciones** con contador de no leídas (sin sonidos): `Nuevo encuentro disponible`, matches, mensajes, comentarios, contacto, RSVP y moderación.
- **Moderación:** filtro anti-insultos en chat y comentarios; cartel público `Therianfóbico`; diccionario persistente editable solo por Admin.
- **Modo Patita +18:** un único botón en la barra superior; bloqueado para menores; aísla tarjetas, feed y encuentros privados. Tema `fetish` propio.
- **Temas:** Claro, Oscuro y Patita (`data-theme`), con un único toggle de cada uno.
- **Menú de cuenta:** `Mi perfil`, cambio de contraseña, cambio de cuenta, reportar un problema, `Panel Admin`, cerrar sesión.
- **Fotos:** `<input type="file">` → recorte y compresión en `<canvas>` → almacenamiento local o bucket `media` de Supabase.
- **Tiempo relativo** (`recién`, `hace 12 min`, `ayer`) con refresco por minuto.

## 5. Arquitectura del código (`src/`)

```
src/
├── main.tsx · App.tsx           ← Shell: 4 pestañas, header, dock móvil, transiciones
├── StoreProvider.tsx · store.ts ← estado global asíncrono (errores exactos de Supabase visibles en UI)
├── data.ts                      ← 14 perfiles mock aprobados + datos de ejemplo
├── supabaseClient.ts            ← cliente y flag modoSupabase (informa el modo en consola)
├── ui.tsx · tiempo.ts · patita.ts · index.css (tokens y temas)
├── screens/    AuthScreen · Inicio · Descubrir · Social · Perfil
├── components/ BrandLogo · Cabecera · Notificaciones · CampoFlotante · BotonCTA · SubidaImagen
│               CrearAlerta · CrearSalaGrupo · ModalesCuenta · CompletarCuenta · MapaOSM
│               TarjetaTherian · TarjetaPerdido · TarjetaVirtual · TarjetaPresencial · Tiempo
│               AppSplashScreen · WebLoginTransition · IconosSociales
└── domain/
    ├── container.ts             ← Ensamblador (DI): elige implementación local o Supabase
    ├── tipos.ts
    ├── adapters/     AdaptadorFiltroPersistente · AdaptadorMapaOSM · IMediaUploadAdapter · MediaUploadLogDecorator (Decorator)
    │                 LocalCanvasMediaAdapter · SupabaseStorageMediaAdapter · OAuthProviderAdapter
    ├── discover/     EstrategiasFiltrado (funciones puras de filtrado)
    ├── events/       MotorEventosComunidad (Observer) · visibilidad
    ├── persistence/  LocalStorageGateway (Singleton) · RepositorioDB
    ├── profiles/     PerfilTherianBuilder (helper + validarUsuario) · edad · credenciales · nombres
    ├── publications/ CreadorPublicacion (Factory Method)
    ├── security/     ControlAccesoLocal (guardia del modo demo)
    ├── services/     Servicios locales (Alertas, Chat, Descubrir, Encuentros, Soporte) + Comunidad, Moderación, Publicaciones
    └── supabase/     Servicios remotos (Auth, Alertas, Chat, Descubrir, Encuentros, Soporte) · contratos · errores
```

**Los 6 patrones de diseño activos** (5 de la cátedra + Adapter) (detalle y UML en `docs/arquitectura-patrones.md`):

| Patrón | Implementación |
|---|---|
| Singleton | `LocalStorageGateway` |
| Factory Method | `CreadorPublicacion` → `CreadorEncuentro`, `CreadorAlertaPerdido`, `CreadorSala` |
| Observer | `MotorEventosComunidad` → `SuscriptorNotificaciones`, `SuscriptorBadgeTherianfobico`, `SuscriptorAuditoriaAdmin` |
| Dependency Injection | `container.ts` (`EnsambladorApp`) |
| Decorator | `MediaUploadLogDecorator` envuelve a `LocalCanvasMediaAdapter` y `SupabaseStorageMediaAdapter` (`IMediaUploadAdapter`) |
| Adapter | `Servicio*Supabase`, `AdaptadorFiltroPersistente`, `AdaptadorMapaOSM`, `LocalCanvasMediaAdapter`, `SupabaseStorageMediaAdapter`, `OAuthProviderAdapter` |

*Proxy, Strategy y Builder se retiraron como patrones: la seguridad (RLS/RPC), el aislamiento de lo privado y la validación (CHECK, `edad_de()`, `activar_patita`) los ejerce PostgreSQL. En el cliente quedan `ControlAccesoLocal` (guardia del modo demo/offline), funciones puras de filtrado de preferencias y `validarUsuario`.*

**Patrón de doble implementación:** cada servicio tiene un contrato (`domain/supabase/contratos.ts`), una versión local y una de Supabase; `container.ts` decide según `VITE_USE_SUPABASE`.

## 6. Backend (`supabase/`)

**Esquema (29 tablas):** `especies`, `ciudades`, `actividades`, `profiles`, `perfiles_privados`, `perfil_especies`, `therians`, `therian_especies`, `perfiles_descubrir`, `perfil_descubrir_especies`, `descubrir_acciones`, `virtuales` (+ `virtual_actividades`, `virtual_miembros`, `virtual_especies`), `presenciales` (+ `presencial_especies`, `presencial_rsvp`), `alertas_perdidos`, `alerta_comentarios`, `salas` (+ `sala_miembros`, `sala_especies`), `mensajes`, `notificaciones`, `notificaciones_leidas`, `palabras_prohibidas`, `auditoria`, `reportes`. Vistas: `v_perfiles` (edad calculada), `v_notificaciones`.

**RPC expuestas al cliente (`authenticated`):** `publicar_alerta`, `cambiar_estado_alerta`, `comentar_alerta`, `contactar_alerta`, `crear_encuentro_virtual`, `crear_encuentro_presencial`, `alternar_virtual`, `responder_rsvp`, `crear_sala`, `alternar_sala`, `enviar_mensaje`, `hacer_match`, `descartar_perfil`, `reiniciar_descubrir`, `activar_patita`, `completar_fecha_nacimiento`, `actualizar_diccionario`, `quitar_etiqueta_therianfobico`, `reportar_problema`, `marcar_notificaciones_leidas`, `admin_borrar_sala`, `admin_borrar_reporte`. Las funciones internas (`_moderar`, `_notificar`, `_ok`, `_fallo`, triggers `trg_notif_*`) **no** son ejecutables por el cliente.

**Seguridad:** RLS en todas las tablas; el cliente lee tablas/vistas y **escribe por RPC**; `birth_date` y Modo Patita en tabla privada; permisos por columna (no se puede asignar `rol` ni quitar `Therianfóbico`); Storage restringido a la carpeta `<user_id>/` (bucket `media`, 2 MB, webp/jpeg); Realtime respeta RLS.

**Archivos:**

| Archivo | Uso |
|---|---|
| `migrations/…0001` a `…0007` | Esquema, lógica, RLS/Realtime, hardening, reinicio de Descubrir, Storage, borrado admin |
| `seed.sql` | Catálogos, 14 perfiles mock y contenido de ejemplo |
| `cuentas_demo.sql` | Deja las 4 cuentas de prueba como las espera la app (rol admin, fechas, therians) |
| `pendientes.sql` | Generado: migraciones 4–7 + cuentas demo + seed en un solo archivo para el SQL Editor |
| `limpiar_smoke.sql` | Limpieza manual de restos de pruebas |
| `README.md` | Guía: subida, modelo de datos, reglas, tiempo real, cuentas, Google/Netlify, limitaciones |

## 7. Scripts y comandos

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias |
| `npm run dev` | Servidor de desarrollo en `http://localhost:5173` (también por red local) |
| `npm run build` | `tsc -b && vite build` → `dist/` |
| `npm run preview` | Sirve el build |
| `npm run lint` | `oxlint` |
| `npm run smoke:supabase` | Prueba de punta a punta contra Supabase (71 checks, 0 fallas, 0 avisos en la última corrida reportada) |
| `npm run demo:preparar` | Completa los datos de las 4 cuentas demo e informa migraciones pendientes |
| `npm run demo:pendientes` | Regenera `supabase/pendientes.sql` |
| `npm run smoke:limpiar [-- --borrar]` | Lista o borra restos `[smoke]` |

## 8. Configuración y despliegue

**Variables de entorno** (`.env.example` → `.env.local`):

| Variable | Dónde | Notas |
|---|---|---|
| `VITE_USE_SUPABASE` | local y Netlify | `false`/vacío = modo local; `true` = Supabase sin fallback silencioso |
| `VITE_SUPABASE_URL` | local y Netlify | URL del proyecto |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | local y Netlify | Clave pública; la seguridad la dan RLS y RPC |
| `VITE_DEMO_PASSWORD` | **solo local** | Clave de las cuentas de prueba. **No cargar en Netlify**: todo `VITE_*` queda en el JavaScript público |

**Netlify** (`netlify.toml`): build `npm run build`, publish `dist`, Node 22, redirección SPA `/*` → `/index.html` (200), cabeceras `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `/assets/*` inmutables y `index.html` sin caché. Sin CSP a propósito.

**Google OAuth:** ID de cliente en Google Cloud (redirect = `https://<project-ref>.supabase.co/auth/v1/callback`), proveedor activado en Supabase y *Redirect URLs* para Netlify, `localhost:5173` y red local (guía en `supabase/README.md` §6).

**Cuentas de prueba:** `luna@` (therian +18), `mateo@` (No-Therian +18), `tomi@` (therian menor de 18), `admin@` (Administrador), todas `@therianhub.app`.

## 9. Calidad y verificación
- Regla de cierre: `npx tsc --noEmit` y `npm run build` con 0 errores.
- Smoke test automatizado con casos positivos y **negativos** (la seguridad debe rechazar).
- Migraciones idempotentes, probadas en PGlite (Postgres 17 en WASM, 46 verificaciones) y contra Supabase real.
- Repositorio limpio: `.env.local` ignorado y fuera del índice de git.

## 10. Restricciones de producto (lista negra vigente)
Sin feed genérico tipo Instagram, sin pestaña `Buscar`, sin Super Like, sin sonidos, sin buscador de chats por locación, sin páginas `/about` ni `/gallery`, sin onboarding de 9 pasos, sin otros logins sociales además de Google, X, Facebook y Bluesky, sin librerías nuevas ni `motion/react`, sin neobrutalismo y sin duplicar los botones de Patita y Modo Oscuro.

## 11. Pendientes y decisiones abiertas
1. **Menores:** `v_perfiles` publica la edad exacta de todos; conviene mostrar un rango a menores de 18.
2. **Consentimiento:** `hacer_match` abre 1 a 1 con usuarios reales sin aceptación de la otra parte.
3. **Diccionario:** términos ambiguos (`basura`, `forro`, `inutil`, `enfermo mental`) pueden dar falsos positivos con cartel público.
4. **Límites de frecuencia** en RPC (mensajes, reportes, comentarios, contacto) antes de abrir al público.
5. **`es_therian`** es editable por el propio usuario.
6. **Login social:** X, Facebook y Bluesky sin configurar en Supabase (Bluesky puede requerir un flujo propio).
7. **Respuestas automáticas** del chat con los 14 perfiles mock: solo existen en modo local.
8. **Retención de notificaciones** sin límite en la base (propuesta con `pg_cron` a 60 días) y escala de Realtime para grupos grandes.
9. **Eventos `DELETE` de Realtime** no se filtran por RLS: el front debe reconciliar por `id`.

## 12. Próximos objetivos de evolución (v5)

Objetivos acordados para la siguiente versión. Todavía **no están implementados**.

| # | Objetivo | Situación actual | Alcance previsto |
|---|---|---|---|
| 1 | **Chat en vivo entre cuentas reales desde Descubrir** | Descubrir solo muestra los 14 perfiles mock (`perfiles_descubrir.usuario_id = NULL`); un match abre una sala con un bot. Hoy el chat real entre dos cuentas solo se logra con `Contactar` en una alerta de perdidos o con salas grupales (therians). | Crear una fila de `perfiles_descubrir` por usuario real (con su `usuario_id`) mediante trigger o RPC, y mostrar esas tarjetas en el mazo. `hacer_match` ya suma a ambas personas a la sala 1 a 1. Requiere migración nueva y ajuste del mazo. |
| 2 | **Navegación con gestos y botones atrás/adelante** | La navegación es solo estado de React (`tab`, `sala`, `chatAbierto` en `App.tsx`); la URL no cambia. Atrás/adelante o el gesto en móvil/PWA salen de la app o no hacen nada, y recargar vuelve siempre a `Inicio`. | Sincronizar `tab`, `sala` y `chatAbierto` con la **History API nativa** (`pushState` / `popstate` por hash, p. ej. `#/social/<sala>`), sin agregar dependencias externas. Atrás desde un chat vuelve a la lista, recargar conserva la vista, y sin sesión la URL queda en la raíz (`replaceState` al cerrar sesión). La redirección SPA de `netlify.toml` ya lo soporta. |
