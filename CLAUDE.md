# CLAUDE.md — Directivas Vigentes de Therian Hub (Base Única Web + App)

## 1. Objetivo y Base Única
**Therian Hub** funciona sobre una **única base de código (`therianhub-lite`)** y un **único link** para escritorio (web) y celular (app/PWA), usando Vite + React + TypeScript estricto + Tailwind CSS v4.
- **Paridad total Web = App:** misma paleta, misma interfaz, mismas **4 secciones de navegación** y mismas funcionalidades en ambos dispositivos.
- **Datos base:** conservar los **14 perfiles mock** aprobados en `src/data.ts` (nombres, especies, ciudades e historias), persistiendo cambios del usuario en `localStorage` mediante `LocalStorageGateway`.

---

## 2. Sistema Visual y Uso de Capturas (`docs/referencia-visual/`)

### Reglas de Tema (Obligatorias)
- **Fuente única de tokens:** `src/index.css` (Tailwind v4 con `@theme inline`). NO usar hex crudos fuera de tokens ni sobrescribir `src/index.css`.
- **PROHIBIDO el neobrutalismo:** eliminar por completo `#ffe600`, `#da1e7c`, bordes negros sólidos de `2px`, sombras duras y `Space Grotesk`.
- **PROHIBIDO `MASTER.md` viejo:** no usar rojo `#EF4444` como primario, gradientes arcoíris ni `Fredoka One`.
- **3 temas independientes** controlados por `document.documentElement.dataset.theme`:
  1. **Estándar Claro (`:root`):** aguamarina/menta limpio + superficies blancas.
  2. **Estándar Oscuro (`[data-theme="dark"]`):** slate oscuro + acentos aguamarina vivos (disponible para todas las edades con toggle Claro/Oscuro).
  3. **Modo Patita +18 (`[data-theme="fetish"]`):** obsidiana violácea profunda + acentos lavanda/carmesí (solo mayores de 18, contenido completamente aislado).
- **Íconos y Avatares:** exclusivamente `lucide-react` (cero emojis nativos) y avatares locales en SVG/CSS. PROHIBIDO `pravatar.cc` o URLs externas de stock.
- **Fluidez móvil:** sin `backdrop-blur-xl` ni blobs animados pesados dentro de listas con scroll. Usar `.surface-card`, `min-h-[100dvh]` y botones táctiles ≥ 44 px.

### Qué tomar y qué IGNORAR de cada captura en `docs/referencia-visual/`
1. **`feed_oscuro.jpg`:** TOMAR la estética de tarjetas oscuras, espaciados y caja de comentarios en línea para aplicarlo al nuevo `Inicio` (encuentros + alertas de perdidos). IGNORAR posts genéricos tipo Instagram y fotos stock.
2. **`chat_referencia.png`:** TOMAR el layout en 2 columnas (`Directos` / `Salas`) y la paleta aguamarina clara para integrarlo dentro de `Social`. IGNORAR fotos stock y la pestaña `Buscar` de la barra superior.
3. **`descubrir.jpg`:** TOMAR la tarjeta degradada, las **animaciones al deslizar y al aceptar**, y el menú desplegable oscuro superior derecho. **ELIMINAR la estrella de Super Like**: dejar solo **`✕`** y **`✓`**.
4. **`perfil_referencia.jpg` + `editor_tarjeta.jpg`:** TOMAR la estructura de la sección **`Perfil`** idéntica a la web v1 (encabezado, datos del perfil, vista previa de tarjeta en vivo y chips de especies múltiples), adaptada para gestionar **varios therians por cuenta** (REQ-08). IGNORAR la pestaña `Buscar` del header.
5. **`login_referencia.jpg`:** TOMAR el diseño limpio del formulario de **Iniciar sesión / Sumarse a la manada**. En el header web dejar **ÚNICAMENTE** los enlaces **`Pilares`** y **`Preguntas`** (eliminar `Características`, `Comunidad` y botones falsos de redes sociales). En celular mostrar solo el login compacto directo sin barra de marketing.
6. **`inputs_oscuro.jpg`:** TOMAR contraste de inputs, chips y botón patita brillante en modo oscuro.
7. **`recopilacion_dato_usuario.jpg`:** TOMAR estética de chips y tarjeta limpia, compactado a **2 pasos** al registrarse (NO "Paso 1 de 9"), sin navbar de marketing y corrigiendo el contraste del título (usar siempre `text-ink`).

---

## 3. Navegación y Secciones (4 Secciones Idénticas en Web y App)

### Pantalla de Inicio (Sin sesión — `AuthScreen`)
- **Primer vistazo directo al Login:** formulario **Iniciar sesión** y cambio a **Sumarse a la manada** (registro compacto en 2 pasos: 1) alias, correo, contraseña, edad; 2) selector obligatorio **"¿Sos therian?" Sí/No**, especies múltiples, vestuario, gustos, alcance zona/global y exclusiones).
- **Web (`md+`):** navbar minimalista superior con **solo `Pilares` y `Preguntas`** (abren secciones/modales breves y limpios) + acceso a Iniciar sesión / Sumarse a la manada.
- **Celular (`< md`):** login directo compacto en `min-h-[100dvh]` sin ruido promocional.
- **Accesos rápidos de prueba (4 chips discretos):** `Therian (+18)`, `No-Therian (+18)`, `Therian menor de 18` y `Administrador`.

### Las 4 Secciones Principales (Una vez dentro de la app)
En **Web (`md+`)**: barra superior/navegación limpia con las 4 secciones + controles a la derecha (**Campana de Notificaciones con contador**, toggle Claro/Oscuro, **Patita Switch** y menú de cuenta/`⋮`).  
En **Celular (`< md`)**: header compacto (logo + Campana de Notificaciones + Patita + menú `⋮`) + **dock flotante inferior `.gdock` con las 4 secciones** (ocultándose automáticamente al entrar a una conversación activa de chat).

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
   - **Corrección clave de REQ-06 (Bloqueo a No-Therian):** si el usuario es `No-Therian`, **NO se bloquea la sección `Social` entera ni el chat 1 a 1**. Se bloquean **únicamente** los encuentros virtuales y de manada entre therians (con aviso claro en esas sub-vistas).

4. **`Perfil`:**
   - Sección de navegación en web y app con el mismo diseño que la web v1 (`perfil_referencia.jpg` + `editor_tarjeta.jpg`): datos del perfil, rasgos (edad, múltiples especies, vestuario, gustos), vista previa de tarjeta para Descubrir, gestión de **múltiples therians por cuenta** (REQ-08), preferencias/exclusiones de especies (REQ-10), alcance Zona/Global (REQ-01), cartel `Therianfóbico` si aplica y accesos de cuenta/Admin.

---

## 4. Notificaciones, Moderación y Patrones Obligatorios

- **Notificaciones (Campana en header — Top #1):** panel con badge de no leídas. Recibe `"Nuevo encuentro disponible"`, matches, mensajes, comentarios/contacto en Perdidos, RSVP y alertas de moderación. **PROHIBIDO agregar sonidos.**
- **Filtro anti-insultos y diccionario persistente (REQ-09 + Top #2):** aplica por igual en **Chat** y en **comentarios de alertas de `Perdidos`**. Bloquea el mensaje ofensivo y asigna el cartel público rojo **`Therianfóbico`**. Solo el rol `Administrador` (vía Proxy) puede **editar las palabras prohibidas persistidas en `localStorage`** y **quitar la etiqueta `Therianfóbico`**.
- **Modo Patita +18 (REQ-11):** interruptor con ícono de patita (`PawPrint`) y texto fiel al cliente; bloqueado para `< 18`; aísla completamente tarjetas, feed y encuentros privados.
- **8 Patrones de Diseño (`src/domain/`):** mantener y sincronizar `docs/arquitectura-patrones.md` implementando de forma real:
  1. `Singleton`: `LocalStorageGateway`
  2. `Factory Method`: `CreadorPublicacion` → `PublicacionEncuentro` (virtual/presencial con mapa y RSVP) y `AlertaTherianPerdido` (recompensa, comentarios, contactar).
  3. `Builder`: `PerfilTherianBuilder` (multi-therian, multi-especie, exclusiones, alcance, validación +18).
  4. `Observer`: `MotorEventosComunidad` → `SuscriptorNotificaciones` (emite `"Nuevo encuentro disponible"`, etc.), `SuscriptorBadgeTherianfobico` y `SuscriptorAuditoriaAdmin`.
  5. `Dependency Injection`: `container.ts` (Ensamblador que inyecta interfaces por constructor en los servicios).
  6. `Strategy`: `FiltroRegionalKm`, `FiltroGlobal`, `FiltroExclusionEspecies`, `FiltroModoPatita`, `FiltroVisibilidadFeed`.
  7. `Adapter`: `AdaptadorFiltroPersistente` y `AdaptadorMapaOSM`.
  8. `Proxy`: `ProxySeguridadComunidad` (permite chat 1 a 1 a No-Therian, bloquea solo encuentros therian a No-Therian, bloquea Patita a `< 18`, restringe diccionario y remoción de `Therianfóbico` a `ADMIN`).

---

## 5. Lista Negra Estricta (PROHIBIDO AGREGAR)
- NO incluir el feed genérico anterior tipo Instagram (posts sueltos ajenos a encuentros y perdidos).
- NO incluir la sección/pestaña **`Buscar`**.
- NO incluir Super Like (estrella) en `Descubrir`.
- NO incluir sonidos en match, mensajes ni notificaciones.
- NO incluir buscador de chats grupales por locación.
- NO incluir páginas `/about`, `/gallery`, equipo ni onboarding de 9 pasos.
- NO incluir botones falsos de login social (`Google`, `Apple`, `Discord`, `Telegram`, `X`) ni enlaces de `Características` / `Comunidad` en el login.

---

## 6. Convenciones de Calidad y Cierre
- Español rioplatense cálido y natural (sin jerga forzada).
- Toda vista contempla estados: Ideal, Vacío (con acción de recuperación), Restringido/Bloqueado y Error.
- Jerarquía de skills: un solo skill por turno (`impeccable` reservado para auditoría/pulido visual).
- Antes de dar por terminada cualquier tarea: `npx tsc --noEmit` y `npm run build` con **0 errores**.