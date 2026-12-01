# CLAUDE.md — Directivas Vigentes de Therian Hub (Base Única Web + App)

## 1. Objetivo y Base Única
**Therian Hub** funciona sobre una **única base de código (`therianhub-lite`)** y un **único link** para escritorio (web) y celular (app/PWA), usando Vite + React + TypeScript estricto + Tailwind CSS v4.
- **Paridad total Web = App:** misma paleta, misma interfaz, mismas **4 secciones de navegación** y mismas funcionalidades en ambos dispositivos.
- **Datos base:** conservar los **14 perfiles mock** aprobados en `src/data.ts` (nombres, especies, ciudades e historias), persistiendo cambios del usuario en `localStorage` mediante `LocalStorageGateway`.

---

## 2. Sistema Visual y Uso de Capturas (`docs/referencia-visual/`)

### Reglas de Tema (Obligatorias)
- **Fuente única de tokens:** `src/index.css` (Tailwind v4 con `@theme inline`). NO usar hex crudos fuera de tokens. Se puede enriquecer `src/index.css` (ambientes radiales, `.surface-glass`, `.surface-card`) sin renombrar tokens existentes.
- **PROHIBIDO el neobrutalismo:** eliminar por completo `#ffe600`, `#da1e7c`, bordes negros sólidos de `2px`, sombras duras y `Space Grotesk`.
- **PROHIBIDO `MASTER.md` viejo:** no usar rojo `#EF4444` como primario, gradientes arcoíris ni `Fredoka One`.
- **3 temas independientes** controlados por `document.documentElement.dataset.theme`:
  1. **Estándar Claro (`:root`):** aguamarina/menta limpio + superficies blancas.
  2. **Estándar Oscuro (`[data-theme="dark"]`):** slate oscuro + acentos aguamarina vivos (disponible para todas las edades con toggle Claro/Oscuro).
  3. **Modo Patita +18 (`[data-theme="fetish"]`):** obsidiana violácea profunda + acentos lavanda/carmesí (solo mayores de 18, contenido completamente aislado).
- **Íconos y Avatares:** `lucide-react` para la UI (cero emojis nativos) y avatares locales en SVG/CSS. Excepción: los 4 logos de acceso social (Google, X, Facebook, Bluesky) son SVG inline oficiales. Las fotos las sube el usuario (ver `IMediaUploadAdapter`); PROHIBIDO `pravatar.cc` o URLs externas de stock.
- **Tipografía de marca:** `Plus Jakarta Sans` (600–800, cargada en `index.html`) vía `--font-brand`, solo para el logotipo y títulos de portada. La UI sigue con `--font-ui`.
- **Logotipo único `<BrandLogo />`** (`src/components/BrandLogo.tsx`): badge circular cristalino con patita + `Therian` (acento del tema) + `Hub` (tinta principal). Se usa igual en barra web, `AuthScreen` y cabecera móvil.
- **Sin librerías nuevas de animación** (`motion/react` NO): estados y transiciones en CSS puro (150–220 ms) respetando `prefers-reduced-motion`. Sin barras `PREVIEW` ni partículas pesadas.
- **Fluidez móvil:** sin `backdrop-blur-xl` ni blobs animados pesados dentro de listas con scroll. Usar `.surface-card`, `min-h-[100dvh]` y botones táctiles ≥ 44 px.

### Qué tomar y qué IGNORAR de cada captura en `docs/referencia-visual/`
1. **`feed_oscuro.png`:** TOMAR la estética de tarjetas oscuras, espaciados y caja de comentarios en línea para aplicarlo al nuevo `Inicio` (encuentros + alertas de perdidos). IGNORAR posts genéricos tipo Instagram y fotos stock.
2. **`chat_referencia.png`:** TOMAR el layout en 2 columnas (`Directos` / `Salas`) y la paleta aguamarina clara para integrarlo dentro de `Social`. IGNORAR fotos stock y la pestaña `Buscar` de la barra superior.
3. **`descubrir.png`:** TOMAR la tarjeta degradada, las **animaciones al deslizar y al aceptar**, y el menú desplegable oscuro superior derecho. **ELIMINAR la estrella de Super Like**: dejar solo **`✕`** y **`✓`**.
4. **`perfil_editable.jpg` + `editor_tarjeta.png`:** TOMAR la cabecera de **`Perfil`** (banner degradado con portada editable, foto circular editable, nombre, badges de especie, `@handle · pronombre · edad`, descripción y botones `Mi Tarjeta Descubrir` + `Editar perfil`) y el editor con **vista previa en vivo**, adaptado a **varios therians por cuenta** (REQ-08). IGNORAR la pestaña `Buscar`, `Muro`, `Galería`, contadores (`Publicaciones/Seguidores/Siguiendo`) y círculos de destacados.
5. **`login.jpg` + `inicio_sesion.png`:** TOMAR el diseño limpio del formulario de **Iniciar sesión / Sumarse a la manada** y la portada Hero (píldora, titular con acento degradado, 2 botones, 3 mini-tarjetas). En el header web dejar **ÚNICAMENTE** los enlaces **`Pilares`** y **`Preguntas`** (eliminar `Características`, `Comunidad`). Los botones de acceso social son solo los 4 aprobados (Google, X, Facebook, Bluesky). En celular/PWA mostrar solo el login compacto directo, sin portada ni barra de marketing.
6. **`inputs_modo_patitas.png`:** TOMAR contraste de inputs, chips, tarjetas de `Sobre mí` / `Información visible` (grilla 2×2) y botón patita con glow suave en Modo Patita +18.
7. **`recopilacion_dato_usuario.png`:** TOMAR estética de chips y tarjeta limpia, compactado a **2 pasos** al registrarse (NO "Paso 1 de 9"), sin navbar de marketing y corrigiendo el contraste del título (usar siempre `text-ink`).

---

## 3. Navegación y Secciones (4 Secciones Idénticas en Web y App)

### Pantalla de Inicio (Sin sesión — `AuthScreen`)
- **Web (`md+` fuera de `standalone`):** barra fija `h-16` cristalina (`<BrandLogo />` que vuelve arriba, **solo `Pilares` y `Preguntas`** que bajan con scroll suave a `#pilares` / `#preguntas` —PROHIBIDO abrir modales ahí—, el **único** toggle Claro/Oscuro, `Iniciar sesión` y píldora `Sumate a la manada`, que bajan a `#acceso` en la pestaña correspondiente). Nada se corta entre 768 y 1920 px. Después: portada Hero (`Tu fursona brilla en tu manada.`), tarjeta `#acceso`, sección `#pilares` (3 tarjetas) y `#preguntas` (acordeón integrado).
- **Celular (`< md`) y PWA `standalone`:** se ocultan barra, Hero, `#pilares` y `#preguntas`; se entra directo a la tarjeta compacta `.surface-glass` en `min-h-[100dvh]`. Sin preferencia guardada, el tema arranca en **Claro**.
- **Tarjeta `#acceso`:** selector píldora `Iniciar sesión` / `Registro`, inputs con **etiqueta flotante**, ojo en las claves, `Recordarme` funcional, CTA con shimmer, ripple y estado `Conectando...`. **Halo ambiental reactivo** (default/focus aguamarina, error coral, success esmeralda) y estados Error (borde rojo, pulso, `shake`, mensaje) y Success (borde verde + tilde que se dibuja), todo en CSS puro.
- **Registro en 2 pasos:** 1) alias, email, clave, confirmar clave, **fecha de nacimiento** (`calcularEdad(birthDate)`, mínimo 13 años), "¿Sos therian?" Sí/No, `Términos y Condiciones` obligatorio y novedades opcional; 2) especies, vestuario, gustos, alcance y exclusiones, con CTA `Únete a la Manada`. La edad **se calcula siempre desde `birthDate`**; `ControlAccesoLocal` (modo Local) y `activar_patita` (Supabase) la releen para habilitar o bloquear el Modo Patita +18.
- **Acceso social (ambas pestañas):** 4 botones con logos SVG (**Google, X, Facebook, Bluesky**) detrás de `OAuthProviderAdapter` (`src/domain/adapters/`). Hoy es un flujo simulado que indica el proveedor y entra con la cuenta demo; para el backend real se reemplaza `autenticar`.
- **Accesos rápidos de prueba (4 chips discretos):** `Therian (+18)`, `No-Therian (+18)`, `Therian menor de 18` y `Administrador`.

### Las 4 Secciones Principales (Una vez dentro de la app)
En **Web (`md+`)**: barra superior/navegación limpia con las 4 secciones + controles a la derecha (**Campana de Notificaciones con contador**, **un único** botón de Modo Oscuro, **un único** botón de Patita y menú de cuenta).  
En **Celular (`< md`)**: header compacto (`<BrandLogo />` + Campana + Modo Oscuro + Patita + menú `⋮`) + **dock flotante inferior `.gdock` con las 4 secciones** (ocultándose automáticamente al entrar a una conversación activa de chat).
- **Un solo botón de Patita y un solo botón de Modo Oscuro en toda la app:** viven en la barra superior. PROHIBIDO duplicarlos en `Perfil` o en el menú de cuenta.
- **Menú de cuenta:** `Mi perfil`, `Cambio de contraseña` (clave actual, nueva y confirmación), `Cambio de cuenta` (alterna entre cuentas registradas/demo sin perder datos), `Reportar un problema` (categoría + detalle, persistente, notifica al Administrador), `Panel Admin` (solo `ADMIN`) y `Cerrar sesión`.
- **Tiempo relativo:** publicaciones, salas, alertas y comentarios guardan `createdAt` (ISO) y muestran `recién` / `hace 12 min` / `hace 3 h` / `ayer` con `formatRelativeTime` + `<Tiempo />` (refresco cada minuto).

1. **`Inicio` (Feed de Encuentros y Perdidos):**
   - Reemplaza al feed genérico anterior. Muestra **únicamente**: (a) **encuentros nuevos** (virtuales y presenciales) y (b) **alertas de therians perdidos**.
   - Incluye **filtro exclusivo `Perdidos`** (ej. `Todos` / `Encuentros` / `Perdidos`) visible tanto en web como en app (NO existe una pestaña separada de Perdidos en la barra de navegación).
   - **Visibilidad obligatoria en `Inicio`:**
     - Si el usuario es **No-Therian**, el feed **NO muestra encuentros** (solo alertas de perdidos).
     - Si el usuario **NO tiene activo el Modo Patita (+18)**, el feed **NO muestra contenido del modo privado**.
   - **Disparador de notificación:** al crear un nuevo encuentro (virtual o presencial), aparece inmediatamente en `Inicio` y dispara la notificación **`"Nuevo encuentro disponible"`**.
   - **Seguimiento en alertas de `Perdidos`:** incluye recompensa, estado (`Perdido` / `Avistado` / `Encontrado`), **comentarios en web y app** (filtrados por el mismo filtro anti-insultos REQ-09) y botón **"Contactar"** que abre un **chat 1 a 1** en `Social` con quien publicó la alerta.

2. **`Descubrir` (antes "Explorar"):**
   - Tarjetas tipo Tinder idénticas a la web v1 en escritorio y celular, con **animaciones fluidas al deslizar (drag/swipe) y al aceptar un encuentro/match**.
   - Botones **`✕`** (descartar) y **`✓`** (aceptar/match) sin Super Like.
   - Filtrado en tiempo real por: alcance **Zona/Global** (REQ-01), **exclusión de especies** (REQ-10) y aislamiento de **Modo Patita** (REQ-11).

3. **`Social` (Chat + Encuentros Virtuales + Encuentros Presenciales):**
   - Reúne en sub-pestañas claras (adaptadas al estilo web en ambos dispositivos):
     - **Chat (1 a 1 y Salas grupales):** **siempre habilitado el chat 1 a 1 para todos** (incluidos los No-Therian que hicieron match o tocaron "Contactar" en un Therian Perdido).
     - **Encuentros Virtuales:** amorosos o de manada con actividades (`Ladridos`, `Caminatas`, `Dormir`, `Comer`) (REQ-03).
     - **Encuentros Presenciales:** organización con **vista previa de Mapa (OpenStreetMap)** y confirmación **RSVP** (`Asistiré`, `Tal vez`, `No puedo` + contador) (REQ-04 + Top #3).
   - **`+ Crear sala / grupo`:** un modal único para crear **Sala grupal (chat de manada)**, **Encuentro virtual** o **Encuentro presencial** (nombre, descripción, especies o abierta a todas, etiqueta/capacidad opcionales, fecha/hora/ciudad en presenciales, opción **Privada Modo Patita +18**). Pasa por `ControlAccesoLocal` en modo Local y por las RPC/RLS en Supabase (a un No-Therian se le bloquea con aviso claro; su chat 1 a 1 sigue libre), se fabrica con `CreadorSala`/`CreadorEncuentro` (Factory) y notifica por `Observer`. Las salas compartidas se persisten, se pueden unir/salir y sus mensajes pasan por el filtro anti-insultos.
   - **Corrección clave de REQ-06 (Bloqueo a No-Therian):** si el usuario es `No-Therian`, **NO se bloquea la sección `Social` entera ni el chat 1 a 1**. Se bloquean **únicamente** los encuentros virtuales y de manada entre therians (con aviso claro en esas sub-vistas).

4. **`Perfil`:**
   - **NO tiene** `Muro`, `Galería`, contadores (`Publicaciones/Seguidores/Siguiendo`) ni círculos de destacados.
   - Las imágenes (foto de perfil, banner y foto de cada therian en el editor) se cargan con `<input type="file" accept="image/*">` mediante `IMediaUploadAdapter` → `LocalCanvasMediaAdapter` (recorta y comprime en `<canvas>`; el punto de enchufe de la API futura está documentado ahí).
- Cabecera editable (`perfil_editable.jpg`): banner con portada, foto circular, nombre, badges de especie, `@handle · pronombre · edad`, descripción, cartel `Therianfóbico` si aplica y botones `Mi Tarjeta Descubrir` (editor con vista previa en vivo, `editor_tarjeta.png`, mismo componente `TarjetaTherian` que `Descubrir`) + `Editar perfil` arriba a la derecha.
   - Bloque `Sobre mí` integrado debajo de la cabecera (`inputs_modo_patitas.png`): therians de la cuenta (REQ-08), gustos/música, vestuario/gear, grilla 2×2 de `Información visible`, preferencias/exclusiones de especies (REQ-10), alcance Zona/Global (REQ-01), y panel Admin (reportes, cartel `Therianfóbico` y diccionario persistente). El Modo Patita y el tema oscuro NO se repiten acá: están en la barra superior.

---

## 4. Notificaciones, Moderación y Patrones Obligatorios

- **Notificaciones (Campana en header — Top #1):** panel con badge de no leídas. Recibe `"Nuevo encuentro disponible"`, matches, mensajes, comentarios/contacto en Perdidos, RSVP y alertas de moderación. **PROHIBIDO agregar sonidos.**
- **Filtro anti-insultos y diccionario persistente (REQ-09 + Top #2):** aplica por igual en **Chat** y en **comentarios de alertas de `Perdidos`**. Bloquea el mensaje ofensivo y asigna el cartel público rojo **`Therianfóbico`**. Solo el rol `Administrador` (vía `ControlAccesoLocal` en modo Local y RPC en Supabase) puede **editar las palabras prohibidas persistidas en `localStorage`** y **quitar la etiqueta `Therianfóbico`**.
- **Modo Patita +18 (REQ-11):** interruptor con ícono de patita (`PawPrint`) y texto fiel al cliente; bloqueado para `< 18`; aísla completamente tarjetas, feed y encuentros privados.
- **6 Patrones de Diseño activos (`src/domain/`):** los 5 de la cátedra + `Adapter` como único extra. Mantener y sincronizar `docs/arquitectura-patrones.md` implementando de forma real:
  1. `Singleton`: `LocalStorageGateway`
  2. `Factory Method`: `CreadorPublicacion` → `PublicacionEncuentro` (virtual/presencial con mapa y RSVP) y `AlertaTherianPerdido` (recompensa, comentarios, contactar).
  3. `Observer`: `MotorEventosComunidad` → `SuscriptorNotificaciones` (emite `"Nuevo encuentro disponible"`, etc.), `SuscriptorBadgeTherianfobico` y `SuscriptorAuditoriaAdmin`.
  4. `Dependency Injection`: `container.ts` (Ensamblador que inyecta interfaces por constructor en los servicios).
  5. `Decorator`: `MediaUploadLogDecorator` envuelve a `LocalCanvasMediaAdapter` y `SupabaseStorageMediaAdapter` (`IMediaUploadAdapter`) con registro de tiempos y errores.
  6. `Adapter`: `Servicio*Supabase`, `AdaptadorFiltroPersistente`, `AdaptadorMapaOSM`, adaptadores de media y `OAuthProviderAdapter`.
- **Sin Proxy, Strategy ni Builder:** la seguridad (REQ-06, REQ-09, REQ-11) la imponen RLS y RPC de PostgreSQL. En el cliente quedan `ControlAccesoLocal` (guardia del modo demo/offline), funciones puras de filtrado (`filtrarDescubrir`, `esVisibleEnFeed`, `filtrarPorModoPatita`) y `validarUsuario` (helper `PerfilTherianBuilder`). No reintroducirlos como patrones.

---

## 5. Lista Negra Estricta (PROHIBIDO AGREGAR)
- NO incluir el feed genérico anterior tipo Instagram (posts sueltos ajenos a encuentros y perdidos).
- NO incluir la sección/pestaña **`Buscar`**.
- NO incluir Super Like (estrella) en `Descubrir`.
- NO incluir sonidos en match, mensajes ni notificaciones.
- NO incluir buscador de chats grupales por locación.
- NO incluir páginas `/about`, `/gallery`, equipo ni onboarding de 9 pasos.
- NO incluir otros botones de login social además de **Google, X, Facebook y Bluesky** (nada de `Apple`, `Discord`, `Telegram`), ni enlaces de `Características` / `Comunidad` en el login.
- NO instalar librerías nuevas ni usar `motion/react`; NO barras `PREVIEW` ni partículas pesadas.
- NO duplicar el botón de Patita ni el de Modo Oscuro fuera de la barra superior.

---

## 6. Convenciones de Calidad y Cierre
- Español rioplatense cálido y natural (sin jerga forzada).
- Toda vista contempla estados: Ideal, Vacío (con acción de recuperación), Restringido/Bloqueado y Error.
- Jerarquía de skills: un solo skill por turno (`impeccable` reservado para auditoría/pulido visual).
- Antes de dar por terminada cualquier tarea: `npx tsc --noEmit` y `npm run build` con **0 errores**.